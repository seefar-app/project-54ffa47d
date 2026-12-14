import React from 'react';
import { Text, View } from 'react-native';
import { STATUS_COLORS } from '@/constants/Colors';
import { OrderStatus } from '@/types';

interface Props {
  status?: OrderStatus;
  label?: string;
  bg?: string;
  fg?: string;
}

export default function Badge({ status, label, bg, fg }: Props) {
  const s = status ? STATUS_COLORS[status] : undefined;
  return (
    <View
      style={{
        backgroundColor: bg ?? s?.bg ?? '#e9f0d8',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: fg ?? s?.fg ?? '#4d7c0f', fontSize: 11, fontWeight: '600' }}>
        {label ?? s?.label ?? ''}
      </Text>
    </View>
  );
}