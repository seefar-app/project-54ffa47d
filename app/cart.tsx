import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import EmptyState from '@/components/ui/EmptyState';
import FloatIn from '@/components/motion/FloatIn';
import { DELIVERY_FEE, DELIVERY_WINDOWS } from '@/constants/mockData';
import { PaymentMethod } from '@/types';

export default function CartScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const { cart, products, sellers, setCartQuantity, removeFromCart, placeOrders } = useMarketStore();

  const [address, setAddress] = useState(user.default_address);
  const [window, setWindow] = useState(DELIVERY_WINDOWS[0]);
  const [note, setNote] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ ids: string[]; total: number } | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, typeof cart>();
    cart.forEach((c) => map.set(c.seller_id, [...(map.get(c.seller_id) ?? []), c]));
    return Array.from(map.entries()).map(([sellerId, items]) => ({
      seller: sellers.find((s) => s.id === sellerId),
      items: items
        .map((i) => ({ item: i, product: products.find((p) => p.id === i.product_id) }))
        .filter((x): x is { item: typeof x.item; product: NonNullable<typeof x.product> } => !!x.product),
    }));
  }, [cart, products, sellers]);

  const subtotal = groups.reduce(
    (s, g) => s + g.items.reduce((t, x) => t + x.product.price_per_unit * x.item.quantity, 0),
    0
  );
  const deliveryTotal = groups.length * DELIVERY_FEE;
  const total = subtotal + deliveryTotal;

  const place = async () => {
    setError(null);
    if (!address.trim()) {
      setError('Add a delivery address so the farm knows where to bring your order.');
      return;
    }
    setPlacing(true);
    try {
      const created = await placeOrders({
        buyerId: user.id,
        buyerName: user.name,
        buyerPhone: user.phone,
        buyerAvatar: user.avatar_url,
        address: address.trim(),
        window,
        note: note.trim(),
        payment,
      });
      if (created.length === 0) {
        setError('Your order could not be placed. Please try again.');
        return;
      }
      setConfirmed({ ids: created.map((o) => o.id), total: created.reduce((s, o) => s + o.total, 0) });
    } finally {
      setPlacing(false);
    }
  };

  if (confirmed) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 30,
          paddingTop: insets.top,
        }}
      >
        <FloatIn style={{ alignItems: 'center' }}>
          <View
            style={{
              width: 108,
              height: 108,
              borderRadius: 54,
              backgroundColor: colors.tile1,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            <Ionicons name="leaf" size={50} color={colors.primary} />
          </View>
          <Text style={{ color: colors.text, fontSize: 28, fontWeight: '600', letterSpacing: -0.5, textAlign: 'center' }}>
            Order placed
          </Text>
          <Text style={{ color: colors.textBody, fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>
            {confirmed.ids.length > 1
              ? `We sent ${confirmed.ids.length} orders to the farms. Each one will confirm shortly.`
              : 'The farm has your order and will confirm shortly.'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: colors.tile1,
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <Ionicons name="leaf" size={12} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Certified organic</Text>
            </View>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>${confirmed.total.toFixed(2)}</Text>
          </View>
          <View style={{ width: '100%', marginTop: 30, gap: 12 }}>
            <Button
              title="Track my order"
              onPress={() => {
                router.dismissAll?.();
                router.replace('/(tabs)/orders');
              }}
            />
            <Button
              title="Keep browsing"
              variant="ghost"
              onPress={() => {
                router.dismissAll?.();
                router.replace('/(tabs)');
              }}
            />
          </View>
        </FloatIn>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingTop: 18,
          paddingHorizontal: 20,
          paddingBottom: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ color: colors.text, fontSize: 26, fontWeight: '600', letterSpacing: -0.5 }}>Your basket</Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="close" size={18} color={colors.text} />
        </Pressable>
      </View>

      {cart.length === 0 ? (
        <EmptyState
          icon="basket-outline"
          title="Your basket is empty"
          description="Add a few things in season and they will wait here, grouped by farm."
          actionLabel="Browse produce"
          onAction={() => router.back()}
        />
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }}
          >
            {groups.map((g, gi) => (
              <FloatIn key={g.seller?.id ?? gi} delay={gi * 80}>
                <Card style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Ionicons name="storefront-outline" size={16} color={colors.primary} />
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                      {g.seller?.farm_name ?? 'Local farm'}
                    </Text>
                  </View>
                  {g.items.map(({ item, product }) => (
                    <View
                      key={product.id}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}
                    >
                      <Image source={{ uri: product.photos[0] }} style={{ width: 54, height: 54, borderRadius: 27 }} contentFit="cover" />
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>
                          {product.name}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                          ${product.price_per_unit.toFixed(2)} / {product.unit}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
                          <Pressable
                            onPress={() => setCartQuantity(product.id, item.quantity - 1)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 14,
                              backgroundColor: colors.secondary,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="remove" size={14} color={colors.text} />
                          </Pressable>
                          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{item.quantity}</Text>
                          <Pressable
                            onPress={() => setCartQuantity(product.id, item.quantity + 1)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 14,
                              backgroundColor: colors.primary,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="add" size={14} color="#fff" />
                          </Pressable>
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 8 }}>
                        <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>
                          ${(product.price_per_unit * item.quantity).toFixed(2)}
                        </Text>
                        <Pressable onPress={() => removeFromCart(product.id)} hitSlop={8}>
                          <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </Card>
              </FloatIn>
            ))}

            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 10, marginBottom: 10 }}>
              Delivery
            </Text>
            <Input
              label="Delivery address"
              icon="location-outline"
              value={address}
              onChangeText={(t) => {
                setAddress(t);
                if (error) setError(null);
              }}
              placeholder="Where should we bring it?"
            />
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 8 }}>Time window</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {DELIVERY_WINDOWS.map((w) => {
                const active = window === w;
                return (
                  <Pressable
                    key={w}
                    onPress={() => setWindow(w)}
                    style={{
                      paddingHorizontal: 14,
                      height: 38,
                      borderRadius: 19,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: active ? colors.primary : colors.card,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text style={{ color: active ? '#fff' : colors.text, fontSize: 12, fontWeight: '500' }}>{w}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Input
              label="Note for the farm"
              icon="chatbubble-outline"
              value={note}
              onChangeText={setNote}
              placeholder="Gate code, ripeness, anything helpful"
            />

            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 6, marginBottom: 10 }}>
              Payment
            </Text>
            {(
              [
                { key: 'cash', icon: 'cash-outline', title: 'Cash on delivery', text: 'Pay the farm when it arrives' },
                { key: 'card', icon: 'card-outline', title: 'Card', text: 'Secure checkout (demo, no charge)' },
              ] as { key: PaymentMethod; icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[]
            ).map((m) => {
              const active = payment === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => setPayment(m.key)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderRadius: 22,
                    marginBottom: 10,
                    backgroundColor: active ? colors.tile1 : colors.card,
                    borderWidth: 2,
                    borderColor: active ? colors.primary : colors.border,
                  }}
                >
                  <Ionicons name={m.icon} size={22} color={active ? colors.primary : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{m.title}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>{m.text}</Text>
                  </View>
                  {active ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
                </Pressable>
              );
            })}

            <Card style={{ marginTop: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ color: colors.textBody, fontSize: 14 }}>Subtotal</Text>
                <Text style={{ color: colors.text, fontSize: 14 }}>${subtotal.toFixed(2)}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ color: colors.textBody, fontSize: 14 }}>
                  Delivery ({groups.length} farm{groups.length > 1 ? 's' : ''})
                </Text>
                <Text style={{ color: colors.text, fontSize: 14 }}>${deliveryTotal.toFixed(2)}</Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  marginTop: 4,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                }}
              >
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Total</Text>
                <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>${total.toFixed(2)}</Text>
              </View>
            </Card>

            {error ? (
              <Text style={{ color: colors.error, fontSize: 13, marginTop: 12 }}>{error}</Text>
            ) : null}
          </ScrollView>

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
            }}
          >
            <Button title={`Place order  ·  $${total.toFixed(2)}`} onPress={place} loading={placing} />
          </View>
        </>
      )}
    </View>
  );
}