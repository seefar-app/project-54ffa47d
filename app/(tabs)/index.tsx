import React, { useCallback, useMemo, useState } from 'react';
import {
  Animated,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import Avatar from '@/components/ui/Avatar';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import EmptyState from '@/components/ui/EmptyState';
import { ProduceGridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import ProduceCard from '@/components/shared/ProduceCard';
import SeasonChips from '@/components/shared/SeasonChips';
import MakerQuoteBand from '@/components/shared/MakerQuoteBand';
import OfflineBanner from '@/components/shared/OfflineBanner';
import OrganicFloat from '@/components/motion/OrganicFloat';
import FloatIn from '@/components/motion/FloatIn';
import CountUp from '@/components/motion/CountUp';
import ParallaxHeader, { useScrollY } from '@/components/motion/ParallaxHeader';
import { HERO_IMAGES } from '@/constants/mockData';

export default function HomeScreen() {
  const role = useAuthStore((s) => s.user?.role);
  return role === 'seller' ? <SellerHome /> : <BuyerHome />;
}

function BuyerHome() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const {
    products,
    sellers,
    favorites,
    notifications,
    cart,
    isLoading,
    error,
    recentSearches,
    loadMarket,
    toggleFavorite,
    addToCart,
    addRecentSearch,
    clearRecentSearches,
  } = useMarketStore();
  const { scrollY, onScroll } = useScrollY();

  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [organicOnly, setOrganicOnly] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const unread = notifications.some((n) => n.user_id === user.id && !n.read);
  const activeOrders = useMarketStore((s) =>
    s.orders.filter(
      (o) => o.buyer_id === user.id && !['delivered', 'cancelled', 'rejected'].includes(o.status)
    ).length
  );

  const visible = useMemo(
    () =>
      products.filter((p) => {
        if (p.status === 'hidden') return false;
        if (category !== 'all' && p.category !== category) return false;
        if (organicOnly && !p.is_organic_certified) return false;
        if (query.trim() && !p.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
        return true;
      }),
    [products, category, organicOnly, query]
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMarket();
    setRefreshing(false);
  }, [loadMarket]);

  const statusLine =
    activeOrders > 0
      ? `${activeOrders} order${activeOrders > 1 ? 's' : ''} on the way`
      : 'Fresh picks in season';

  const showRecent = searchFocused && !query && recentSearches.length > 0;

  const rows: typeof visible[] = [];
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Status header */}
        <View
          style={{
            paddingTop: insets.top + 10,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
          >
            <Avatar uri={user.avatar_url} name={user.name} size={46} ring />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
                {statusLine}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                {format(new Date(), 'EEEE d MMMM')}
              </Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <IconButton icon="notifications-outline" badge={unread} onPress={() => router.push('/(tabs)/orders')} />
            <View>
              <IconButton icon="basket-outline" onPress={() => router.push('/cart')} />
              {cart.length > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{cart.length}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={{ marginTop: 14 }}>
          <OfflineBanner />
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: 20, marginBottom: 14 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              height: 50,
              borderRadius: 25,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: searchFocused ? colors.primary : colors.border,
              paddingHorizontal: 16,
            }}
          >
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onSubmitEditing={() => addRecentSearch(query)}
              placeholder="Search tomatoes, honey, eggs"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={{ flex: 1, color: colors.text, fontSize: 14 }}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          {showRecent ? (
            <View style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500' }}>Recent searches</Text>
                <Pressable onPress={clearRecentSearches}>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '500' }}>Clear all</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {recentSearches.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setQuery(s)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                      backgroundColor: colors.secondary,
                    }}
                  >
                    <Text style={{ color: colors.text, fontSize: 12 }}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        {/* Organic photo hero */}
        {!query ? (
          <OrganicFloat style={{ paddingHorizontal: 20 }}>
            <ParallaxHeader scrollY={scrollY} height={216}>
              <View style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}>
                <Image source={{ uri: HERO_IMAGES[1] }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(47,58,31,0.86)']}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', padding: 20 }}
                >
                  <Text style={{ color: '#fff', fontSize: 28, fontWeight: '600', letterSpacing: -0.6, lineHeight: 32 }}>
                    Picked at dawn,{'\n'}at your door by dusk.
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 13, marginTop: 6 }}>
                    Heirloom tomatoes from Green Valley Farm, $4.50/kg
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 12 }}>
                    <Pressable
                      onPress={() => setCategory('vegetables')}
                      style={{
                        backgroundColor: colors.card,
                        paddingHorizontal: 18,
                        height: 40,
                        borderRadius: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>Browse produce</Text>
                    </Pressable>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      {[0, 1, 2].map((i) => (
                        <View
                          key={i}
                          style={{
                            width: i === 0 ? 18 : 6,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: i === 0 ? '#fff' : 'rgba(255,255,255,0.5)',
                          }}
                        />
                      ))}
                    </View>
                  </View>
                </LinearGradient>
              </View>
            </ParallaxHeader>
          </OrganicFloat>
        ) : null}

        {/* Season chips */}
        <View style={{ marginTop: 18 }}>
          <SeasonChips selected={category} onSelect={setCategory} />
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            marginTop: 18,
            marginBottom: 12,
          }}
        >
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>
            {category === 'all' ? 'In season now' : 'Fresh picks'}
          </Text>
          <Pressable
            onPress={() => setOrganicOnly((v) => !v)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              height: 34,
              borderRadius: 17,
              backgroundColor: organicOnly ? colors.tile1 : 'transparent',
              borderWidth: 1,
              borderColor: organicOnly ? colors.primary : colors.border,
            }}
          >
            <Ionicons name="leaf" size={13} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Certified only</Text>
          </Pressable>
        </View>

        {/* Produce grid */}
        {error ? (
          <ErrorState message={error} onRetry={loadMarket} />
        ) : isLoading ? (
          <ProduceGridSkeleton />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="leaf-outline"
            title="Nothing matches yet"
            description="Try a different category, or clear the certified filter to see more from local farms."
            actionLabel="Reset filters"
            onAction={() => {
              setCategory('all');
              setQuery('');
              setOrganicOnly(false);
            }}
          />
        ) : (
          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            {rows.map((row, ri) => (
              <FloatIn key={ri} delay={Math.min(ri * 70, 350)}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {row.map((p) => (
                    <View key={p.id} style={{ flex: 1 }}>
                      <ProduceCard
                        product={p}
                        seller={sellers.find((s) => s.id === p.seller_id)}
                        isFavorite={favorites.some(
                          (f) => f.user_id === user.id && f.target_type === 'product' && f.target_id === p.id
                        )}
                        onPress={() => router.push(`/product/${p.id}`)}
                        onToggleFavorite={() => toggleFavorite(user.id, 'product', p.id)}
                        onAdd={() => addToCart(p.id, 1)}
                      />
                    </View>
                  ))}
                  {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
                </View>
              </FloatIn>
            ))}
          </View>
        )}

        {/* Featured farms */}
        {!isLoading && !error && !query ? (
          <View style={{ marginTop: 26 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600', paddingHorizontal: 20, marginBottom: 12 }}>
              Farms near you
            </Text>
            <View style={{ paddingHorizontal: 20, gap: 10 }}>
              {sellers.slice(0, 3).map((s) => (
                <Card
                  key={s.id}
                  onPress={() => {
                    setCategory('all');
                    setQuery(s.farm_name.split(' ')[0]);
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image
                      source={{ uri: s.farm_photo_url }}
                      style={{ width: 54, height: 54, borderRadius: 27 }}
                      contentFit="cover"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{s.farm_name}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                        {s.location} · {s.certifications.join(', ') || 'New farm'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                        <Ionicons name="star" size={13} color={colors.accent} />
                        <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
                          {s.review_count ? s.rating.toFixed(1) : 'New'}
                        </Text>
                      </View>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                        {s.review_count} reviews
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          </View>
        ) : null}

        {/* Maker quote band */}
        {!isLoading && !error && !query ? (
          <View style={{ marginTop: 26 }}>
            <MakerQuoteBand />
          </View>
        ) : null}
      </Animated.ScrollView>
    </View>
  );
}

function SellerHome() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const sellerProfile = useAuthStore((s) => s.sellerProfile);
  const { orders, products, notifications, isLoading, error, loadMarket } = useMarketStore();
  const [refreshing, setRefreshing] = useState(false);

  const myOrders = useMemo(
    () => orders.filter((o) => o.seller_id === sellerProfile?.id),
    [orders, sellerProfile]
  );
  const incoming = myOrders.filter((o) => o.status === 'placed');
  const inProgress = myOrders.filter((o) =>
    ['accepted', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)
  );
  const todaysRevenue = myOrders
    .filter((o) => o.status !== 'rejected' && o.status !== 'cancelled')
    .filter((o) => new Date(o.created_at).toDateString() === new Date().toDateString())
    .reduce((s, o) => s + o.total, 0);
  const lowStock = products.filter(
    (p) => p.seller_id === sellerProfile?.id && p.stock > 0 && p.stock <= 8
  );
  const unread = notifications.some((n) => n.user_id === user.id && !n.read);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMarket();
    setRefreshing(false);
  }, [loadMarket]);

  const statusLine =
    incoming.length > 0
      ? `${incoming.length} new order${incoming.length > 1 ? 's' : ''} waiting`
      : 'All caught up';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View
          style={{
            paddingTop: insets.top + 10,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <Avatar uri={user.avatar_url} name={user.name} size={46} ring />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
                {statusLine}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                {sellerProfile?.farm_name} · {format(new Date(), 'EEEE d MMMM')}
              </Text>
            </View>
          </View>
          <IconButton icon="notifications-outline" badge={unread} onPress={() => router.push('/(tabs)/orders')} />
        </View>

        <View style={{ marginTop: 14 }}>
          <OfflineBanner />
        </View>

        {/* Farm hero */}
        <OrganicFloat style={{ paddingHorizontal: 20, marginTop: 4 }}>
          <View style={{ height: 190, borderRadius: 26, overflow: 'hidden' }}>
            <Image
              source={{ uri: sellerProfile?.farm_photo_url ?? HERO_IMAGES[0] }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(47,58,31,0.88)']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', padding: 20 }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Today's sales</Text>
              <CountUp
                value={todaysRevenue}
                prefix="$"
                decimals={2}
                style={{ color: '#fff', fontSize: 40, fontWeight: '700', letterSpacing: -1 }}
              />
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>
                {inProgress.length} in progress · {incoming.length} waiting for you
              </Text>
            </LinearGradient>
          </View>
        </OrganicFloat>

        {/* Incoming orders */}
        <View style={{ paddingHorizontal: 20, marginTop: 26 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>Incoming orders</Text>
            <Pressable onPress={() => router.push('/(tabs)/orders')}>
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>See all</Text>
            </Pressable>
          </View>
          {error ? (
            <ErrorState message={error} onRetry={loadMarket} />
          ) : isLoading ? (
            <View style={{ gap: 10 }}>
              <Skeleton height={86} radius={22} />
              <Skeleton height={86} radius={22} />
            </View>
          ) : incoming.length === 0 ? (
            <EmptyState
              icon="checkmark-done-outline"
              title="No new orders right now"
              description="New orders appear here the moment a buyer places one, and you will get a notification."
            />
          ) : (
            incoming.map((o, i) => (
              <FloatIn key={o.id} delay={i * 80}>
                <Card onPress={() => router.push(`/order/${o.id}`)} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar uri={o.buyer_avatar_url} name={o.buyer_name} size={48} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{o.buyer_name}</Text>
                      <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                        {o.items.map((it) => `${it.quantity} ${it.product_name_snapshot}`).join(', ')}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>{o.delivery_window}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                        ${o.total.toFixed(2)}
                      </Text>
                      <Badge status={o.status} />
                    </View>
                  </View>
                </Card>
              </FloatIn>
            ))
          )}
        </View>

        {/* Low stock */}
        {lowStock.length > 0 ? (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600', marginBottom: 12 }}>
              Running low
            </Text>
            {lowStock.map((p) => (
              <Card
                key={p.id}
                tint={colors.tile2}
                onPress={() => router.push('/(tabs)/products')}
                style={{ marginBottom: 10 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Image source={{ uri: p.photos[0] }} style={{ width: 44, height: 44, borderRadius: 22 }} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{p.name}</Text>
                    <Text style={{ color: colors.accent, fontSize: 12, marginTop: 2 }}>
                      Only {p.stock} {p.unit} left
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        <View style={{ marginTop: 26 }}>
          <MakerQuoteBand index={1} />
        </View>
      </Animated.ScrollView>
    </View>
  );
}