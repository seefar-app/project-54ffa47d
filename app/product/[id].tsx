import React, { useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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
import EmptyState from '@/components/ui/EmptyState';
import LeafBadge from '@/components/shared/LeafBadge';
import FloatIn from '@/components/motion/FloatIn';

const { width } = Dimensions.get('window');

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;
  const { products, sellers, favorites, toggleFavorite, addToCart, cart } = useMarketStore();

  const product = products.find((p) => p.id === id);
  const seller = sellers.find((s) => s.id === product?.seller_id);
  const [qty, setQty] = useState(1);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const checkScale = useRef(new Animated.Value(0)).current;

  const isFav = useMemo(
    () =>
      !!userId &&
      favorites.some((f) => f.user_id === userId && f.target_type === 'product' && f.target_id === id),
    [favorites, userId, id]
  );
  const sellerFav = useMemo(
    () =>
      !!userId &&
      favorites.some(
        (f) => f.user_id === userId && f.target_type === 'seller' && f.target_id === seller?.id
      ),
    [favorites, userId, seller]
  );

  if (!user) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  if (!product) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 60 }}>
        <EmptyState
          icon="leaf-outline"
          title="This product is gone"
          description="The farm may have removed it from their catalogue."
          actionLabel="Back to market"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const isOwner = user.role === 'seller';
  const soldOut = product.stock <= 0 || product.status === 'out_of_stock';
  const lineTotal = product.price_per_unit * qty;
  const inCart = cart.find((c) => c.product_id === product.id)?.quantity ?? 0;

  const handleAdd = async () => {
    const ok = await addToCart(product.id, qty);
    if (ok) {
      setAdded(true);
      checkScale.setValue(0);
      Animated.spring(checkScale, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 12 }).start();
      setTimeout(() => setAdded(false), 1800);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Rounded photo gallery on the sand canvas */}
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20 }}>
          <View style={{ borderRadius: 26, overflow: 'hidden' }}>
            <FlatList
              data={product.photos}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(u) => u}
              onMomentumScrollEnd={(e) =>
                setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / (width - 40)))
              }
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={{ width: width - 40, height: 300 }} contentFit="cover" />
              )}
            />
            <LinearGradient
              colors={['rgba(47,58,31,0.35)', 'transparent']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 90 }}
              pointerEvents="none"
            />
            <View style={{ position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Pressable
                onPress={() => router.back()}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(251,248,243,0.94)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={() => toggleFavorite(user.id, 'product', product.id)}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(251,248,243,0.94)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={20} color={isFav ? colors.accent : colors.text} />
              </Pressable>
            </View>
            {product.photos.length > 1 ? (
              <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 5 }}>
                {product.photos.map((_, i) => (
                  <View
                    key={i}
                    style={{
                      width: i === photoIndex ? 18 : 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: i === photoIndex ? '#fff' : 'rgba(255,255,255,0.55)',
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <FloatIn style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10, alignItems: 'center' }}>
            {product.is_organic_certified ? <LeafBadge /> : <Badge label="Farm fresh" bg={colors.tile2} fg={colors.accent} />}
            <Badge label={product.category} bg={colors.secondary} fg={colors.textBody} />
          </View>
          <Text style={{ color: colors.text, fontSize: 30, fontWeight: '600', letterSpacing: -0.6 }}>
            {product.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 6, gap: 4 }}>
            <Text style={{ color: colors.primary, fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
              ${product.price_per_unit.toFixed(2)}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>per {product.unit}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <View style={{ flex: 1, backgroundColor: colors.tile1, borderRadius: 18, padding: 12 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>Harvested</Text>
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
                {format(new Date(product.harvest_date), 'MMM d')}
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: soldOut ? '#fde8e6' : colors.tile2, borderRadius: 18, padding: 12 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>Availability</Text>
              <Text style={{ color: soldOut ? colors.error : colors.text, fontSize: 14, fontWeight: '600', marginTop: 2 }}>
                {soldOut ? 'Sold out' : `${product.stock} ${product.unit} left`}
              </Text>
            </View>
          </View>

          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24 }}>About this harvest</Text>
          <Text style={{ color: colors.textBody, fontSize: 14, lineHeight: 22, marginTop: 6 }}>
            {product.description}
          </Text>

          {product.is_organic_certified && seller ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                alignItems: 'center',
                backgroundColor: colors.tile4,
                borderRadius: 18,
                padding: 14,
                marginTop: 18,
              }}
            >
              <Ionicons name="ribbon-outline" size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Certified by</Text>
                <Text style={{ color: colors.textBody, fontSize: 13, marginTop: 1 }}>
                  {seller.certifications.join(', ') || 'Farm declaration'}
                </Text>
              </View>
            </View>
          ) : null}

          {seller ? (
            <>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 10 }}>
                From the farm
              </Text>
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar uri={seller.farm_photo_url} name={seller.farm_name} size={54} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{seller.farm_name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{seller.location}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Ionicons name="star" size={13} color={colors.accent} />
                      <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>
                        {seller.review_count ? seller.rating.toFixed(1) : 'New'}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>({seller.review_count})</Text>
                    </View>
                  </View>
                  {!isOwner ? (
                    <Pressable
                      onPress={() => toggleFavorite(user.id, 'seller', seller.id)}
                      hitSlop={8}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: sellerFav ? colors.tile2 : colors.secondary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons
                        name={sellerFav ? 'heart' : 'heart-outline'}
                        size={18}
                        color={sellerFav ? colors.accent : colors.text}
                      />
                    </Pressable>
                  ) : null}
                </View>
                <Text style={{ color: colors.textBody, fontSize: 13, lineHeight: 20, marginTop: 12 }}>
                  {seller.bio}
                </Text>
              </Card>
            </>
          ) : null}
        </FloatIn>
      </ScrollView>

      {/* Sticky buy bar */}
      {!isOwner ? (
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
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.secondary,
              borderRadius: 26,
              height: 52,
              paddingHorizontal: 6,
            }}
          >
            <Pressable
              onPress={() => setQty((q) => Math.max(1, q - 1))}
              style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="remove" size={18} color={colors.text} />
            </Pressable>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', minWidth: 26, textAlign: 'center' }}>
              {qty}
            </Text>
            <Pressable
              onPress={() => setQty((q) => Math.min(product.stock, q + 1))}
              style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="add" size={18} color={colors.text} />
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            {added ? (
              <Animated.View style={{ transform: [{ scale: checkScale }] }}>
                <Button title="Added to basket" icon="checkmark" onPress={() => router.push('/cart')} />
              </Animated.View>
            ) : (
              <Button
                title={soldOut ? 'Sold out' : `Add  ·  $${lineTotal.toFixed(2)}`}
                disabled={soldOut}
                onPress={handleAdd}
              />
            )}
          </View>
        </View>
      ) : null}
      {inCart > 0 && !isOwner ? (
        <Pressable
          onPress={() => router.push('/cart')}
          style={{
            position: 'absolute',
            right: 20,
            top: insets.top + 64,
            backgroundColor: colors.primary,
            borderRadius: 18,
            paddingHorizontal: 12,
            paddingVertical: 6,
            flexDirection: 'row',
            gap: 6,
            alignItems: 'center',
          }}
        >
          <Ionicons name="basket" size={14} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{inCart} in basket</Text>
        </Pressable>
      ) : null}
    </View>
  );
}