import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useMarketStore } from '@/store/useMarketStore';
import { useTheme } from '@/hooks/useTheme';
import ScreenHeader from '@/components/shared/ScreenHeader';
import LeafBadge from '@/components/shared/LeafBadge';
import Card from '@/components/ui/Card';
import Button, { IconButton } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import BottomSheet from '@/components/ui/BottomSheet';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import FloatIn from '@/components/motion/FloatIn';
import { Product, ProductCategory, ProductUnit } from '@/types';

const CATS: ProductCategory[] = ['vegetables', 'fruit', 'dairy', 'eggs', 'grains', 'honey'];
const UNITS: ProductUnit[] = ['kg', 'bunch', 'piece', 'dozen'];

export default function ProductsScreen() {
  const { colors } = useTheme();
  const sellerProfile = useAuthStore((s) => s.sellerProfile);
  const { products, saveProduct, deleteProduct, adjustStock } = useMarketStore();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('vegetables');
  const [unit, setUnit] = useState<ProductUnit>('kg');
  const [certified, setCertified] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const mine = useMemo(
    () => products.filter((p) => p.seller_id === sellerProfile?.id),
    [products, sellerProfile]
  );

  const openNew = () => {
    setEditing(null);
    setName('');
    setPrice('');
    setStock('');
    setDescription('');
    setCategory('vegetables');
    setUnit('kg');
    setCertified(true);
    setPhoto(null);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setPrice(String(p.price_per_unit));
    setStock(String(p.stock));
    setDescription(p.description);
    setCategory(p.category);
    setUnit(p.unit);
    setCertified(p.is_organic_certified);
    setPhoto(p.photos[0] ?? null);
    setFormError(null);
    setSheetOpen(true);
  };

  const pickPhoto = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setFormError('Permission is needed to add a photo. You can enable it in Settings.');
        return;
      }
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (!result.canceled && result.assets[0]) setPhoto(result.assets[0].uri);
    } catch {
      setFormError('We could not open the photo picker. Please try again.');
    }
  };

  const submit = async () => {
    setFormError(null);
    const priceNum = parseFloat(price);
    const stockNum = parseInt(stock, 10);
    if (!name.trim()) {
      setFormError('Give your product a name.');
      return;
    }
    if (!priceNum || priceNum <= 0) {
      setFormError('Enter a price greater than zero.');
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setFormError('Enter how many units you have in stock.');
      return;
    }
    if (!sellerProfile) {
      setFormError('Your farm profile is missing. Log out and back in.');
      return;
    }
    setSaving(true);
    try {
      await saveProduct({
        id: editing?.id,
        seller_id: sellerProfile.id,
        name: name.trim(),
        category,
        description: description.trim(),
        price_per_unit: priceNum,
        unit,
        stock: stockNum,
        is_organic_certified: certified,
        photos: photo ? [photo] : undefined,
        harvest_date: editing?.harvest_date ?? new Date().toISOString(),
        status: editing?.status === 'hidden' ? 'hidden' : undefined,
      });
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (p: Product) => {
    Alert.alert('Delete product', `Remove ${p.name} from your catalogue?`, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteProduct(p.id) },
    ]);
  };

  const toggleHidden = async (p: Product) => {
    await saveProduct({
      ...p,
      seller_id: p.seller_id,
      status: p.status === 'hidden' ? 'active' : 'hidden',
    });
  };

  const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.primary : colors.secondary,
      }}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontSize: 13, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="My products"
        subtitle={`${mine.length} in your catalogue`}
        right={<IconButton icon="add" onPress={openNew} tint={colors.primary} />}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {mine.length === 0 ? (
          <EmptyState
            icon="leaf-outline"
            title="Add your first product"
            description="Photograph what you have harvested, set a price and stock, and buyers can order it today."
            actionLabel="Add product"
            onAction={openNew}
          />
        ) : (
          mine.map((p, i) => (
            <FloatIn key={p.id} delay={Math.min(i * 60, 300)}>
              <Card style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Image
                    source={{ uri: p.photos[0] }}
                    style={{ width: 76, height: 76, borderRadius: 18, opacity: p.status === 'hidden' ? 0.45 : 1 }}
                    contentFit="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>
                        {p.name}
                      </Text>
                      {p.is_organic_certified ? <LeafBadge compact /> : null}
                    </View>
                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                      ${p.price_per_unit.toFixed(2)} / {p.unit}
                    </Text>
                    <View style={{ marginTop: 6 }}>
                      {p.status === 'hidden' ? (
                        <Badge label="Hidden" bg={colors.secondary} fg={colors.textMuted} />
                      ) : p.stock === 0 ? (
                        <Badge label="Out of stock" bg="#fde8e6" fg={colors.error} />
                      ) : p.stock <= 8 ? (
                        <Badge label="Low stock" bg={colors.tile2} fg={colors.accent} />
                      ) : (
                        <Badge label="In stock" />
                      )}
                    </View>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 14,
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Pressable
                      onPress={() => adjustStock(p.id, -1)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.secondary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="remove" size={16} color={colors.text} />
                    </Pressable>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600', minWidth: 40, textAlign: 'center' }}>
                      {p.stock} {p.unit}
                    </Text>
                    <Pressable
                      onPress={() => adjustStock(p.id, 1)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="add" size={16} color="#fff" />
                    </Pressable>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 14 }}>
                    <Pressable onPress={() => toggleHidden(p)} hitSlop={8}>
                      <Ionicons
                        name={p.status === 'hidden' ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.textBody}
                      />
                    </Pressable>
                    <Pressable onPress={() => openEdit(p)} hitSlop={8}>
                      <Ionicons name="create-outline" size={20} color={colors.textBody} />
                    </Pressable>
                    <Pressable onPress={() => confirmDelete(p)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={20} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            </FloatIn>
          ))
        )}
      </ScrollView>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={editing ? 'Edit product' : 'New product'}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <View
              style={{
                width: 92,
                height: 92,
                borderRadius: 22,
                backgroundColor: colors.tile1,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {photo ? (
                <Image source={{ uri: photo }} style={{ width: 92, height: 92 }} contentFit="cover" />
              ) : (
                <Ionicons name="image-outline" size={30} color={colors.primary} />
              )}
            </View>
            <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
              <Button title="Take photo" icon="camera-outline" variant="secondary" small onPress={() => pickPhoto(true)} />
              <Button title="Choose from gallery" icon="images-outline" variant="outline" small onPress={() => pickPhoto(false)} />
            </View>
          </View>

          <Input label="Product name" value={name} onChangeText={setName} placeholder="Heirloom tomatoes" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Input label="Price ($)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="4.50" />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="In stock" value={stock} onChangeText={setStock} keyboardType="number-pad" placeholder="40" />
            </View>
          </View>

          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 8 }}>Unit</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {UNITS.map((u) => (
              <Chip key={u} label={u} active={unit === u} onPress={() => setUnit(u)} />
            ))}
          </View>

          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500', marginBottom: 8 }}>Category</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {CATS.map((c) => (
              <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>

          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="How it was grown, how it tastes"
            multiline
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>Certified organic</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Shows the leaf badge to buyers</Text>
            </View>
            <Switch
              value={certified}
              onValueChange={setCertified}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>

          {formError ? (
            <Text style={{ color: colors.error, fontSize: 13, marginBottom: 12 }}>{formError}</Text>
          ) : null}

          <Button title={editing ? 'Save changes' : 'Publish product'} onPress={submit} loading={saving} />
        </ScrollView>
      </BottomSheet>
    </View>
  );
}