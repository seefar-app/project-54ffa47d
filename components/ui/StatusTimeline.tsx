import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useTheme } from '@/hooks/useTheme';
import { Order, OrderStatus } from '@/types';
import { STATUS_COLORS } from '@/constants/Colors';

const FLOW: OrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
];

export default function StatusTimeline({ order }: { order: Order }) {
  const { colors } = useTheme();

  if (order.status === 'rejected' || order.status === 'cancelled') {
    const ev = order.events.find((e) => e.status === order.status);
    return (
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: STATUS_COLORS[order.status].bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="close" size={16} color={STATUS_COLORS[order.status].fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>
            {STATUS_COLORS[order.status].label}
          </Text>
          {order.rejection_reason ? (
            <Text style={{ color: colors.textBody, fontSize: 13, marginTop: 2 }}>
              {order.rejection_reason}
            </Text>
          ) : null}
          {ev ? (
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {format(new Date(ev.timestamp), 'MMM d, h:mm a')}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  const currentIndex = FLOW.indexOf(order.status);

  return (
    <View>
      {FLOW.map((step, i) => {
        const done = i <= currentIndex;
        const current = i === currentIndex;
        const ev = order.events.find((e) => e.status === step);
        const last = i === FLOW.length - 1;
        return (
          <View key={step} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: done ? colors.primary : colors.secondary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: current ? 3 : 0,
                  borderColor: colors.tile1,
                }}
              >
                {done ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
              </View>
              {!last ? (
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    minHeight: 28,
                    backgroundColor: i < currentIndex ? colors.primary : colors.border,
                  }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 16 }}>
              <Text
                style={{
                  color: done ? colors.text : colors.textMuted,
                  fontWeight: current ? '700' : '500',
                  fontSize: 14,
                }}
              >
                {STATUS_COLORS[step].label}
              </Text>
              {ev ? (
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 1 }}>
                  {format(new Date(ev.timestamp), 'MMM d, h:mm a')}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}