import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import ScreenHeader from '@/components/shared/ScreenHeader';
import Card from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import BottomSheet from '@/components/ui/BottomSheet';
import Badge from '@/components/ui/Badge';
import LeafBadge from '@/components/shared/LeafBadge';
import FloatIn from '@/components/motion/FloatIn';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const sellerProfile = useAuthStore((s) => s.sellerProfile);
  const { logout, isSubmitting, updateUser, updateSellerProfile } = useAuthStore();
  const orders = useMarketStore((s) => s.orders);

  const isSeller = user.role === 'seller';

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.default_address);
  const [farmName, setFarmName] = useState(sellerProfile?.farm_name ?? '');
  const [farmBio, setFarmBio] = useState(sellerProfile?.bio ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const [notifNew, setNotifNew] = useState(true);
  const [notifUpdates, setNotifUpdates] = useState(true);
  const [notifStock, setNotifStock] = useState(true);
  const [metric, setMetric] = useState(true);
  const [privatePhone, setPrivatePhone] = useState(true);

  const myOrders = orders.filter((o) =>
    isSeller ? o.seller_id === sellerProfile?.id : o.buyer_id === user.id
  );
  const delivered = myOrders.filter((o) => o.status === 'delivered').length;
  const spentOrEarned = myOrders
    .filter((o) => o.status === 'delivered')
    .reduce((s, o) => s + o.total, 0);

  const openEdit = () => {
    setName(user.name);
    setPhone(user.phone);
    setAddress(user.default_address);
    setFarmName(sellerProfile?.farm_name ?? '');
    setFarmBio(sellerProfile?.bio ?? '');
    setFormError(null);
    setEditOpen(true);
  };

  const saveProfile = async () => {
    if (!name.trim() || !phone.trim()) {
      setFormError('Name and phone cannot be empty.');
      return;
    }
    await updateUser({ name: name.trim(), phone: phone.trim(), default_address: address.trim() });
    if (isSeller) {
      await updateSellerProfile({ farm_name: farmName.trim(), bio: farmBio.trim() });
    }
    setEditOpen(false);
  };

  const changePhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow photo access to set your profile picture.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!res.canceled && res.assets[0]) await updateUser({ avatar_url: res.assets[0].uri });
    } catch {
      Alert.alert('Could not open photos', 'Please try again.');
    }
  };

  const confirmLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete account',
      'This permanently removes your account and order history. This cannot be undone.',
      [
        { text: 'Keep my account', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmLogout },
      ]
    );
  };

  const Row = ({
    label,
    hint,
    value,
    onChange,
  }: {
    label: string;
    hint?: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>{label}</Text>
        {hint ? <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Profile" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }}>
        <FloatIn>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable onPress={changePhoto}>
                <Avatar uri={user.avatar_url} name={user.name} size={68} ring />
                <View
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="camera" size={12} color="#fff" />
                </View>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 19, fontWeight: '600' }}>{user.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{user.email}</Text>
                <View style={{ marginTop: 8 }}>
                  <Badge
                    label={isSeller ? 'Seller' : 'Buyer'}
                    bg={isSeller ? colors.tile2 : colors.tile1}
                    fg={isSeller ? colors.accent : colors.primary}
                  />
                </View>
              </View>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 16, gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{isSeller ? 'Orders fulfilled' : 'Orders received'}</Text>
                <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  {delivered}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{isSeller ? 'Total earned' : 'Total spent'}</Text>
                <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                  ${spentOrEarned.toFixed(2)}
                </Text>
              </View>
            </View>
            <View style={{ marginTop: 14 }}>
              <Button title="Edit profile" variant="secondary" small icon="create-outline" onPress={openEdit} />
            </View>
          </Card>
        </FloatIn>

        {isSeller && sellerProfile ? (
          <FloatIn delay={80}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 10 }}>
              Your farm
            </Text>
            <Card padded={false}>
              <Image source={{ uri: sellerProfile.farm_photo_url }} style={{ width: '100%', height: 130 }} contentFit="cover" />
              <View style={{ padding: 16 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{sellerProfile.farm_name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{sellerProfile.location}</Text>
                <Text style={{ color: colors.textBody, fontSize: 14, lineHeight: 20, marginTop: 8 }}>
                  {sellerProfile.bio}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {sellerProfile.certifications.length === 0 ? (
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>No certifications added yet</Text>
                  ) : (
                    sellerProfile.certifications.map((c) => (
                      <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <LeafBadge compact />
                        <Text style={{ color: colors.text, fontSize: 12, fontWeight: '500' }}>{c}</Text>
                      </View>
                    ))
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 }}>
                  <Ionicons name="star" size={14} color={colors.accent} />
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
                    {sellerProfile.review_count ? sellerProfile.rating.toFixed(1) : 'No ratings yet'}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>({sellerProfile.review_count} reviews)</Text>
                </View>
              </View>
            </Card>
          </FloatIn>
        ) : (
          <FloatIn delay={80}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 10 }}>
              Delivery
            </Text>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ionicons name="location-outline" size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>Default address</Text>
                  <Text style={{ color: colors.textBody, fontSize: 13, marginTop: 2 }}>{user.default_address}</Text>
                </View>
              </View>
            </Card>
          </FloatIn>
        )}

        <FloatIn delay={140}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 10 }}>
            Notifications
          </Text>
          <Card>
            {isSeller ? (
              <Row label="New orders" hint="Alert me the moment a buyer orders" value={notifNew} onChange={setNotifNew} />
            ) : (
              <Row label="Order updates" hint="Accepted, on the way, delivered" value={notifUpdates} onChange={setNotifUpdates} />
            )}
            {isSeller ? (
              <Row label="Low stock" hint="When a product runs below 8 units" value={notifStock} onChange={setNotifStock} />
            ) : null}
          </Card>

          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600', marginTop: 24, marginBottom: 10 }}>
            Preferences
          </Text>
          <Card>
            <Row
              label="Metric units"
              hint={metric ? 'Showing kilograms' : 'Showing pounds'}
              value={metric}
              onChange={setMetric}
            />
            <Row
              label="Keep my phone private"
              hint="Only share it with a seller while an order is active"
              value={privatePhone}
              onChange={setPrivatePhone}
            />
          </Card>
        </FloatIn>

        <View style={{ marginTop: 28, gap: 12 }}>
          <Button title="Log out" variant="outline" icon="log-out-outline" onPress={confirmLogout} loading={isSubmitting} />
          <Button title="Delete account" variant="ghost" onPress={confirmDelete} />
        </View>
      </ScrollView>

      <BottomSheet visible={editOpen} onClose={() => setEditOpen(false)} title="Edit profile">
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Input label="Full name" value={name} onChangeText={setName} />
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label={isSeller ? 'Farm address' : 'Delivery address'} value={address} onChangeText={setAddress} />
          {isSeller ? (
            <>
              <Input label="Farm name" value={farmName} onChangeText={setFarmName} />
              <Input label="Farm story" value={farmBio} onChangeText={setFarmBio} multiline />
            </>
          ) : null}
          {formError ? <Text style={{ color: colors.error, fontSize: 13, marginBottom: 10 }}>{formError}</Text> : null}
          <Button title="Save changes" onPress={saveProfile} />
        </ScrollView>
      </BottomSheet>
    </View>
  );
}