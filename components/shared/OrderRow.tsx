import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { useTheme } from '@/hooks/useTheme';
import { Order } from '@/types';

interface Props {
  order: Order;
  title: string;
  onPress: () => void;
}

export default function OrderRow({ order, title, onPress }: Props) {
  const { colors } = useTheme();
  const first = order.items[0];
  const extra = order.items.length - 1;
  return (
    <Card onPress={onPress} style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Image
          source={{ uri: first?.photo }}
          style={{ width: 56, height: 56, borderRadius: 28 }}
          contentFit="cover"
        />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
            {title}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
            {first?.product_name_snapshot}
            {extra > 0 ? ` +${extra} more` : ''}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
            {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
            ${order.total.toFixed(2)}
          </Text>
          <Badge status={order.status} />
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </Card>
  );
}