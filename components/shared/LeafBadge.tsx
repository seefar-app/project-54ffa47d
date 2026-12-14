import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';

export default function LeafBadge({ compact }: { compact?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: colors.tile1,
        paddingHorizontal: compact ? 6 : 9,
        paddingVertical: compact ? 3 : 4,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <Ionicons name="leaf" size={compact ? 11 : 13} color={colors.primary} />
      {!compact ? (
        <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '600' }}>Certified organic</Text>
      ) : null}
    </View>
  );
}