import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import Button from './Button';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon, title, description, actionLabel, onAction }: Props) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 36, paddingVertical: 48 }}>
      <View
        style={{
          width: 84,
          height: 84,
          borderRadius: 42,
          backgroundColor: colors.tile1,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600', textAlign: 'center' }}>{title}</Text>
      <Text
        style={{
          color: colors.textBody,
          fontSize: 14,
          textAlign: 'center',
          marginTop: 6,
          lineHeight: 20,
        }}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: 20 }}>
          <Button title={actionLabel} onPress={onAction} small />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="Something went wrong"
      description={message}
      actionLabel="Try again"
      onAction={onRetry}
    />
  );
}