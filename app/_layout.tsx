import 'react-native-gesture-handler';
import '../global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, LayoutAnimation, Platform, UIManager, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Text } from 'react-native';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const queryClient = new QueryClient();

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const sellerProfile = useAuthStore((s) => s.sellerProfile);
  const registerSeller = useMarketStore((s) => s.registerSeller);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (sellerProfile) registerSeller(sellerProfile);
  }, [sellerProfile, registerSeller]);

  useEffect(() => {
    if (isInitializing) return;
    const first = segments[0] as string | undefined;
    const inAuth = first === '(auth)';
    const atRoot = first === undefined || (first as string) === 'index';
    if (!isAuthenticated && !inAuth) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && (inAuth || atRoot)) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      router.replace('/(tabs)');
    }
  }, [isInitializing, isAuthenticated, segments, router]);

  // The splash is gated on isInitializing ONLY, never on isSubmitting.
  if (isInitializing) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: colors.tile1,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="leaf" size={40} color={colors.primary} />
        </View>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '600', letterSpacing: -0.4 }}>
          Organic Market
        </Text>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="cart" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}