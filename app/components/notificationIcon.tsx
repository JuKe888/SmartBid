// components/NotificationIcon.tsx
import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function NotificationIcon({ onPress }: any) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Ionicons name="notifications-outline" size={30} color="#ff8500" />
    </TouchableOpacity>
  );
}
