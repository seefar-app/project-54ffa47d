import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import FloatIn from '@/components/motion/FloatIn';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/hooks/useTheme';
import { UserRole } from '@/types';

export default function SignupScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const signup = useAuthStore((s) => s.signup);
  const clearError = useAuthStore((s) => s.clearError);
  const authError = useAuthStore((s) => s.authError);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const [role, setRole] = useState<UserRole>('buyer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [farmName, setFarmName] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [farmBio, setFarmBio] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const touch = () => {
    if (authError) clearError();
    if (localError) setLocalError(null);
  };

  const submit = async () => {
    clearError();
    setLocalError(null);
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setLocalError('Please fill in your name, email, phone and a password.');
      return;
    }
    if (!email.includes('@')) {
      setLocalError('That email address does not look right.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Your password needs at least 6 characters.');
      return;
    }
    if (!address.trim()) {
      setLocalError(role === 'buyer' ? 'Please add a delivery address.' : 'Please add your farm address.');
      return;
    }
    if (role === 'seller' && !farmName.trim()) {
      setLocalError('Please tell us your farm name.');
      return;
    }
    await signup({
      role,
      name,
      email,
      phone,
      password,
      address,
      farmName,
      farmLocation,
      farmBio,
    });
  };

  const message = localError ?? authError;

  const RoleCard = ({
    value,
    icon,
    title,
    text,
    tint,
  }: {
    value: UserRole;
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    text: string;
    tint: string;
  }) => {
    const active = role === value;
    return (
      <Pressable
        onPress={() => {
          setRole(value);
          touch();
        }}
        style={{
          flex: 1,
          borderRadius: 22,
          padding: 14,
          backgroundColor: active ? tint : colors.card,
          borderWidth: 2,
          borderColor: active ? colors.primary : colors.border,
          gap: 4,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Ionicons name={icon} size={24} color={active ? colors.primary : colors.textMuted} />
          {active ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
        </View>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: 6 }}>{title}</Text>
        <Text style={{ color: colors.textBody, fontSize: 12, lineHeight: 17 }}>{text}</Text>
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>

        <FloatIn>
          <Text
            style={{
              color: colors.text,
              fontSize: 30,
              fontWeight: '600',
              letterSpacing: -0.6,
              marginTop: 18,
            }}
          >
            Join the market
          </Text>
          <Text style={{ color: colors.textBody, fontSize: 14, marginTop: 4, marginBottom: 20 }}>
            Pick how you will use the app. You can only be one at a time.
          </Text>

          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 22 }}>
            <RoleCard
              value="buyer"
              icon="basket-outline"
              title="I want to buy"
              text="Households and restaurants ordering organic produce."
              tint={colors.tile1}
            />
            <RoleCard
              value="seller"
              icon="storefront-outline"
              title="I want to sell"
              text="Farmers and food makers with a catalogue to share."
              tint={colors.tile2}
            />
          </View>

          <Input label="Full name" icon="person-outline" value={name} onChangeText={(t) => { setName(t); touch(); }} placeholder="Your name" />
          <Input
            label="Email"
            icon="mail-outline"
            value={email}
            onChangeText={(t) => { setEmail(t); touch(); }}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <Input
            label="Phone"
            icon="call-outline"
            value={phone}
            onChangeText={(t) => { setPhone(t); touch(); }}
            keyboardType="phone-pad"
            placeholder="+213 555 00 00 00"
          />
          <Input
            label="Password"
            icon="lock-closed-outline"
            secure
            value={password}
            onChangeText={(t) => { setPassword(t); touch(); }}
            placeholder="At least 6 characters"
          />

          <Input
            label={role === 'buyer' ? 'Delivery address' : 'Farm address'}
            icon="location-outline"
            value={address}
            onChangeText={(t) => { setAddress(t); touch(); }}
            placeholder={role === 'buyer' ? '12 Rue des Oliviers, Algiers' : 'Route de Blida, Mitidja'}
          />

          {role === 'seller' ? (
            <>
              <Input
                label="Farm name"
                icon="leaf-outline"
                value={farmName}
                onChangeText={(t) => { setFarmName(t); touch(); }}
                placeholder="Green Valley Farm"
              />
              <Input
                label="Farm location"
                icon="map-outline"
                value={farmLocation}
                onChangeText={(t) => { setFarmLocation(t); touch(); }}
                placeholder="Mitidja, Blida"
              />
              <Input
                label="Your farm story"
                icon="book-outline"
                value={farmBio}
                onChangeText={(t) => { setFarmBio(t); touch(); }}
                placeholder="What do you grow and how?"
                multiline
              />
            </>
          ) : null}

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

          <Button
            title={role === 'buyer' ? 'Create buyer account' : 'Open my farm stand'}
            onPress={submit}
            loading={isSubmitting}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20, gap: 4 }}>
            <Text style={{ color: colors.textBody, fontSize: 14 }}>Already have an account?</Text>
            <Pressable
              onPress={() => {
                clearError();
                router.replace('/(auth)/login');
              }}
            >
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '600' }}>Log in</Text>
            </Pressable>
          </View>
        </FloatIn>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}