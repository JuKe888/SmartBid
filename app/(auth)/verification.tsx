import React, { useEffect, useState } from 'react';
import { View, Text, Alert, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, ImageBackground } from 'react-native';
import { useSignUp, useSignIn } from '@clerk/clerk-expo';
import AppButton from '../components/button';
import { router, useLocalSearchParams } from 'expo-router';
import OtpInput from '../components/OTPInput';


export default function EmailVerificationScreen() {
  const params = useLocalSearchParams();
  const { signUp, setActive } = useSignUp();
  const { signIn } = useSignIn();

  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [notificationSettings, setNotificationSettings] = useState<any[]>([]);

  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  useEffect(() => {
    if (resendTimer === 0) return;
    const interval = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const createDefaultNotificationSettings = async (userId: string) => {
    try {
      const response = await fetch('https://lg8cbluxvj.execute-api.us-west-2.amazonaws.com/notdev/defaultNotificationSettings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.warn('Failed to create default settings:', data.error || 'Unknown error');
        return false;
      }

      console.log('Notification settings created:', data);
      return true;
    } catch (error) {
      console.error('API call failed:', error);
      return false;
    }
  };

  const handleVerifyEmail = async () => {
    if (!signUp) {
      Alert.alert('Error', 'Sign-up process not initialized.');
      return;
    }

    if (!code) {
      Alert.alert('Error', 'Please enter the verification code.');
      return;
    }

    try {
      setIsLoading(true);

      const result = await signUp.attemptEmailAddressVerification({ code });

      if (result.status === 'complete') {
  await setActive({ session: result.createdSessionId });
  
  if (result.createdUserId) {
    const created = await createDefaultNotificationSettings(result.createdUserId);
    if (created) {
      // Add 2-second delay to ensure settings are queryable
      await new Promise(resolve => setTimeout(resolve, 2000));
      // await fetchNotificationSettings(result.createdUserId);
    }
  }
  
  router.replace('/(auth)/userProfile');
} else {
        Alert.alert('Verification Incomplete', 'Please try verifying again.');
      }
    } catch (error: any) {
      Alert.alert('Verification Failed', error.errors?.[0]?.message || error.message || 'An error occurred during verification.');
    } finally {
      setIsLoading(false);
    }
  };

  const resendCode = async () => {
    try {
      if (!signIn) throw new Error('Sign-in instance not ready');

      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });

      setResendTimer(60);
      Alert.alert('Code Sent', 'A new verification code has been sent to your email.');
    } catch (err: any) {
      Alert.alert('Error', err.errors?.[0]?.message || 'Failed to resend code. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.container}>
            <Text style={styles.title}>Verify Your Email</Text>
            <Text style={styles.subtitle}>
              We've sent a 6-digit code to {email}. Please enter it below.
            </Text>

            <OtpInput code={code} setCode={setCode} />

            <AppButton 
              label={isLoading ? 'Verifying...' : 'Verify Email'} 
              onPress={handleVerifyEmail} 
              disabled={isLoading || code.length < 6}
            />

            <View style={styles.resendContainer}>
              {resendTimer > 0 ? (
                <Text style={styles.timerText}>
                  Resend code in {resendTimer}s
                </Text>
              ) : (
                <TouchableOpacity onPress={resendCode}>
                  <Text style={styles.resendLink}>Resend Verification Code</Text>
                </TouchableOpacity>
              )}
            </View>

              {notificationSettings.length > 0 && (
                <View style={styles.settingsContainer}>
                  <Text style={styles.settingsTitle}>Your Notification Settings:</Text>
                  {notificationSettings.map((setting) => (
                    <View key={setting.settingId} style={styles.settingItem}>
                      <Text style={styles.settingName}>{setting.settingName}</Text>
                      <Text style={styles.settingStatus}>
                        {setting.enabled ? 'Enabled' : 'Disabled'}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    padding: 20,
    backgroundColor: "#e8f1fa"
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  resendContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  timerText: {
    color: '#6c757d',
    fontSize: 14,
  },
  resendLink: {
    color: '#ff7d00',
    fontWeight: '600',
    fontSize: 16,
  },
  settingsContainer: {
  marginTop: 20,
  backgroundColor: '#0A2D46',
  borderRadius: 10,
  padding: 15,
},
settingsTitle: {
  color: '#ff7d00',
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 10,
},
settingItem: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  paddingVertical: 8,
  borderBottomWidth: 1,
  borderBottomColor: '#1A3A53',
},
settingName: {
  color: '#D1E8FF',
  fontSize: 16,
},
settingStatus: {
  color: '#D1E8FF',
  fontWeight: 'bold',
},
});