import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import StatusTimeline from '@/components/ui/StatusTimeline';
import BottomSheet from '@/components/ui/BottomSheet';
import Input from '@/components/ui/Input';
import EmptyState from '@/components/ui/EmptyState';
import LeafBadge from '@/components/shared/LeafBadge';
import FloatIn from '@/components/motion/FloatIn';
import { OrderStatus } from '@/types';

const NEXT_STEP: Partial<Record<OrderStatus, { next: OrderStatus; label: string; icon: keyof typeof Ionicons.glyphMap }>> = {
  accepted: { next: 'preparing', label: 'Start preparing', icon: 'restaurant-outline' },
  preparing: { next: 'ready', label: 'Mark ready', icon: 'checkmark-done-outline' },
  ready: { next: 'out_for_delivery', label: 'Out for delivery', icon: 'bicycle-outline' },
  out_for_delivery: { next: 'delivered', label: 'Mark delivered', icon: 'home-outline' },
};

const REJECT_REASONS = ['Out of stock', 'Cannot deliver to that address', 'Closed today', 'Other'];

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { orders, sellers, updateOrderStatus, rateOrder } = useMarketStore();

  const order = orders.find((o) => o.id === id);
  const seller = sellers.find((s) => s.id === order?.seller_id);

  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState(REJECT_REASONS[0]);
  const [rateOpen, setRateOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  if (!user) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 60 }}>
        <EmptyState
          icon="receipt-outline"
          title="Order not found"
          description="It may have been removed. Head back to your orders list."
          actionLabel="Back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const isSeller = user.role === 'seller';
  const showPhone = true;
  const step = NEXT_STEP[order.status];
  const canCancel = !isSeller && order.status === 'placed';
  const canRate = !isSeller && order.status === 'delivered' && !order.rated;

  const run = async (status: OrderStatus, actor: 'buyer' | 'seller', why?: string) => {
    setActionError(null);
    setBusy(true);
    try {
      const ok = await updateOrderStatus(order.id, status, actor, why);
      if (!ok) setActionError('That did not go through. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const callNumber = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() =>
      Alert.alert('Cannot place call', 'Calling is not available on this device.')
    );
  };

  const openMaps = (address: string) => {
    const q = encodeURIComponent(address);
    const url = Platform.OS === 'ios' ? `http://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
    Linking.openURL(url).catch(() => Alert.alert('Cannot open maps', 'Maps is not available on this device.'));
  };

  const confirmCancel = () => {
    Alert.alert('Cancel this order?', 'The farm will be told straight away.', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => run('cancelled', 'buyer') },
    ]);
  };

  const submitRating = async () => {
    await rateOrder(order.id, stars, comment);
    setRateOpen(false);
  };

  const contactName = isSeller ? order.buyer_name : seller?.farm_name ?? 'Farm';
  const contactPhone = isSeller ? order.buyer_phone : orders.length ? sellerPhone(seller?.user_id) : '';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 20,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '600', letterSpacing: -0.4 }}>
            Order #{order.id.slice(-4).toUpperCase()}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            Placed {format(new Date(order.created_at), 'MMM d, h:mm a')}
          </Text>
        </View>
        <Badge status={order.status} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }}>
        {/* Contact card: client info for sellers, farm info for buyers */}
        <FloatIn>
          <Card>
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 10 }}>
              {isSeller ? 'Client' : 'Your farm'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar
                uri={isSeller ? order.buyer_avatar_url : seller?.farm_photo_url}
                name={contactName}
                size={56}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{contactName}</Text>
                {!isSeller && seller ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{seller.location}</Text>
                ) : null}
                {isSeller && !order.buyer_avatar_url ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>No profile photo provided</Text>
                ) : null}
              </View>
              {showPhone && contactPhone ? (
                <Pressable
                  onPress={() => callNumber(contactPhone)}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="call" size={20} color="#fff" />
                </Pressable>
              ) : null}
            </View>
            {isSeller ? (
              <>
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />
                <Pressable
                  onPress={() => callNumber(order.buyer_phone)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                >
                  <Ionicons name="call-outline" size={18} color={colors.primary} />
                  <Text style={{ color: colors.text, fontSize: 14, flex: 1 }}>{order.buyer_phone}</Text>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Call</Text>
                </Pressable>
                <Pressable
                  onPress={() => openMaps(order.delivery_address)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}
                >
                  <Ionicons name="location-outline" size={18} color={colors.primary} />
                  <Text style={{ color: colors.text, fontSize: 14, flex: 1 }}>{order.delivery_address}</Text>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Open maps</Text>
                </Pressable>
              </>
            ) : null}
          </Card>
        </FloatIn>

        {/* Tracking */}
        <FloatIn delay={80}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 12 }}>
            {isSeller ? 'Progress' : 'Tracking'}
          </Text>
          <Card>
            <StatusTimeline order={order} />
          </Card>
        </FloatIn>

        {/* Items */}
        <FloatIn delay={140}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 12 }}>
            Items
          </Text>
          <Card>
            {order.items.map((it, i) => (
              <View
                key={it.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingTop: i === 0 ? 0 : 12,
                  marginTop: i === 0 ? 0 : 12,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <Image source={{ uri: it.photo }} style={{ width: 50, height: 50, borderRadius: 25 }} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>
                      {it.product_name_snapshot}
                    </Text>
                    <LeafBadge compact />
                  </View>
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                    {it.quantity} {it.unit} x ${it.unit_price_snapshot.toFixed(2)}
                  </Text>
                </View>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>
                  ${(it.quantity * it.unit_price_snapshot).toFixed(2)}
                </Text>
              </View>
            ))}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: colors.textBody, fontSize: 13 }}>Subtotal</Text>
              <Text style={{ color: colors.text, fontSize: 13 }}>${order.subtotal.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: colors.textBody, fontSize: 13 }}>Delivery</Text>
              <Text style={{ color: colors.text, fontSize: 13 }}>${order.delivery_fee.toFixed(2)}</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Total</Text>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>${order.total.toFixed(2)}</Text>
            </View>
          </Card>
        </FloatIn>

        {/* Delivery details */}
        <FloatIn delay={200}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 12 }}>
            Delivery details
          </Text>
          <Card>
            <DetailRow icon="location-outline" label="Address" value={order.delivery_address} />
            <DetailRow icon="time-outline" label="Window" value={order.delivery_window} />
            <DetailRow
              icon={order.payment_method === 'cash' ? 'cash-outline' : 'card-outline'}
              label="Payment"
              value={`${order.payment_method === 'cash' ? 'Cash on delivery' : 'Card'} · ${order.payment_status}`}
            />
            {order.buyer_note ? (
              <DetailRow icon="chatbubble-outline" label="Note" value={order.buyer_note} />
            ) : null}
          </Card>
        </FloatIn>

        {actionError ? (
          <Text style={{ color: colors.error, fontSize: 13, marginTop: 14 }}>{actionError}</Text>
        ) : null}
      </ScrollView>

      {/* Action bar */}
      {(isSeller && (order.status === 'placed' || step)) || canCancel || canRate ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.card,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: insets.bottom + 14,
            gap: 10,
          }}
        >
          {isSeller && order.status === 'placed' ? (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Button title="Decline" variant="outline" onPress={() => setRejectOpen(true)} disabled={busy} />
              </View>
              <View style={{ flex: 1.4 }}>
                <Button
                  title="Accept order"
                  icon="checkmark"
                  onPress={() => run('accepted', 'seller')}
                  loading={busy}
                />
              </View>
            </View>
          ) : null}
          {isSeller && step ? (
            <Button title={step.label} icon={step.icon} onPress={() => run(step.next, 'seller')} loading={busy} />
          ) : null}
          {canCancel ? (
            <Button title="Cancel order" variant="outline" onPress={confirmCancel} loading={busy} />
          ) : null}
          {canRate ? (
            <Button title="Rate this farm" icon="star-outline" onPress={() => setRateOpen(true)} />
          ) : null}
        </View>
      ) : null}

      {/* Reject sheet */}
      <BottomSheet visible={rejectOpen} onClose={() => setRejectOpen(false)} title="Decline this order">
        <Text style={{ color: colors.textBody, fontSize: 13, marginBottom: 12 }}>
          Let the buyer know why. They will be notified right away.
        </Text>
        <View style={{ gap: 8, marginBottom: 16 }}>
          {REJECT_REASONS.map((r) => {
            const active = reason === r;
            return (
              <Pressable
                key={r}
                onPress={() => setReason(r)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: active ? colors.tile1 : colors.secondary,
                  borderWidth: 2,
                  borderColor: active ? colors.primary : 'transparent',
                }}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text style={{ color: colors.text, fontSize: 14 }}>{r}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button
          title="Decline order"
          variant="destructive"
          onPress={async () => {
            setRejectOpen(false);
            await run('rejected', 'seller', reason);
          }}
        />
      </BottomSheet>

      {/* Rating sheet */}
      <BottomSheet visible={rateOpen} onClose={() => setRateOpen(false)} title="How was it?">
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 16 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setStars(n)} hitSlop={6}>
              <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={36} color={colors.accent} />
            </Pressable>
          ))}
        </View>
        <Input
          label="Leave a comment (optional)"
          value={comment}
          onChangeText={setComment}
          placeholder="The tomatoes were incredible"
          multiline
        />
        <Button title="Submit rating" onPress={submitRating} />
      </BottomSheet>
    </View>
  );
}

function sellerPhone(userId?: string): string {
  const phones: Record<string, string> = {
    '0c0a2b1e-1111-4a11-8a01-000000000001': '+213 550 12 34 56',
    '0c0a2b1e-1111-4a11-8a01-000000000002': '+213 661 22 33 44',
    '0c0a2b1e-1111-4a11-8a01-000000000003': '+213 770 98 76 54',
  };
  return userId ? phones[userId] ?? '' : '';
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 8 }}>
      <Ionicons name={icon} size={18} color={colors.primary} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textMuted, fontSize: 11 }}>{label}</Text>
        <Text style={{ color: colors.text, fontSize: 14, marginTop: 1 }}>{value}</Text>
      </View>
    </View>
  );
}