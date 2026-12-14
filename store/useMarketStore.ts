import { create } from 'zustand';
import * as Crypto from 'expo-crypto';
import {
  AppNotification,
  CartItem,
  Favorite,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  SellerProfile,
} from '@/types';
import {
  DELIVERY_FEE,
  DEMO_ORDERS,
  PRODUCTS,
  SELLERS,
  SEED_NOTIFICATIONS,
} from '@/constants/mockData';

interface CheckoutInput {
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerAvatar: string | null;
  address: string;
  window: string;
  note: string;
  payment: PaymentMethod;
}

interface MarketState {
  products: Product[];
  sellers: SellerProfile[];
  orders: Order[];
  favorites: Favorite[];
  cart: CartItem[];
  notifications: AppNotification[];
  recentSearches: string[];
  isLoading: boolean;
  error: string | null;
  isOffline: boolean;

  loadMarket: () => Promise<void>;
  registerSeller: (seller: SellerProfile) => void;
  toggleFavorite: (userId: string, type: 'product' | 'seller', targetId: string) => Promise<void>;
  isFavorite: (userId: string, type: 'product' | 'seller', targetId: string) => boolean;
  addToCart: (productId: string, quantity: number) => Promise<boolean>;
  setCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  placeOrders: (input: CheckoutInput) => Promise<Order[]>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    actor: 'buyer' | 'seller' | 'system',
    reason?: string
  ) => Promise<boolean>;
  rateOrder: (orderId: string, rating: number, comment: string) => Promise<void>;
  saveProduct: (input: Partial<Product> & { seller_id: string }) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;
  adjustStock: (productId: string, delta: number) => Promise<void>;
  markNotificationsRead: (userId: string) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  setOffline: (value: boolean) => void;
}

const lowStockThreshold = 8;

const pushNotification = (
  list: AppNotification[],
  n: Omit<AppNotification, 'id' | 'created_at' | 'read'>
): AppNotification[] => [
  {
    ...n,
    id: Crypto.randomUUID(),
    read: false,
    created_at: new Date().toISOString(),
  },
  ...list,
];

export const useMarketStore = create<MarketState>((set, get) => ({
  products: [],
  sellers: [],
  orders: [],
  favorites: [],
  cart: [],
  notifications: [],
  recentSearches: [],
  isLoading: true,
  error: null,
  isOffline: false,

  loadMarket: async () => {
    set({ isLoading: true, error: null });
    try {
      await new Promise((r) => setTimeout(r, 700));
      const existing = get();
      set({
        products: existing.products.length ? existing.products : PRODUCTS,
        sellers: existing.sellers.length ? existing.sellers : SELLERS,
        orders: existing.orders.length ? existing.orders : DEMO_ORDERS,
        notifications: existing.notifications.length ? existing.notifications : SEED_NOTIFICATIONS,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false, error: 'We could not load the market. Pull down to try again.' });
    }
  },

  registerSeller: (seller) => {
    const exists = get().sellers.some((s) => s.id === seller.id);
    if (!exists) set({ sellers: [...get().sellers, seller] });
  },

  toggleFavorite: async (userId, type, targetId) => {
    try {
      const existing = get().favorites.find(
        (f) => f.user_id === userId && f.target_type === type && f.target_id === targetId
      );
      if (existing) {
        set({ favorites: get().favorites.filter((f) => f.id !== existing.id) });
      } else {
        set({
          favorites: [
            ...get().favorites,
            {
              id: Crypto.randomUUID(),
              user_id: userId,
              target_type: type,
              target_id: targetId,
              created_at: new Date().toISOString(),
            },
          ],
        });
      }
    } catch {
      set({ error: 'Could not update favorites. Please try again.' });
    }
  },

  isFavorite: (userId, type, targetId) =>
    get().favorites.some(
      (f) => f.user_id === userId && f.target_type === type && f.target_id === targetId
    ),

  addToCart: async (productId, quantity) => {
    try {
      const product = get().products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) return false;
      const cart = get().cart;
      const existing = cart.find((c) => c.product_id === productId);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, product.stock);
        set({
          cart: cart.map((c) => (c.product_id === productId ? { ...c, quantity: nextQty } : c)),
        });
      } else {
        set({
          cart: [
            ...cart,
            {
              product_id: productId,
              seller_id: product.seller_id,
              quantity: Math.min(quantity, product.stock),
            },
          ],
        });
      }
      return true;
    } catch {
      return false;
    }
  },

  setCartQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      set({ cart: get().cart.filter((c) => c.product_id !== productId) });
      return;
    }
    const product = get().products.find((p) => p.id === productId);
    const capped = product ? Math.min(quantity, product.stock) : quantity;
    set({
      cart: get().cart.map((c) => (c.product_id === productId ? { ...c, quantity: capped } : c)),
    });
  },

  removeFromCart: (productId) =>
    set({ cart: get().cart.filter((c) => c.product_id !== productId) }),

  clearCart: () => set({ cart: [] }),

  placeOrders: async (input) => {
    try {
      await new Promise((r) => setTimeout(r, 700));
      const { cart, products } = get();
      const bySeller = new Map<string, CartItem[]>();
      cart.forEach((c) => {
        bySeller.set(c.seller_id, [...(bySeller.get(c.seller_id) ?? []), c]);
      });
      const created: Order[] = [];
      let notifications = get().notifications;
      const nowIso = new Date().toISOString();

      bySeller.forEach((items, sellerId) => {
        const orderId = Crypto.randomUUID();
        const orderItems: OrderItem[] = items.map((ci) => {
          const p = products.find((x) => x.id === ci.product_id)!;
          return {
            id: Crypto.randomUUID(),
            order_id: orderId,
            product_id: p.id,
            product_name_snapshot: p.name,
            unit_price_snapshot: p.price_per_unit,
            quantity: ci.quantity,
            unit: p.unit,
            photo: p.photos[0],
          };
        });
        const subtotal = orderItems.reduce((s, i) => s + i.unit_price_snapshot * i.quantity, 0);
        const order: Order = {
          id: orderId,
          buyer_id: input.buyerId,
          seller_id: sellerId,
          items: orderItems,
          subtotal: Math.round(subtotal * 100) / 100,
          delivery_fee: DELIVERY_FEE,
          total: Math.round((subtotal + DELIVERY_FEE) * 100) / 100,
          status: 'placed',
          delivery_address: input.address,
          delivery_window: input.window,
          buyer_note: input.note,
          payment_method: input.payment,
          payment_status: input.payment === 'card' ? 'paid' : 'pending',
          rejection_reason: null,
          buyer_name: input.buyerName,
          buyer_phone: input.buyerPhone,
          buyer_avatar_url: input.buyerAvatar,
          events: [
            {
              id: Crypto.randomUUID(),
              order_id: orderId,
              status: 'placed',
              actor: 'buyer',
              timestamp: nowIso,
            },
          ],
          rated: false,
          created_at: nowIso,
          updated_at: nowIso,
        };
        created.push(order);

        const seller = get().sellers.find((s) => s.id === sellerId);
        if (seller) {
          notifications = pushNotification(notifications, {
            user_id: seller.user_id,
            type: 'new_order',
            title: 'New order',
            body: `${input.buyerName} placed an order for ${orderItems.length} item${orderItems.length > 1 ? 's' : ''}.`,
            order_id: orderId,
          });
        }
      });

      set({
        orders: [...created, ...get().orders],
        notifications,
        cart: [],
      });
      return created;
    } catch {
      set({ error: 'Your order could not be placed. Please try again.' });
      return [];
    }
  },

  updateOrderStatus: async (orderId, status, actor, reason) => {
    try {
      await new Promise((r) => setTimeout(r, 250));
      const order = get().orders.find((o) => o.id === orderId);
      if (!order) return false;
      const nowIso = new Date().toISOString();
      let products = get().products;
      let notifications = get().notifications;

      // Stock decrements the moment the seller accepts.
      if (status === 'accepted') {
        order.items.forEach((item) => {
          products = products.map((p) => {
            if (p.id !== item.product_id) return p;
            const stock = Math.max(0, p.stock - item.quantity);
            const nextStatus = stock === 0 ? 'out_of_stock' : p.status;
            if (stock > 0 && stock <= lowStockThreshold && p.stock > lowStockThreshold) {
              const seller = get().sellers.find((s) => s.id === p.seller_id);
              if (seller) {
                notifications = pushNotification(notifications, {
                  user_id: seller.user_id,
                  type: 'low_stock',
                  title: 'Low stock',
                  body: `${p.name} is down to ${stock} ${p.unit}.`,
                  order_id: null,
                });
              }
            }
            return { ...p, stock, status: nextStatus };
          });
        });
      }

      // Return stock when an accepted-or-later order is cancelled.
      if (status === 'cancelled' && order.status !== 'placed' && order.status !== 'rejected') {
        order.items.forEach((item) => {
          products = products.map((p) =>
            p.id === item.product_id
              ? {
                  ...p,
                  stock: p.stock + item.quantity,
                  status: p.status === 'out_of_stock' ? 'active' : p.status,
                }
              : p
          );
        });
      }

      const updatedOrder: Order = {
        ...order,
        status,
        rejection_reason: status === 'rejected' ? reason ?? 'Not available right now.' : order.rejection_reason,
        payment_status: status === 'delivered' ? 'paid' : order.payment_status,
        updated_at: nowIso,
        events: [
          ...order.events,
          { id: Crypto.randomUUID(), order_id: orderId, status, actor, timestamp: nowIso },
        ],
      };

      const labels: Record<string, string> = {
        accepted: 'Your order was accepted.',
        rejected: 'Your order was declined.',
        preparing: 'Your order is being prepared.',
        ready: 'Your order is ready.',
        out_for_delivery: 'Your order is on the way.',
        delivered: 'Your order was delivered.',
        cancelled: 'An order was cancelled.',
      };

      const seller = get().sellers.find((s) => s.id === order.seller_id);
      if (actor === 'seller' && labels[status]) {
        notifications = pushNotification(notifications, {
          user_id: order.buyer_id,
          type: 'order_update',
          title: seller?.farm_name ?? 'Order update',
          body: labels[status],
          order_id: orderId,
        });
      }
      if (actor === 'buyer' && status === 'cancelled' && seller) {
        notifications = pushNotification(notifications, {
          user_id: seller.user_id,
          type: 'order_update',
          title: 'Order cancelled',
          body: `${order.buyer_name} cancelled an order.`,
          order_id: orderId,
        });
      }

      set({
        orders: get().orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        products,
        notifications,
      });
      return true;
    } catch {
      set({ error: 'Could not update the order. Please try again.' });
      return false;
    }
  },

  rateOrder: async (orderId, rating, _comment) => {
    try {
      const order = get().orders.find((o) => o.id === orderId);
      if (!order || order.rated) return;
      const sellers = get().sellers.map((s) => {
        if (s.id !== order.seller_id) return s;
        const total = s.rating * s.review_count + rating;
        const count = s.review_count + 1;
        return { ...s, rating: Math.round((total / count) * 10) / 10, review_count: count };
      });
      set({
        sellers,
        orders: get().orders.map((o) => (o.id === orderId ? { ...o, rated: true } : o)),
      });
    } catch {
      set({ error: 'Could not save your rating.' });
    }
  },

  saveProduct: async (input) => {
    const nowIso = new Date().toISOString();
    const existing = input.id ? get().products.find((p) => p.id === input.id) : undefined;
    const stock = input.stock ?? existing?.stock ?? 0;
    const statusFromStock = stock <= 0 ? 'out_of_stock' : 'active';
    const product: Product = {
      id: existing?.id ?? Crypto.randomUUID(),
      seller_id: input.seller_id,
      name: input.name ?? existing?.name ?? 'Untitled product',
      category: (input.category ?? existing?.category ?? 'vegetables') as ProductCategory,
      description: input.description ?? existing?.description ?? '',
      photos:
        input.photos && input.photos.length
          ? input.photos
          : existing?.photos ?? ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=800'],
      price_per_unit: input.price_per_unit ?? existing?.price_per_unit ?? 0,
      unit: input.unit ?? existing?.unit ?? 'kg',
      stock,
      harvest_date: input.harvest_date ?? existing?.harvest_date ?? nowIso,
      is_organic_certified: input.is_organic_certified ?? existing?.is_organic_certified ?? false,
      status: input.status === 'hidden' ? 'hidden' : statusFromStock,
      created_at: existing?.created_at ?? nowIso,
    };
    set({
      products: existing
        ? get().products.map((p) => (p.id === product.id ? product : p))
        : [product, ...get().products],
    });
    return product;
  },

  deleteProduct: async (productId) => {
    set({
      products: get().products.filter((p) => p.id !== productId),
      cart: get().cart.filter((c) => c.product_id !== productId),
      favorites: get().favorites.filter((f) => !(f.target_type === 'product' && f.target_id === productId)),
    });
  },

  adjustStock: async (productId, delta) => {
    set({
      products: get().products.map((p) => {
        if (p.id !== productId) return p;
        const stock = Math.max(0, p.stock + delta);
        const status = p.status === 'hidden' ? 'hidden' : stock === 0 ? 'out_of_stock' : 'active';
        return { ...p, stock, status };
      }),
    });
  },

  markNotificationsRead: (userId) =>
    set({
      notifications: get().notifications.map((n) =>
        n.user_id === userId ? { ...n, read: true } : n
      ),
    }),

  addRecentSearch: (term) => {
    const t = term.trim();
    if (!t) return;
    const list = [t, ...get().recentSearches.filter((s) => s.toLowerCase() !== t.toLowerCase())];
    set({ recentSearches: list.slice(0, 6) });
  },

  clearRecentSearches: () => set({ recentSearches: [] }),

  setOffline: (value) => set({ isOffline: value }),
}));