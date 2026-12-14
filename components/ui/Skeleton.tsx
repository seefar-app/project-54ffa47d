import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export function Skeleton({
  width = '100%',
  height = 16,
  radius = 12,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
}) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ width, height, borderRadius: radius, backgroundColor: colors.secondary, opacity }}
    />
  );
}

export function ProduceGridSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 }}>
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            width: '48%',
            backgroundColor: colors.card,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 10,
            gap: 8,
          }}
        >
          <Skeleton height={110} radius={16} />
          <Skeleton width="70%" height={14} />
          <Skeleton width="40%" height={12} />
        </View>
      ))}
    </View>
  );
}