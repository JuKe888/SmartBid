import { useEffect } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import React from 'react';

export default function OAuthCallback() {
  const { getToken, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const processOAuth = async () => {
      if (!isLoaded) return;

      try {
        // Clerk now handles the OAuth redirect automatically
        // We just need to wait for the session to be ready
        const token = await getToken();
        if (token) {
          router.replace('/(app)/home'); // Redirect to home after successful auth
        } else {
          router.replace('/(auth)/sign-up'); // Redirect to login if no token
        }
      } catch (err) {
        console.error('OAuth processing error:', err);
        router.replace('/(auth)/sign-up'); // Redirect to login on error
      }
    };

    processOAuth();
  }, [getToken, isLoaded, router]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
      <Text style={{ marginTop: 16 }}>Completing authentication...</Text>
    </View>
  );
}