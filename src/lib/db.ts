import 'server-only';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { MongoClient, type Db, type Collection } from 'mongodb';
import menuData from './menu-data';
import DISH_PHOTOS from './dish-photos';
import type {
  Category,
  CateringCategory,
  CateringPackage,
  CateringRequest,
  CateringStatus,
  Item,
  Order,
  OrderLine,
  OrderStatus,
  ShopSettings,
} from './types';
import { CATERING_CATEGORIES } from './types';

/**
 * Uploaded photos still live on disk. MongoDB holds menu/orders/settings.
 * If DATA_DIR is set but not writable, fall back to ./data.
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
    console.warn(`[rome] DATA_DIR "${wanted}" is not writable — using ${local}.`);
    return local;
  }
}
const DATA_DIR = pickDataDir();
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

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

// Items shown on the landing page until the owner picks their own.
const FEATURED = ['Rome Special Burger', 'Special Combo', 'Special Pizza', 'Chechebsa with Honey', 'Special Juice', 'Tibs'];

type CategoryDoc = { id: number; name: string; name_am: string; sort: number };
type ItemDoc = {
  id: number;
  category_id: number;
  name: string;
  name_am: string;
  description: string;
  price: number;
  available: boolean;
  featured: boolean;
  image: string;
  sort: number;
};
type OrderDoc = Omit<Order, 'items'> & { items: Omit<OrderLine, 'image'>[] };
type SettingsDoc = { _id: 'shop'; values: Record<string, string> };
type CounterDoc = { _id: string; seq: number };
type CateringPackageDoc = CateringPackage;
type CateringRequestDoc = CateringRequest;

type Store = {
  client: MongoClient;
  db: Db;
  categories: Collection<CategoryDoc>;
  items: Collection<ItemDoc>;
  orders: Collection<OrderDoc>;
  settings: Collection<SettingsDoc>;
  counters: Collection<CounterDoc>;
  cateringPackages: Collection<CateringPackageDoc>;
  cateringRequests: Collection<CateringRequestDoc>;
  secret: string;
};

const SEED_CATERING: Omit<CateringPackage, 'id' | 'sort' | 'available' | 'image'>[] = [
  {
    name: 'Agelgel for 10',
    name_am: 'አገልግል ለ 10',
    description: 'Traditional tray for a small gathering — injera with tibs, shiro and salad.',
    category: 'non_fasting',
    serves: 10,
    price: 4500,
  },
  {
    name: 'Agelgel for 20',
    name_am: 'አገልግል ለ 20',
    description: 'Family celebration tray — mixed meats, fasting sides and fresh salad.',
    category: 'non_fasting',
    serves: 20,
    price: 8500,
  },
  {
    name: 'Agelgel for 50',
    name_am: 'አገልግል ለ 50',
    description: 'Large event catering — multiple trays, traditional and fasting options.',
    category: 'mixed',
    serves: 50,
    price: 20000,
  },
  {
    name: 'Fasting Agelgel for 15',
    name_am: 'የጾም አገልግል ለ 15',
    description: 'Beyaynet-style fasting tray with shiro, gomen, salad and injera.',
    category: 'fasting',
    serves: 15,
    price: 5200,
  },
];

function guessCateringCategory(name: string): CateringCategory {
  if (/fasting|ጾም/i.test(name)) return 'fasting';
  if (/mix|mixed|ድብልቅ/i.test(name)) return 'mixed';
  return 'non_fasting';
}

function normalizeCategory(raw: unknown): CateringCategory {
  return CATERING_CATEGORIES.includes(raw as CateringCategory) ? (raw as CateringCategory) : 'non_fasting';
}

const g = globalThis as unknown as { __romeMongo?: Promise<Store> };

function utcNow(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

async function nextId(counters: Collection<CounterDoc>, name: string): Promise<number> {
  const doc = await counters.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return doc!.seq;
}

async function ensureCateringCategories(store: Store) {
  const { cateringPackages } = store;
  const rows = await cateringPackages
    .find({ category: { $nin: [...CATERING_CATEGORIES] } })
    .toArray();
  for (const row of rows) {
    await cateringPackages.updateOne(
      { id: row.id },
      { $set: { category: guessCateringCategory(row.name) } }
    );
  }
}

async function seedCatering(store: Store) {
  const { cateringPackages, counters, settings } = store;
  const n = await cateringPackages.countDocuments();
  if (n === 0) {
    const fallbacks = [
      DISH_PHOTOS['Tibs'] || DISH_PHOTOS['Special Combo'] || '',
      DISH_PHOTOS['Special Combo'] || DISH_PHOTOS['Tibs'] || '',
      DISH_PHOTOS['Full Injera'] || DISH_PHOTOS['Beyaynet'] || '',
      DISH_PHOTOS['Beyaynet'] || DISH_PHOTOS['Fasting Combo'] || '',
    ];
    const docs: CateringPackageDoc[] = SEED_CATERING.map((p, i) => ({
      id: i + 1,
      ...p,
      image: fallbacks[i] || '',
      available: true,
      sort: i,
    }));
    await cateringPackages.insertMany(docs);
    await counters.updateOne({ _id: 'catering_packages' }, { $set: { seq: docs.length } }, { upsert: true });
    await counters.updateOne({ _id: 'catering_requests' }, { $setOnInsert: { seq: 0 } }, { upsert: true });
    await settings.updateOne({ _id: 'shop' }, { $set: { 'values.catering_seed_v1': '1' } });
  }
  await ensureCateringCategories(store);
}

async function seed(store: Store) {
  const { categories, items, settings, counters } = store;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const existing = await settings.findOne({ _id: 'shop' });
  const values = { ...DEFAULT_SETTINGS, ...(existing?.values ?? {}) };
  if (!values.secret) values.secret = crypto.randomBytes(32).toString('hex');
  await settings.updateOne({ _id: 'shop' }, { $set: { values } }, { upsert: true });
  store.secret = values.secret;

  const catCount = await categories.countDocuments();
  if (catCount === 0) {
    let catId = 0;
    let itemId = 0;
    const catDocs: CategoryDoc[] = [];
    const itemDocs: ItemDoc[] = [];
    menuData.forEach((cat, ci) => {
      catId += 1;
      catDocs.push({ id: catId, name: cat.name, name_am: cat.am, sort: ci });
      cat.items.forEach(([name, am, price], ii) => {
        itemId += 1;
        itemDocs.push({
          id: itemId,
          category_id: catId,
          name,
          name_am: am,
          description: '',
          price,
          available: true,
          featured: FEATURED.includes(name),
          image: DISH_PHOTOS[name] ?? '',
          sort: ii,
        });
      });
    });
    if (catDocs.length) await categories.insertMany(catDocs);
    if (itemDocs.length) await items.insertMany(itemDocs);
    await counters.updateOne({ _id: 'categories' }, { $set: { seq: catId } }, { upsert: true });
    await counters.updateOne({ _id: 'items' }, { $set: { seq: itemId } }, { upsert: true });
    await counters.updateOne({ _id: 'orders' }, { $setOnInsert: { seq: 0 } }, { upsert: true });
    await settings.updateOne({ _id: 'shop' }, { $set: { 'values.default_photos_v1': '1' } });
  } else if (!values.default_photos_v1) {
    // One-time: fill empty images with the shipped fallbacks; never re-apply after admin clears a photo.
    const ops = Object.entries(DISH_PHOTOS).map(([name, src]) =>
      items.updateOne({ name, image: '' }, { $set: { image: src } })
    );
    await Promise.all(ops);
    for (const name of FEATURED) {
      await items.updateOne({ name }, { $set: { featured: true } });
    }
    await settings.updateOne({ _id: 'shop' }, { $set: { 'values.default_photos_v1': '1' } });
  }

  await seedCatering(store);
}

async function connect(): Promise<Store> {
  if (!g.__romeMongo) {
    g.__romeMongo = (async () => {
      const uri = process.env.MONGODB_URI;
      if (!uri) throw new Error('MONGODB_URI is not set. Add it to .env.local.');
      const client = new MongoClient(uri);
      await client.connect();
      const db = client.db();
      const store: Store = {
        client,
        db,
        categories: db.collection('categories'),
        items: db.collection('items'),
        orders: db.collection('orders'),
        settings: db.collection('settings'),
        counters: db.collection('counters'),
        cateringPackages: db.collection('catering_packages'),
        cateringRequests: db.collection('catering_requests'),
        secret: '',
      };
      await store.categories.createIndex({ id: 1 }, { unique: true });
      await store.items.createIndex({ id: 1 }, { unique: true });
      await store.items.createIndex({ category_id: 1, sort: 1 });
      await store.orders.createIndex({ id: 1 }, { unique: true });
      await store.orders.createIndex({ code: 1 }, { unique: true });
      await store.orders.createIndex({ status: 1, id: -1 });
      await store.orders.createIndex({ created_at: 1 });
      await store.cateringPackages.createIndex({ id: 1 }, { unique: true });
      await store.cateringPackages.createIndex({ sort: 1 });
      await store.cateringPackages.createIndex({ category: 1, sort: 1 });
      await store.cateringRequests.createIndex({ id: 1 }, { unique: true });
      await store.cateringRequests.createIndex({ code: 1 }, { unique: true });
      await store.cateringRequests.createIndex({ status: 1, id: -1 });
      await seed(store);
      return store;
    })().catch((err) => {
      g.__romeMongo = undefined;
      throw err;
    });
  }
  return g.__romeMongo;
}

function toItem(doc: ItemDoc): Item {
  return {
    id: doc.id,
    category_id: doc.category_id,
    name: doc.name,
    name_am: doc.name_am,
    description: doc.description ?? '',
    price: doc.price,
    available: !!doc.available,
    featured: !!doc.featured,
    image: doc.image ?? '',
    sort: doc.sort,
  };
}

export async function getMenu(): Promise<Category[]> {
  const { categories, items } = await connect();
  const cats = await categories.find().sort({ sort: 1, id: 1 }).toArray();
  const allItems = (await items.find().sort({ sort: 1, id: 1 }).toArray()).map(toItem);
  return cats.map((c) => ({
    id: c.id,
    name: c.name,
    name_am: c.name_am,
    sort: c.sort,
    items: allItems.filter((i) => i.category_id === c.id),
  }));
}

export async function getItem(id: number): Promise<Item | null> {
  const { items } = await connect();
  const row = await items.findOne({ id });
  return row ? toItem(row) : null;
}

export async function categoryExists(id: number): Promise<boolean> {
  const { categories } = await connect();
  return !!(await categories.findOne({ id }, { projection: { id: 1 } }));
}

export async function getOrder(by: 'id' | 'code', value: number | string): Promise<Order | null> {
  const { orders, items } = await connect();
  const order = by === 'id' ? await orders.findOne({ id: Number(value) }) : await orders.findOne({ code: String(value) });
  if (!order) return null;

  const ids = [...new Set(order.items.map((l) => l.item_id).filter((x): x is number => x != null))];
  const imgs = new Map<number, string>();
  if (ids.length) {
    const rows = await items.find({ id: { $in: ids } }, { projection: { id: 1, image: 1 } }).toArray();
    for (const r of rows) imgs.set(r.id, r.image ?? '');
  }

  return {
    ...order,
    items: order.items.map((l) => ({
      ...l,
      image: l.item_id != null ? imgs.get(l.item_id) ?? '' : '',
    })),
  };
}

export async function getSettings(): Promise<ShopSettings> {
  const { settings } = await connect();
  const doc = await settings.findOne({ _id: 'shop' });
  const s = { ...DEFAULT_SETTINGS, ...(doc?.values ?? {}) };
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

export async function setSetting(key: string, value: string) {
  const { settings } = await connect();
  await settings.updateOne({ _id: 'shop' }, { $set: { [`values.${key}`]: value } }, { upsert: true });
}

export async function getSecret(): Promise<string> {
  const store = await connect();
  return store.secret;
}

export async function createCategory(name: string, name_am: string): Promise<Category> {
  const { categories, counters } = await connect();
  const top = await categories.find().sort({ sort: -1 }).limit(1).next();
  const sort = (top?.sort ?? 0) + 1;
  const id = await nextId(counters, 'categories');
  const doc: CategoryDoc = { id, name, name_am, sort };
  await categories.insertOne(doc);
  return { ...doc, items: [] };
}

export async function createItem(input: {
  category_id: number;
  name: string;
  name_am: string;
  description: string;
  price: number;
}): Promise<Item> {
  const { items, counters } = await connect();
  const top = await items.find({ category_id: input.category_id }).sort({ sort: -1 }).limit(1).next();
  const sort = (top?.sort ?? 0) + 1;
  const id = await nextId(counters, 'items');
  const doc: ItemDoc = {
    id,
    category_id: input.category_id,
    name: input.name,
    name_am: input.name_am,
    description: input.description,
    price: input.price,
    available: true,
    featured: false,
    image: '',
    sort,
  };
  await items.insertOne(doc);
  return toItem(doc);
}

export async function updateItem(
  id: number,
  next: {
    name: string;
    name_am: string;
    description: string;
    price: number;
    available: boolean;
    featured: boolean;
    category_id: number;
  }
): Promise<Item | null> {
  const { items } = await connect();
  await items.updateOne(
    { id },
    {
      $set: {
        name: next.name,
        name_am: next.name_am,
        description: next.description,
        price: next.price,
        available: next.available,
        featured: next.featured,
        category_id: next.category_id,
      },
    }
  );
  return getItem(id);
}

export async function deleteItem(id: number): Promise<void> {
  const { items } = await connect();
  await items.deleteOne({ id });
}

export async function setItemImage(id: number, image: string): Promise<Item | null> {
  const { items } = await connect();
  await items.updateOne({ id }, { $set: { image } });
  return getItem(id);
}

export async function createOrder(input: {
  code: string;
  customer_name: string;
  phone: string;
  area: string;
  landmark: string;
  lat: number | null;
  lng: number | null;
  notes: string;
  payment: 'cash' | 'telebirr';
  subtotal: number;
  delivery_fee: number;
  lines: { id: number; name: string; price: number; qty: number }[];
}): Promise<number> {
  const { orders, counters } = await connect();
  const id = await nextId(counters, 'orders');
  const now = utcNow();
  const doc: OrderDoc = {
    id,
    code: input.code,
    customer_name: input.customer_name,
    phone: input.phone,
    area: input.area,
    landmark: input.landmark,
    lat: input.lat,
    lng: input.lng,
    notes: input.notes,
    payment: input.payment,
    subtotal: input.subtotal,
    delivery_fee: input.delivery_fee,
    total: input.subtotal + input.delivery_fee,
    status: 'new',
    cancel_reason: '',
    created_at: now,
    updated_at: now,
    items: input.lines.map((l) => ({ item_id: l.id, name: l.name, price: l.price, qty: l.qty })),
  };
  await orders.insertOne(doc);
  return id;
}

export async function listOrderIds(scope: 'active' | 'history'): Promise<number[]> {
  const { orders } = await connect();
  const filter =
    scope === 'history'
      ? { status: { $in: ['delivered', 'cancelled'] as OrderStatus[] } }
      : { status: { $in: ['new', 'preparing', 'on_the_way'] as OrderStatus[] } };
  const cursor = orders.find(filter, { projection: { id: 1 } }).sort({ id: -1 });
  if (scope === 'history') cursor.limit(100);
  const rows = await cursor.toArray();
  return rows.map((r) => r.id);
}

export async function updateOrderStatus(
  id: number,
  status: OrderStatus,
  cancel_reason: string
): Promise<boolean> {
  const { orders } = await connect();
  const r = await orders.updateOne(
    { id },
    { $set: { status, cancel_reason, updated_at: utcNow() } }
  );
  return r.matchedCount > 0;
}

/** All dates are Addis Ababa time (UTC+3). */
function addisDay(isoLike: string): string {
  const d = new Date(isoLike.includes('T') ? isoLike : isoLike.replace(' ', 'T') + 'Z');
  const shifted = new Date(d.getTime() + 3 * 3600_000);
  return shifted.toISOString().slice(0, 10);
}

function addisToday(): string {
  return addisDay(new Date().toISOString());
}

function addisDaysAgo(n: number): string {
  const d = new Date(Date.now() + 3 * 3600_000 - n * 86400_000);
  return d.toISOString().slice(0, 10);
}

function addisMonthKey(day: string): string {
  return day.slice(0, 7); // YYYY-MM
}

function addisYearKey(day: string): string {
  return day.slice(0, 4);
}

function monthKeysBack(n: number): string[] {
  const now = new Date(Date.now() + 3 * 3600_000);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

function yearKeysBack(n: number): string[] {
  const y = Number(addisToday().slice(0, 4));
  return Array.from({ length: n }, (_, i) => String(y - (n - 1 - i)));
}

type StatPoint = { key: string; orders: number; revenue: number; cancelled: number; delivered: number };
type OrderLite = {
  status: string;
  total: number;
  created_at: string;
  payment: string;
  items: { name: string; qty: number }[];
};

function emptyPoint(key: string): StatPoint {
  return { key, orders: 0, revenue: 0, cancelled: 0, delivered: 0 };
}

function summarize(list: OrderLite[]) {
  const delivered = list.filter((o) => o.status === 'delivered');
  const cancelled = list.filter((o) => o.status === 'cancelled');
  const cash = delivered.filter((o) => o.payment !== 'telebirr').reduce((s, o) => s + o.total, 0);
  const telebirr = delivered.filter((o) => o.payment === 'telebirr').reduce((s, o) => s + o.total, 0);
  return {
    orders: list.length,
    revenue: delivered.reduce((s, o) => s + o.total, 0),
    cancelled: cancelled.length,
    delivered: delivered.length,
    avgTicket: delivered.length ? Math.round(delivered.reduce((s, o) => s + o.total, 0) / delivered.length) : 0,
    cash,
    telebirr,
  };
}

function topItems(list: OrderLite[], limit = 6) {
  const qtyByName = new Map<string, number>();
  for (const o of list) {
    if (o.status === 'cancelled') continue;
    for (const line of o.items) {
      qtyByName.set(line.name, (qtyByName.get(line.name) ?? 0) + line.qty);
    }
  }
  return [...qtyByName.entries()]
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

function fillSeries(keys: string[], list: OrderLite[], keyOf: (day: string) => string): StatPoint[] {
  const map = new Map(keys.map((k) => [k, emptyPoint(k)]));
  for (const o of list) {
    const day = addisDay(o.created_at);
    const k = keyOf(day);
    const bucket = map.get(k);
    if (!bucket) continue;
    bucket.orders += 1;
    if (o.status === 'delivered') {
      bucket.delivered += 1;
      bucket.revenue += o.total;
    }
    if (o.status === 'cancelled') bucket.cancelled += 1;
  }
  return keys.map((k) => map.get(k)!);
}

export async function getStats() {
  const { orders, cateringRequests } = await connect();
  const today = addisToday();
  const weekFrom = addisDaysAgo(6);
  const monthFrom = addisDaysAgo(29);
  const yearFrom = addisDaysAgo(364);
  const yearsFrom = `${Number(today.slice(0, 4)) - 4}-01-01`;

  const rows = (await orders
    .find(
      { created_at: { $gte: yearsFrom + ' 00:00:00' } },
      { projection: { status: 1, total: 1, created_at: 1, payment: 1, items: 1 } }
    )
    .toArray()) as OrderLite[];

  const todayList = rows.filter((o) => addisDay(o.created_at) === today);
  const weekList = rows.filter((o) => addisDay(o.created_at) >= weekFrom);
  const monthList = rows.filter((o) => addisDay(o.created_at) >= monthFrom);
  const yearList = rows.filter((o) => addisDay(o.created_at) >= yearFrom);

  const weekKeys = Array.from({ length: 7 }, (_, i) => addisDaysAgo(6 - i));
  const monthKeys = Array.from({ length: 30 }, (_, i) => addisDaysAgo(29 - i));
  const months = monthKeysBack(12);
  const years = yearKeysBack(5);

  const cateringNew = await cateringRequests.countDocuments({ status: 'new' });
  const cateringActive = await cateringRequests.countDocuments({ status: { $in: ['new', 'confirmed'] } });
  const cateringMonth = await cateringRequests.countDocuments({
    created_at: { $gte: monthFrom + ' 00:00:00' },
    status: { $ne: 'cancelled' },
  });

  return {
    today: summarize(todayList),
    week: summarize(weekList),
    month: summarize(monthList),
    year: summarize(yearList),
    series: {
      week: fillSeries(weekKeys, weekList, (d) => d),
      month: fillSeries(monthKeys, monthList, (d) => d),
      months: fillSeries(months, rows, addisMonthKey),
      years: fillSeries(years, rows, addisYearKey),
    },
    top: {
      today: topItems(todayList),
      week: topItems(weekList),
      month: topItems(monthList),
      year: topItems(yearList),
    },
    catering: { new: cateringNew, active: cateringActive, month: cateringMonth },
  };
}

/* ---------- catering ---------- */

function toPackage(doc: CateringPackageDoc): CateringPackage {
  return {
    id: doc.id,
    name: doc.name,
    name_am: doc.name_am ?? '',
    description: doc.description ?? '',
    category: normalizeCategory(doc.category),
    serves: doc.serves,
    price: doc.price,
    image: doc.image ?? '',
    available: !!doc.available,
    sort: doc.sort,
  };
}

export async function getCateringPackages(opts?: { availableOnly?: boolean }): Promise<CateringPackage[]> {
  const { cateringPackages } = await connect();
  const filter = opts?.availableOnly ? { available: true } : {};
  const rows = await cateringPackages.find(filter).sort({ sort: 1, id: 1 }).toArray();
  return rows.map(toPackage);
}

export async function getCateringPackage(id: number): Promise<CateringPackage | null> {
  const { cateringPackages } = await connect();
  const row = await cateringPackages.findOne({ id });
  return row ? toPackage(row) : null;
}

export async function createCateringPackage(input: {
  name: string;
  name_am: string;
  description: string;
  category: CateringCategory;
  serves: number;
  price: number;
  available?: boolean;
}): Promise<CateringPackage> {
  const { cateringPackages, counters } = await connect();
  const top = await cateringPackages.find().sort({ sort: -1 }).limit(1).next();
  const sort = (top?.sort ?? 0) + 1;
  const id = await nextId(counters, 'catering_packages');
  const doc: CateringPackageDoc = {
    id,
    name: input.name,
    name_am: input.name_am,
    description: input.description,
    category: normalizeCategory(input.category),
    serves: input.serves,
    price: input.price,
    image: '',
    available: input.available !== false,
    sort,
  };
  await cateringPackages.insertOne(doc);
  return toPackage(doc);
}

export async function updateCateringPackage(
  id: number,
  next: {
    name: string;
    name_am: string;
    description: string;
    category: CateringCategory;
    serves: number;
    price: number;
    available: boolean;
  }
): Promise<CateringPackage | null> {
  const { cateringPackages } = await connect();
  await cateringPackages.updateOne(
    { id },
    {
      $set: {
        name: next.name,
        name_am: next.name_am,
        description: next.description,
        category: normalizeCategory(next.category),
        serves: next.serves,
        price: next.price,
        available: next.available,
      },
    }
  );
  return getCateringPackage(id);
}

export async function deleteCateringPackage(id: number): Promise<void> {
  const { cateringPackages } = await connect();
  await cateringPackages.deleteOne({ id });
}

export async function setCateringPackageImage(id: number, image: string): Promise<CateringPackage | null> {
  const { cateringPackages } = await connect();
  await cateringPackages.updateOne({ id }, { $set: { image } });
  return getCateringPackage(id);
}

export async function getCateringRequest(by: 'id' | 'code', value: number | string): Promise<CateringRequest | null> {
  const { cateringRequests } = await connect();
  const row =
    by === 'id'
      ? await cateringRequests.findOne({ id: Number(value) })
      : await cateringRequests.findOne({ code: String(value) });
  return row ?? null;
}

export async function listCateringRequests(scope: 'active' | 'history'): Promise<CateringRequest[]> {
  const { cateringRequests } = await connect();
  const filter =
    scope === 'history'
      ? { status: { $in: ['done', 'cancelled'] as CateringStatus[] } }
      : { status: { $in: ['new', 'confirmed'] as CateringStatus[] } };
  const cursor = cateringRequests.find(filter).sort({ id: -1 });
  if (scope === 'history') cursor.limit(100);
  return cursor.toArray();
}

export async function createCateringRequest(input: {
  code: string;
  customer_name: string;
  phone: string;
  area: string;
  people: number;
  event_date: string;
  event_time: string;
  notes: string;
  payment: 'cash' | 'telebirr';
  package_id: number | null;
  package_name: string;
  package_price: number;
}): Promise<CateringRequest> {
  const { cateringRequests, counters } = await connect();
  const id = await nextId(counters, 'catering_requests');
  const now = utcNow();
  const doc: CateringRequestDoc = {
    id,
    code: input.code,
    customer_name: input.customer_name,
    phone: input.phone,
    area: input.area,
    people: input.people,
    event_date: input.event_date,
    event_time: input.event_time,
    notes: input.notes,
    payment: input.payment,
    package_id: input.package_id,
    package_name: input.package_name,
    package_price: input.package_price,
    status: 'new',
    cancel_reason: '',
    created_at: now,
    updated_at: now,
  };
  await cateringRequests.insertOne(doc);
  return doc;
}

export async function updateCateringRequestStatus(
  id: number,
  status: CateringStatus,
  cancel_reason: string
): Promise<boolean> {
  const { cateringRequests } = await connect();
  const r = await cateringRequests.updateOne(
    { id },
    { $set: { status, cancel_reason, updated_at: utcNow() } }
  );
  return r.matchedCount > 0;
}
