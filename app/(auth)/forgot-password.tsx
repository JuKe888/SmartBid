import React, { useState } from 'react';
import { View, Text, Alert, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { useSignIn } from '@clerk/clerk-expo';
import TextInputField from '../components/textInputField';
import AppButton from '../components/button';
import BackButton from '../components/backButton';
import { BlurView } from 'expo-blur';


export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSignIn();
  const router = useRouter();

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setIsLoading(true);
    
    try {
      // Initiate the password reset flow
      await signIn?.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });

      // Navigate to the password reset page with the email as a parameter
      router.push(`/(auth)/resetPassword?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      Alert.alert('Error', err.errors?.[0]?.message || 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
  >
    <View style={styles.container}>
      <BackButton/>

      <Text style={styles.title}>Forgot Password</Text>
      <Text style={styles.subTitle}>Enter your email address and we'll send you a code</Text>

      <TextInputField label='Email address' value={email} onChangeText={setEmail} isEmail/>

      <AppButton label="Send Code" onPress={handleResetPassword} loading={isLoading} />
    </View>
  </KeyboardAvoidingView>
);
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
     padding: 20,
    alignContent: 'center',
    justifyContent: 'flex-start',
    backgroundColor: '#e8f1fa',
  },
  title: {
    color: '#ooo',
    fontSize: 32,
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 16,
  },
  subTitle: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 16,
    marginBottom: 30,
  },
});
