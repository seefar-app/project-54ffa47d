import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useMarketStore } from '@/store/useMarketStore';

export default function OfflineBanner() {
  const { colors } = useTheme();
  const isOffline = useMarketStore((s) => s.isOffline);
  if (!isOffline) return null;
  return (
    <View
      style={{
        marginHorizontal: 20,
        marginBottom: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: colors.tile2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <Ionicons name="cloud-offline-outline" size={16} color={colors.accent} />
      <Text style={{ color: colors.text, fontSize: 12, flex: 1 }}>
        You are offline. Showing saved products.
      </Text>
    </View>
  );
}