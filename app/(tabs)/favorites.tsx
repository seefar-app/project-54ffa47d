import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import ScreenHeader from '@/components/shared/ScreenHeader';
import ProduceCard from '@/components/shared/ProduceCard';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import FloatIn from '@/components/motion/FloatIn';

export default function FavoritesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const { products, sellers, favorites, toggleFavorite, addToCart } = useMarketStore();
  const [tab, setTab] = useState<'products' | 'sellers'>('products');
  const [added, setAdded] = useState<string | null>(null);

  const favProducts = useMemo(
    () =>
      favorites
        .filter((f) => f.user_id === user.id && f.target_type === 'product')
        .map((f) => products.find((p) => p.id === f.target_id))
        .filter((p): p is NonNullable<typeof p> => !!p),
    [favorites, products, user.id]
  );

  const favSellers = useMemo(
    () =>
      favorites
        .filter((f) => f.user_id === user.id && f.target_type === 'seller')
        .map((f) => sellers.find((s) => s.id === f.target_id))
        .filter((s): s is NonNullable<typeof s> => !!s),
    [favorites, sellers, user.id]
  );

  const rows: (typeof favProducts)[] = [];
  for (let i = 0; i < favProducts.length; i += 2) rows.push(favProducts.slice(i, i + 2));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Favorites" subtitle="Your saved produce and farms" />

      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 14 }}>
        {(['products', 'sellers'] as const).map((t) => {
          const active = tab === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={{
                paddingHorizontal: 18,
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
                {t === 'products' ? `Produce (${favProducts.length})` : `Farms (${favSellers.length})`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {added ? (
          <View
            style={{
              backgroundColor: colors.tile1,
              borderRadius: 16,
              padding: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>{added} added to your basket.</Text>
            <Pressable onPress={() => router.push('/cart')}>
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>View</Text>
            </Pressable>
          </View>
        ) : null}

        {tab === 'products' ? (
          favProducts.length === 0 ? (
            <EmptyState
              icon="heart-outline"
              title="Nothing saved yet"
              description="Tap the heart on any product to keep it here for a quick reorder."
              actionLabel="Browse produce"
              onAction={() => router.push('/(tabs)')}
            />
          ) : (
            <View style={{ gap: 12 }}>
              {rows.map((row, ri) => (
                <FloatIn key={ri} delay={ri * 70}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {row.map((p) => (
                      <View key={p.id} style={{ flex: 1 }}>
                        <ProduceCard
                          product={p}
                          seller={sellers.find((s) => s.id === p.seller_id)}
                          isFavorite
                          onPress={() => router.push(`/product/${p.id}`)}
                          onToggleFavorite={() => toggleFavorite(user.id, 'product', p.id)}
                          onAdd={async () => {
                            const ok = await addToCart(p.id, 1);
                            if (ok) setAdded(p.name);
                          }}
                        />
                      </View>
                    ))}
                    {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
                  </View>
                </FloatIn>
              ))}
            </View>
          )
        ) : favSellers.length === 0 ? (
          <EmptyState
            icon="storefront-outline"
            title="No saved farms"
            description="Save a farm from any product page to follow what they harvest next."
          />
        ) : (
          favSellers.map((s, i) => (
            <FloatIn key={s.id} delay={i * 70}>
              <Card style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Image source={{ uri: s.farm_photo_url }} style={{ width: 56, height: 56, borderRadius: 28 }} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{s.farm_name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{s.location}</Text>
                  </View>
                  <Pressable onPress={() => toggleFavorite(user.id, 'seller', s.id)} hitSlop={8}>
                    <Ionicons name="heart" size={22} color={colors.accent} />
                  </Pressable>
                </View>
              </Card>
            </FloatIn>
          ))
        )}
      </ScrollView>
    </View>
  );
}