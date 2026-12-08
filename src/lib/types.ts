export const ORDER_STATUSES = ['new', 'preparing', 'on_the_way', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type Payment = 'cash' | 'telebirr';

export interface Item {
  id: number;
  category_id: number;
  name: string;
  name_am: string;
  description: string;
  price: number;
  available: boolean;
  featured: boolean;
  image: string; // '' or /media/<file>
  sort: number;
}

export interface Category {
  id: number;
  name: string;
  name_am: string;
  sort: number;
  items: Item[];
}

export interface OrderLine {
  item_id: number | null;
  name: string;
  price: number;
  qty: number;
  image: string;
}

export interface Order {
  id: number;
  code: string;
  customer_name: string;
  phone: string;
  area: string;
  landmark: string;
  lat: number | null;
  lng: number | null;
  notes: string;
  payment: Payment;
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  cancel_reason: string;
  created_at: string;
  updated_at: string;
  items: OrderLine[];
}

/** What a customer may see when tracking — no phone or coordinates. */
export type PublicOrder = Omit<Order, 'phone' | 'lat' | 'lng'>;

export interface ShopSettings {
  is_open: boolean;
  delivery_fee: number;
  min_order: number;
  phone: string;
  closed_message: string;
  eta_minutes: number;
  hours: string;
  address: string;
}

export const CATERING_STATUSES = ['new', 'confirmed', 'done', 'cancelled'] as const;
export type CateringStatus = (typeof CATERING_STATUSES)[number];

export const CATERING_CATEGORIES = ['fasting', 'non_fasting', 'mixed'] as const;
export type CateringCategory = (typeof CATERING_CATEGORIES)[number];

export const CATERING_CATEGORY_LABELS: Record<CateringCategory, { en: string; am: string }> = {
  fasting: { en: 'Fasting', am: 'ጾም' },
  non_fasting: { en: 'Non-fasting', am: 'የፍስግ' },
  mixed: { en: 'Mixed', am: 'ድብልቅ' },
};

export interface CateringPackage {
  id: number;
  name: string;
  name_am: string;
  description: string;
  category: CateringCategory;
  serves: number;
  price: number;
  image: string;
  available: boolean;
  sort: number;
}

export interface CateringRequest {
  id: number;
  code: string;
  customer_name: string;
  phone: string;
  area: string;
  people: number;
  event_date: string;
  event_time: string;
  notes: string;
  payment: Payment;
  package_id: number | null;
  package_name: string;
  package_price: number;
  status: CateringStatus;
  cancel_reason: string;
  created_at: string;
  updated_at: string;
}
