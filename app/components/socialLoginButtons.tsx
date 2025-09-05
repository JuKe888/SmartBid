import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Alert } from 'react-native';
import { Button } from 'react-native-paper';
import { isClerkAPIResponseError, useSSO, useAuth, useUser } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useRouter } from 'expo-router';

WebBrowser.maybeCompleteAuthSession();

export default function SocialLoginButtons() {
  const { startSSOFlow } = useSSO();
  const { isSignedIn, signOut } = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);

  // Clear any existing session when component mounts
  useEffect(() => {
    const checkSession = async () => {
      if (isSignedIn) {
        // Force a clean sign out if user data isn't available
        if (!user) {
          await signOut();
          return;
        }
        
        if (user?.username && user?.firstName) {
          router.replace('/(app)/home');
        } else {
          router.replace('/(auth)/userProfile');
        }
      }
    };
    checkSession();
  }, [isSignedIn, user, router, signOut]);

  const handleGoogleSignIn = useCallback(async () => {
    setIsGoogleLoading(true);
    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        scheme: 'smartbid',
        path: 'oauth-native-callback',
      });

      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl,
      });

      if (createdSessionId) {
        await setActive?.({ session: createdSessionId });
        
        if (!user?.username || !user?.firstName) {
          router.replace('/(auth)/userProfile');
        } else {
          router.replace('/(app)/home');
        }
      }
    } catch (err) {
      if (isClerkAPIResponseError(err)) {
        Alert.alert('Error', err.errors[0]?.message || 'Sign in failed');
      } else {
        Alert.alert('Error', 'An unexpected error occurred');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  }, [startSSOFlow, router, user]);

  return (
    <View style={styles.socialContainer}>
      <Button
        icon={isGoogleLoading ? () => <ActivityIndicator color="#fff" /> : "google"}
        mode="contained"
        onPress={handleGoogleSignIn}
        style={[styles.socialButton, styles.googleButton]}
        labelStyle={styles.socialLabel}
        contentStyle={styles.socialContent}
        disabled={isGoogleLoading || isAppleLoading}
      >
        {isGoogleLoading ? 'Signing in...' : 'Continue with Google'}
      </Button>
    </View>
  );
}

// ... keep your existing styles
const styles = StyleSheet.create({
  socialContainer: {
    gap: 16,
    width: '100%',
    // paddingHorizontal: 16,
  },
  socialButton: {
    borderRadius: 8,
    elevation: 2,
  },
  googleButton: {
    backgroundColor: '#4285F4',
  },
  socialLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  socialContent: {
    height: 50,
    justifyContent: 'center',
  },
});