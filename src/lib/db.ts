import 'server-only';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import menuData from './menu-data';
import DISH_PHOTOS from './dish-photos';
import type { Category, Item, Order, ShopSettings } from './types';

/**
 * Where the database and uploaded photos live. If DATA_DIR is set but can't be
 * used (e.g. the persistent disk isn't mounted, as during a Render build or on
 * a plan without a disk), fall back to ./data instead of crashing.
 */
function pickDataDir() {
  const local = path.join(process.cwd(), 'data');
  const wanted = process.env.DATA_DIR;
  if (!wanted) return local;
  try {
    fs.mkdirSync(wanted, { recursive: true });
    fs.accessSync(wanted, fs.constants.W_OK);
    return wanted;
  } catch {
    console.warn(`[rome] DATA_DIR "${wanted}" is not writable — using ${local}. Data there is not kept between deploys.`);
    return local;
  }
}
const DATA_DIR = pickDataDir();

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    name_am TEXT NOT NULL DEFAULT '',
    sort INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    name_am TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    available INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    area TEXT NOT NULL,
    landmark TEXT NOT NULL DEFAULT '',
    lat REAL,
    lng REAL,
    notes TEXT NOT NULL DEFAULT '',
    payment TEXT NOT NULL DEFAULT 'cash',
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    cancel_reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS orders_status ON orders(status);
  CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at);
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    item_id INTEGER,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

const DEFAULT_SETTINGS: Record<string, string> = {
  is_open: '1',
  delivery_fee: '80',
  min_order: '200',
  phone: '',
  closed_message: 'We are closed right now. Please check back soon.',
  eta_minutes: '40',
  hours: '',
  address: '',
};

export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

// Items shown on the landing page until the owner picks their own.
const FEATURED = ['Rome Special Burger', 'Special Combo', 'Special Pizza', 'Chechebsa with Honey', 'Special Juice', 'Tibs'];

function addColumn(db: Database.Database, table: string, column: string, def: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((c) => c.name === column)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
  return true;
}

function markFeatured(db: Database.Database) {
  const feature = db.prepare('UPDATE items SET featured = 1 WHERE name = ?');
  FEATURED.forEach((n) => feature.run(n));
}

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(path.join(DATA_DIR, 'rome.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  addColumn(db, 'items', 'image', "TEXT NOT NULL DEFAULT ''");
  const upgraded = addColumn(db, 'items', 'featured', 'INTEGER NOT NULL DEFAULT 0');
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const setDefault = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) setDefault.run(k, v);
  setDefault.run('secret', crypto.randomBytes(32).toString('hex'));

  const { n } = db.prepare('SELECT COUNT(*) AS n FROM categories').get() as { n: number };
  if (n === 0) {
    const addCat = db.prepare('INSERT INTO categories (name, name_am, sort) VALUES (?, ?, ?)');
    const addItem = db.prepare(
      'INSERT INTO items (category_id, name, name_am, price, sort) VALUES (?, ?, ?, ?, ?)'
    );
    db.transaction(() => {
      menuData.forEach((cat, ci) => {
        const { lastInsertRowid } = addCat.run(cat.name, cat.am, ci);
        cat.items.forEach(([name, am, price], ii) => addItem.run(lastInsertRowid, name, am, price, ii));
      });
      markFeatured(db);
    })();
  } else if (upgraded) {
    markFeatured(db);
  }

  // Give dishes the photos that ship with the site — once per database, so a
  // photo the owner removes on purpose doesn't come back on the next restart.
  if (!db.prepare("SELECT 1 FROM settings WHERE key = 'default_photos_v1'").get()) {
    const fill = db.prepare("UPDATE items SET image = ? WHERE name = ? AND image = ''");
    db.transaction(() => {
      for (const [name, src] of Object.entries(DISH_PHOTOS)) fill.run(src, name);
      db.prepare("INSERT INTO settings (key, value) VALUES ('default_photos_v1', '1')").run();
    })();
  }
  return db;
}

// One connection per server process, opened on first use (never at build time);
// survives Next.js hot reloads in dev.
const g = globalThis as unknown as { __romeDb?: Database.Database };
const conn = () => g.__romeDb ?? (g.__romeDb = open());
export const db = new Proxy({} as Database.Database, {
  get(_, key) {
    const real = conn();
    const v = Reflect.get(real, key, real);
    return typeof v === 'function' ? v.bind(real) : v;
  },
});

/* ---------- queries ---------- */

type ItemRow = Omit<Item, 'available' | 'featured'> & { available: 0 | 1; featured: 0 | 1 };

export function getMenu(): Category[] {
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort, id').all() as Omit<Category, 'items'>[];
  const items = (db.prepare('SELECT * FROM items ORDER BY sort, id').all() as ItemRow[]).map(toItem);
  return cats.map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id) }));
}

export function toItem(row: ItemRow): Item {
  return { ...row, available: !!row.available, featured: !!row.featured };
}

export function getItem(id: number): Item | null {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as ItemRow | undefined;
  return row ? toItem(row) : null;
}

export function getOrder(by: 'id' | 'code', value: number | string): Order | null {
  const order = db.prepare(`SELECT * FROM orders WHERE ${by} = ?`).get(value) as Order | undefined;
  if (!order) return null;
  order.items = db
    .prepare(`SELECT oi.item_id, oi.name, oi.price, oi.qty, COALESCE(i.image, '') AS image
              FROM order_items oi LEFT JOIN items i ON i.id = oi.item_id
              WHERE oi.order_id = ? ORDER BY oi.id`)
    .all(order.id) as Order['items'];
  return order;
}

function rawSettings(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function getSettings(): ShopSettings {
  const s = rawSettings();
  return {
    is_open: s.is_open === '1',
    delivery_fee: Number(s.delivery_fee),
    min_order: Number(s.min_order),
    phone: s.phone,
    closed_message: s.closed_message,
    eta_minutes: Number(s.eta_minutes),
    hours: s.hours,
    address: s.address,
  };
}

export function setSetting(key: string, value: string) {
  db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
}

export function getSecret(): string {
  return rawSettings().secret;
}
