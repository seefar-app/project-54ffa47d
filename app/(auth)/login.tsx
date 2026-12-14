import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import FloatIn from '@/components/motion/FloatIn';
import OrganicFloat from '@/components/motion/OrganicFloat';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/hooks/useTheme';
import { HERO_IMAGES } from '@/constants/mockData';

export default function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const clearError = useAuthStore((s) => s.clearError);
  const authError = useAuthStore((s) => s.authError);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async () => {
    clearError();
    setLocalError(null);
    if (!identifier.trim() || !password) {
      setLocalError('Please enter your email or phone and your password.');
      return;
    }
    await login(identifier, password);
  };

  const fillDemo = (email: string) => {
    clearError();
    setLocalError(null);
    setIdentifier(email);
    setPassword('password');
  };

  const message = localError ?? authError;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20 }}>
          <OrganicFloat>
            <View style={{ borderRadius: 28, overflow: 'hidden', height: 230 }}>
              <Image source={{ uri: HERO_IMAGES[0] }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              <LinearGradient
                colors={['transparent', 'rgba(47,58,31,0.82)']}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, justifyContent: 'flex-end', padding: 20 }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(251,248,243,0.94)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name="leaf" size={22} color={colors.primary} />
                </View>
                <Text style={{ color: '#fff', fontSize: 28, fontWeight: '600', letterSpacing: -0.5 }}>
                  From the farm,{'\n'}to your table.
                </Text>
              </LinearGradient>
            </View>
          </OrganicFloat>
        </View>

        <FloatIn delay={150} style={{ paddingHorizontal: 20, marginTop: 26 }}>
          <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600', letterSpacing: -0.4 }}>
            Welcome back
          </Text>
          <Text style={{ color: colors.textBody, fontSize: 14, marginTop: 4, marginBottom: 20 }}>
            Sign in to order fresh, or manage your harvest.
          </Text>

          <Input
            label="Email or phone"
            icon="person-outline"
            value={identifier}
            onChangeText={(t) => {
              setIdentifier(t);
              if (authError) clearError();
              if (localError) setLocalError(null);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            icon="lock-closed-outline"
            secure
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              if (authError) clearError();
              if (localError) setLocalError(null);
            }}
            placeholder="Your password"
          />

          {message ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                alignItems: 'flex-start',
                backgroundColor: '#fde8e6',
                borderRadius: 16,
                padding: 12,
                marginBottom: 14,
              }}
            >
              <Ionicons name="alert-circle" size={18} color={colors.error} />
              <Text style={{ color: colors.error, fontSize: 13, flex: 1 }}>{message}</Text>
            </View>
          ) : null}

          <Button title="Log in" onPress={submit} loading={isSubmitting} />

          <Pressable style={{ alignSelf: 'center', marginTop: 14 }}>
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '500' }}>Forgot password?</Text>
          </Pressable>

          <View style={{ marginTop: 22 }}>
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 8 }}>
              Try a demo account (password: password)
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => fillDemo('nadia@example.com')}
                style={{
                  flex: 1,
                  backgroundColor: colors.tile1,
                  borderRadius: 18,
                  padding: 12,
                  gap: 2,
                }}
              >
                <Ionicons name="basket-outline" size={18} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 4 }}>Buyer</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Nadia Belkacem</Text>
              </Pressable>
              <Pressable
                onPress={() => fillDemo('karim@greenvalley.farm')}
                style={{
                  flex: 1,
                  backgroundColor: colors.tile2,
                  borderRadius: 18,
                  padding: 12,
                  gap: 2,
                }}
              >
                <Ionicons name="storefront-outline" size={18} color={colors.accent} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 4 }}>Seller</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Green Valley Farm</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24, gap: 4 }}>
            <Text style={{ color: colors.textBody, fontSize: 14 }}>New here?</Text>
            <Pressable
              onPress={() => {
                clearError();
                router.push('/(auth)/signup');
              }}
            >
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '600' }}>Create an account</Text>
            </Pressable>
          </View>
        </FloatIn>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}