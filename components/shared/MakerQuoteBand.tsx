import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '@/components/ui/Avatar';
import { useTheme } from '@/hooks/useTheme';
import { STORY_QUOTES } from '@/constants/mockData';

export default function MakerQuoteBand({ index = 0 }: { index?: number }) {
  const { colors } = useTheme();
  const q = STORY_QUOTES[index % STORY_QUOTES.length];
  return (
    <View
      style={{
        marginHorizontal: 20,
        borderRadius: 22,
        backgroundColor: colors.tile2,
        padding: 20,
      }}
    >
      <Ionicons name="leaf-outline" size={22} color={colors.accent} />
      <Text
        style={{
          color: colors.text,
          fontSize: 17,
          lineHeight: 25,
          fontWeight: '500',
          marginTop: 10,
        }}
      >
        {q.quote}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }}>
        <Avatar uri={q.avatar} name={q.maker} size={38} />
        <View>
          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>{q.maker}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{q.farm}</Text>
        </View>
      </View>
    </View>
  );
}