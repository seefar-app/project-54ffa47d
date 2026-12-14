import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { User, UserRole, SellerProfile } from '@/types';
import { DEMO_BUYER, SELLER_USERS, SELLERS } from '@/constants/mockData';

const STORAGE_KEY = 'organic_market_session_v1';
const USERS_KEY = 'organic_market_users_v1';

interface StoredAccount {
  user: User;
  password: string;
  seller?: SellerProfile;
}

interface SignupInput {
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  farmName?: string;
  farmLocation?: string;
  farmBio?: string;
}

interface AuthState {
  user: User | null;
  sellerProfile: SellerProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isSubmitting: boolean;
  authError: string | null;
  login: (identifier: string, password: string) => Promise<boolean>;
  signup: (input: SignupInput) => Promise<boolean>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  clearError: () => void;
  updateUser: (patch: Partial<User>) => Promise<void>;
  updateSellerProfile: (patch: Partial<SellerProfile>) => Promise<void>;
}

const demoAccounts = (): StoredAccount[] => [
  { user: DEMO_BUYER, password: 'password' },
  { user: SELLER_USERS[0], password: 'password', seller: SELLERS[0] },
  { user: SELLER_USERS[1], password: 'password', seller: SELLERS[1] },
  { user: SELLER_USERS[2], password: 'password', seller: SELLERS[2] },
];

async function loadAccounts(): Promise<StoredAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    const stored: StoredAccount[] = raw ? JSON.parse(raw) : [];
    const demo = demoAccounts();
    const demoIds = new Set(demo.map((d) => d.user.id));
    return [...demo, ...stored.filter((s) => !demoIds.has(s.user.id))];
  } catch {
    return demoAccounts();
  }
}

async function saveCustomAccounts(accounts: StoredAccount[]) {
  const demoIds = new Set(demoAccounts().map((d) => d.user.id));
  const custom = accounts.filter((a) => !demoIds.has(a.user.id));
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(custom));
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  sellerProfile: null,
  isAuthenticated: false,
  isInitializing: true,
  isSubmitting: false,
  authError: null,

  clearError: () => set({ authError: null }),

  initializeAuth: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const accounts = await loadAccounts();
        const { userId } = JSON.parse(raw) as { userId: string };
        const found = accounts.find((a) => a.user.id === userId);
        if (found) {
          set({
            user: found.user,
            sellerProfile: found.seller ?? null,
            isAuthenticated: true,
          });
        }
      }
    } catch {
      set({ user: null, sellerProfile: null, isAuthenticated: false });
    } finally {
      set({ isInitializing: false });
    }
  },

  login: async (identifier, password) => {
    set({ isSubmitting: true, authError: null });
    try {
      await new Promise((r) => setTimeout(r, 500));
      const id = identifier.trim().toLowerCase();
      const accounts = await loadAccounts();
      const found = accounts.find(
        (a) =>
          a.user.email.toLowerCase() === id ||
          a.user.phone.replace(/\s/g, '') === identifier.replace(/\s/g, '')
      );
      if (!found) {
        set({ authError: 'No account found with that email or phone. Check the spelling or sign up.' });
        return false;
      }
      if (found.password !== password) {
        set({ authError: 'That password is not right. Try again or use the demo password: password.' });
        return false;
      }
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ userId: found.user.id }));
      set({
        user: found.user,
        sellerProfile: found.seller ?? null,
        isAuthenticated: true,
        authError: null,
      });
      return true;
    } catch {
      set({ authError: 'Something went wrong while signing in. Please try again.' });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  signup: async (input) => {
    set({ isSubmitting: true, authError: null });
    try {
      await new Promise((r) => setTimeout(r, 600));
      const accounts = await loadAccounts();
      const exists = accounts.some(
        (a) => a.user.email.toLowerCase() === input.email.trim().toLowerCase()
      );
      if (exists) {
        set({ authError: 'An account with this email already exists. Try logging in instead.' });
        return false;
      }
      const userId = Crypto.randomUUID();
      const user: User = {
        id: userId,
        role: input.role,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        avatar_url: null,
        default_address: input.address.trim(),
        language: 'en',
        created_at: new Date().toISOString(),
      };
      let seller: SellerProfile | undefined;
      if (input.role === 'seller') {
        seller = {
          id: Crypto.randomUUID(),
          user_id: userId,
          farm_name: (input.farmName ?? '').trim() || `${input.name.trim()}'s Farm`,
          bio: (input.farmBio ?? '').trim() || 'A new organic farm joining the market.',
          location: (input.farmLocation ?? '').trim() || input.address.trim(),
          farm_photo_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800',
          certifications: [],
          rating: 0,
          review_count: 0,
          verified: false,
        };
      }
      const account: StoredAccount = { user, password: input.password, seller };
      await saveCustomAccounts([...accounts, account]);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ userId }));
      set({
        user,
        sellerProfile: seller ?? null,
        isAuthenticated: true,
        authError: null,
      });
      return true;
    } catch {
      set({ authError: 'We could not create your account. Please try again.' });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  logout: async () => {
    set({ isSubmitting: true });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors on logout
    } finally {
      set({
        user: null,
        sellerProfile: null,
        isAuthenticated: false,
        authError: null,
        isSubmitting: false,
      });
    }
  },

  updateUser: async (patch) => {
    const current = get().user;
    if (!current) return;
    const next = { ...current, ...patch };
    set({ user: next });
    try {
      const accounts = await loadAccounts();
      const updated = accounts.map((a) => (a.user.id === next.id ? { ...a, user: next } : a));
      await saveCustomAccounts(updated);
    } catch {
      // keep in-memory state even if persistence fails
    }
  },

  updateSellerProfile: async (patch) => {
    const current = get().sellerProfile;
    if (!current) return;
    const next = { ...current, ...patch };
    set({ sellerProfile: next });
    try {
      const accounts = await loadAccounts();
      const updated = accounts.map((a) => (a.user.id === next.user_id ? { ...a, seller: next } : a));
      await saveCustomAccounts(updated);
    } catch {
      // keep in-memory state even if persistence fails
    }
  },
}));