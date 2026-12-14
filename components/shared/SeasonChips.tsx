import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { CATEGORIES } from '@/constants/mockData';
import SwayChip from '@/components/motion/SwayChip';

interface Props {
  selected: string;
  onSelect: (key: string) => void;
}

export default function SeasonChips({ selected, onSelect }: Props) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
    >
      {CATEGORIES.map((c, i) => {
        const active = selected === c.key;
        return (
          <SwayChip key={c.key} index={i}>
            <Pressable
              onPress={() => onSelect(c.key)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 14,
                height: 40,
                borderRadius: 20,
                backgroundColor: active ? colors.primary : colors.card,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Ionicons
                name={c.icon as keyof typeof Ionicons.glyphMap}
                size={15}
                color={active ? '#fff' : colors.primary}
              />
              <Text style={{ color: active ? '#fff' : colors.text, fontSize: 13, fontWeight: '500' }}>
                {c.label}
              </Text>
            </Pressable>
          </SwayChip>
        );
      })}
    </ScrollView>
  );
}