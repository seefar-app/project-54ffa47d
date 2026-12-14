import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Card from '@/components/ui/Card';
import LeafBadge from './LeafBadge';
import { useTheme } from '@/hooks/useTheme';
import { Product, SellerProfile } from '@/types';

interface Props {
  product: Product;
  seller?: SellerProfile;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
  onAdd?: () => void;
}

export default function ProduceCard({
  product,
  seller,
  isFavorite,
  onPress,
  onToggleFavorite,
  onAdd,
}: Props) {
  const { colors } = useTheme();
  const soldOut = product.stock <= 0 || product.status === 'out_of_stock';

  return (
    <Card onPress={onPress} padded={false} style={{ width: '100%' }}>
      <View style={{ padding: 8 }}>
        <View style={{ borderRadius: 16, overflow: 'hidden' }}>
          <Image
            source={{ uri: product.photos[0] }}
            style={{ width: '100%', height: 118, opacity: soldOut ? 0.5 : 1 }}
            contentFit="cover"
          />
          <Pressable
            onPress={onToggleFavorite}
            hitSlop={8}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: 'rgba(251,248,243,0.92)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={17}
              color={isFavorite ? colors.accent : colors.text}
            />
          </Pressable>
          {product.is_organic_certified ? (
            <View style={{ position: 'absolute', left: 8, top: 8 }}>
              <LeafBadge compact />
            </View>
          ) : null}
          {soldOut ? (
            <View
              style={{
                position: 'absolute',
                left: 8,
                bottom: 8,
                backgroundColor: colors.text,
                borderRadius: 999,
                paddingHorizontal: 9,
                paddingVertical: 3,
              }}
            >
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: '600' }}>Sold out</Text>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 4, paddingTop: 10, paddingBottom: 4 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
            {product.name}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
            {seller?.farm_name ?? 'Local farm'}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 8,
            }}
          >
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
              ${product.price_per_unit.toFixed(2)}
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '400' }}>
                {' '}
                /{product.unit}
              </Text>
            </Text>
            {onAdd && !soldOut ? (
              <Pressable
                onPress={onAdd}
                hitSlop={8}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="add" size={18} color="#fff" />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}