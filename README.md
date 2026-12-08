# Rome Cafe & Restaurant — Delivery

Phone-first ordering site and kitchen dashboard. Next.js 15 (App Router) + TypeScript + Tailwind CSS v4, with MongoDB for storage.

## Run it

```bash
npm install
# copy .env.example → .env.local and set MONGODB_URI + ADMIN_PASSWORD
npm run dev          # http://localhost:3000
```

- Customer site: `/`
- Kitchen dashboard: `/admin`. The default password is `rome2026`. Set `ADMIN_PASSWORD` in `.env.local` before going live (see `.env.example`).

The first start seeds the `rome_delivery` MongoDB database with the full printed menu (99 items, 13 categories) and fallback dish photos. Admin can replace any photo and toggle “Show on home page” for landing.

Production: `npm run build && npm start`. Uploaded photos still need a writable disk (`./data/uploads` or `DATA_DIR`).

## What's in it

**Customers**: browse the menu in English and Amharic, search, add to cart (saved on the phone), check out with name, phone, area, an optional GPS pin and a kitchen note, then pay cash or telebirr on delivery. They get a live status page at `/order/<code>`. For gatherings, `/catering` lists agelgel packages and takes a request the kitchen confirms by phone.

**Kitchen** (`/admin`):
- **Orders**: new orders arrive instantly with a chime and a vibration. Each order moves New → Kitchen → Out → Done with one tap. You can call the customer or open their GPS pin in Maps from the order.
- **Catering**: live agelgel requests (New → Confirmed → Done) plus package CRUD with photos.
- **Analytics**: today / week / month / year sales charts, payment mix and top sellers.
- **Menu**: mark items sold out with one switch; edit prices and names; add items and categories; upload/replace photos; feature items on the home page.
- **Settings**: open or close ordering, delivery fee, minimum order, delivery time, phone number.

## Layout

```
src/
  app/(shop)/        customer pages: menu, checkout, order tracking
  app/admin/         dashboard pages (login gate in layout.tsx)
  app/api/           route handlers (public + /api/admin/*)
  components/shop/   customer UI
  components/admin/  dashboard UI, live order stream (live.tsx)
  lib/db.ts          MongoDB connection, seed, queries
  lib/server.ts      validation, rate limits, admin session, event broadcast
  lib/menu-data.ts   the printed menu, used only for the first seed
```

## Notes

- Prices are always recalculated on the server, so a customer can't change the price in their browser.
- Phone numbers are checked and stored as `09xxxxxxxx` / `07xxxxxxxx`.
- Admin sessions use a signed, HttpOnly cookie and last 14 days.

## Photo credits

The starting menu photos are free photos from [Unsplash](https://unsplash.com) (Unsplash License: free for commercial use, credit not required). Replace any of them with photos of your real dishes from Admin → Menu.

Photographers: amirali mirhashemian, David Foodphototasty, Stanley Kustamin, Ivan Torres, Chad Montano, Brelyn Bashrum, Shourav Sheikh, Zoshua Colah, ABHISHEK HAJARE, Zlatko Đurić, Nathan Dumlao, Steph Quernemoen, Tommaso Ubezio, Anna Pelzer, Anh Nguyen, Sumit Bhatia, kimia kazemi, Sam Hojati, Anastase Maragos, Mitchell Luo, Mae Mu, charlesdeluvio, Orkun Orcan, Yosia Cahyana, Max Griss, Orijit Chatterjee, ikhsan baihaqi, Caroline Attwood, Alex Teixeira, Ben Lei, Nicholas Grande, Aleksandra Tanasiienko.
