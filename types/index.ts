export type UserRole = 'buyer' | 'seller';

export type ProductCategory =
  | 'vegetables'
  | 'fruit'
  | 'dairy'
  | 'eggs'
  | 'grains'
  | 'honey';

export type ProductUnit = 'kg' | 'bunch' | 'piece' | 'dozen';

export type ProductStatus = 'active' | 'hidden' | 'out_of_stock';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cash' | 'card';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  default_address: string;
  language: string;
  created_at: string;
}

export interface NotificationPrefs {
  new_order: boolean;
  order_updates: boolean;
  low_stock: boolean;
}

export interface BuyerProfile {
  user_id: string;
  delivery_addresses: string[];
  notification_prefs: NotificationPrefs;
  show_phone_to_seller_only_when_active: boolean;
  units: 'metric' | 'imperial';
}

export interface SellerProfile {
  id: string;
  user_id: string;
  farm_name: string;
  bio: string;
  location: string;
  farm_photo_url: string;
  certifications: string[];
  rating: number;
  review_count: number;
  verified: boolean;
}

export interface Product {
  id: string;
  seller_id: string;
  name: string;
  category: ProductCategory;
  description: string;
  photos: string[];
  price_per_unit: number;
  unit: ProductUnit;
  stock: number;
  harvest_date: string;
  is_organic_certified: boolean;
  status: ProductStatus;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  unit: ProductUnit;
  photo: string;
}

export interface OrderStatusEvent {
  id: string;
  order_id: string;
  status: OrderStatus;
  actor: 'buyer' | 'seller' | 'system';
  timestamp: string;
}

export interface Order {
  id: string;
  buyer_id: string;
  seller_id: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  delivery_address: string;
  delivery_window: string;
  buyer_note: string;
  payment_method: PaymentMethod;
  payment_status: 'pending' | 'paid';
  rejection_reason: string | null;
  buyer_name: string;
  buyer_phone: string;
  buyer_avatar_url: string | null;
  events: OrderStatusEvent[];
  rated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  target_type: 'product' | 'seller';
  target_id: string;
  created_at: string;
}

export interface Review {
  id: string;
  order_id: string;
  buyer_id: string;
  seller_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: 'new_order' | 'order_update' | 'low_stock';
  title: string;
  body: string;
  order_id: string | null;
  read: boolean;
  created_at: string;
}

export interface CartItem {
  product_id: string;
  seller_id: string;
  quantity: number;
}

export interface AuthResult {
  ok: boolean;
}