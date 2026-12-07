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
