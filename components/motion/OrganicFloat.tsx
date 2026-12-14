import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle, StyleProp } from 'react-native';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Slow organic drift used for the hero card: a gentle sway that never fully stops.
export default function OrganicFloat({ children, style }: Props) {
  const drift = useRef(new Animated.Value(0)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [drift, entrance]);

  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const rotate = drift.interpolate({ inputRange: [0, 1], outputRange: ['-0.4deg', '0.4deg'] });
  const enterY = entrance.interpolate({ inputRange: [0, 1], outputRange: [28, 0] });

  return (
    <Animated.View
      style={[
        { opacity: entrance, transform: [{ translateY: enterY }, { translateY }, { rotate }] },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}