import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import ScreenHeader from '@/components/shared/ScreenHeader';
import OrderRow from '@/components/shared/OrderRow';
import OfflineBanner from '@/components/shared/OfflineBanner';
import EmptyState, { ErrorState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import FloatIn from '@/components/motion/FloatIn';

type Filter = 'active' | 'done' | 'all';

export default function OrdersScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const sellerProfile = useAuthStore((s) => s.sellerProfile);
  const { orders, isLoading, error, loadMarket, markNotificationsRead } = useMarketStore();
  const [filter, setFilter] = useState<Filter>('active');
  const [refreshing, setRefreshing] = useState(false);

  const isSeller = user.role === 'seller';

  const mine = useMemo(
    () =>
      orders.filter((o) => (isSeller ? o.seller_id === sellerProfile?.id : o.buyer_id === user.id)),
    [orders, isSeller, sellerProfile, user.id]
  );

  const list = useMemo(() => {
    const done = ['delivered', 'cancelled', 'rejected'];
    const filtered =
      filter === 'all'
        ? mine
        : filter === 'active'
        ? mine.filter((o) => !done.includes(o.status))
        : mine.filter((o) => done.includes(o.status));
    return [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [mine, filter]);

  const sellers = useMarketStore((s) => s.sellers);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMarket();
    markNotificationsRead(user.id);
    setRefreshing(false);
  }, [loadMarket, markNotificationsRead, user.id]);

  const tabs: { key: Filter; label: string }[] = [
    { key: 'active', label: isSeller ? 'Queue' : 'Active' },
    { key: 'done', label: 'Completed' },
    { key: 'all', label: 'All' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title={isSeller ? 'Order queue' : 'My orders'}
        subtitle={isSeller ? 'Prepare, pack and deliver' : 'Track every delivery'}
      />
      <OfflineBanner />

      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 14 }}>
        {tabs.map((t) => {
          const active = filter === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={{
                paddingHorizontal: 16,
                height: 38,
                borderRadius: 19,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? colors.primary : colors.card,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text style={{ color: active ? '#fff' : colors.text, fontSize: 13, fontWeight: '500' }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
      >
        {error ? (
          <ErrorState message={error} onRetry={loadMarket} />
        ) : isLoading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={92} radius={22} />
            <Skeleton height={92} radius={22} />
            <Skeleton height={92} radius={22} />
          </View>
        ) : list.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title={filter === 'done' ? 'No finished orders yet' : isSeller ? 'The queue is empty' : 'No orders yet'}
            description={
              isSeller
                ? 'When a buyer orders from your farm, it lands here with their delivery details.'
                : 'Pick something fresh from a local farm and your order will show up here with live tracking.'
            }
            actionLabel={isSeller ? undefined : 'Browse produce'}
            onAction={isSeller ? undefined : () => router.push('/(tabs)')}
          />
        ) : (
          list.map((o, i) => {
            const farm = sellers.find((s) => s.id === o.seller_id)?.farm_name ?? 'Local farm';
            return (
              <FloatIn key={o.id} delay={Math.min(i * 60, 300)}>
                <OrderRow
                  order={o}
                  title={isSeller ? o.buyer_name : farm}
                  onPress={() => router.push(`/order/${o.id}`)}
                />
              </FloatIn>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}