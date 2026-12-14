import React, { useEffect, useRef } from 'react';
import { Animated, ViewStyle, StyleProp } from 'react-native';

interface Props {
  children: React.ReactNode;
  index: number;
  style?: StyleProp<ViewStyle>;
}

// Chips sway into place one after another, like leaves settling.
export default function SwayChip({ children, index, style }: Props) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: 1,
      delay: 220 + index * 70,
      useNativeDriver: true,
      speed: 8,
      bounciness: 9,
    }).start();
  }, [index, progress]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '0deg'] });

  return (
    <Animated.View style={[{ opacity: progress, transform: [{ translateX }, { rotate }] }, style]}>
      {children}
    </Animated.View>
  );
}