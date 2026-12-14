import React from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View, ViewStyle, StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { useScalePress } from '@/components/motion/useScalePress';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  small,
}: Props) {
  const { colors } = useTheme();
  const { scale, onPressIn, onPressOut } = useScalePress(0.97);
  const isDisabled = disabled || loading;

  const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.primary, fg: '#ffffff', border: colors.primary },
    secondary: { bg: colors.secondary, fg: colors.text, border: colors.secondary },
    outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    destructive: { bg: colors.error, fg: '#ffffff', border: colors.error },
  };
  const p = palette[variant];

  return (
    <Pressable
      disabled={isDisabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View
        style={[
          {
            minHeight: small ? 40 : 52,
            borderRadius: 22,
            backgroundColor: p.bg,
            borderWidth: 1.5,
            borderColor: p.border,
            paddingHorizontal: small ? 16 : 22,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            opacity: isDisabled ? 0.55 : 1,
            transform: [{ scale }],
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={p.fg} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={p.fg} /> : null}
            <Text style={{ color: p.fg, fontSize: small ? 14 : 16, fontWeight: '600' }}>{title}</Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  badge,
  tint,
  size = 40,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  badge?: boolean;
  tint?: string;
  size?: number;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={20} color={tint ?? colors.text} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 9,
            right: 10,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.accent,
          }}
        />
      ) : null}
    </Pressable>
  );
}