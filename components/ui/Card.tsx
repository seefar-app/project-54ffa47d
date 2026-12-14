import React from 'react';
import { Animated, Pressable, View, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useScalePress } from '@/components/motion/useScalePress';

interface Props {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  tint?: string;
  padded?: boolean;
}

// One Card for the whole app: radius 22, no shadow, hairline border.
export default function Card({ children, onPress, style, tint, padded = true }: Props) {
  const { colors } = useTheme();
  const { scale, onPressIn, onPressOut } = useScalePress(0.98);

  const base: ViewStyle = {
    backgroundColor: tint ?? colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: padded ? 16 : 0,
    overflow: 'hidden',
  };

  if (!onPress) return <View style={[base, style]}>{children}</View>;

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[base, style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}