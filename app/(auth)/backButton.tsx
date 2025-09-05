import { useAuth } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity } from 'react-native';

export default function BackButton() {
  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn } = useAuth();

  const handlePress = () => {
    const authRoutes = [
      '/(auth)/sign-in',
      '/(auth)/sign-up',
      '/(auth)/forgot-password',
      '/(auth)/resetPassword',
      '/(auth)/verification',
    ];

    if (isSignedIn && authRoutes.includes(pathname)) {
      router.replace('/(app)/home');
    } else {
      router.back();
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <Ionicons name="arrow-back" size={24} color="#fff" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 20,
    left: 20,
    zIndex: 10,
  },
});