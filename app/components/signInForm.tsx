import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useSignIn } from '@clerk/clerk-expo';
import TextInputField from './textInputField';
import AppButton from './button';
import TextWithIconButton from './textWithIconButton';
import { Divider } from 'react-native-paper';
import SocialLoginButtons from './socialLoginButtons';
import { router } from 'expo-router';

interface LoginFormProps {
    onSuccess: () => void;
  }
  
  export default function LoginForm({ onSuccess }: LoginFormProps) {
  
    const { signIn, setActive } = useSignIn();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isloading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!signIn || !setActive) {
      Alert.alert('Error', 'Unable to sign in, please try again.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (!result || !result.createdSessionId) {
        throw new Error('Login failed');
      }

      await setActive({ session: result.createdSessionId });
      // Navigate to home screen here
      router.replace('/(app)/home')
    } catch (err: any) {
      Alert.alert('Login error', err.errors?.[0]?.message || err.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>
      <Text style={styles.subTitle}>Welcome Back!</Text>

      <TextInputField label="Email" value={email} onChangeText={setEmail} isEmail />
      <TextInputField label="Password" value={password} onChangeText={setPassword} isPassword />

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      <TextWithIconButton
        text="Forgot Password?"
        onPress={() => router.push('/(auth)/forgot-password')}
      />

      <AppButton label="Login" onPress={handleLogin} loading={isloading} />

      <View style={styles.divider}>
        <Divider style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <Divider style={styles.dividerLine} />
      </View>

      <SocialLoginButtons
        // onGooglePress={() => console.log('Google Login')}
        // onApplePress={() => console.log('Apple Login')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  title: {
    color: '#fff',
    fontSize: 42,
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subTitle: {
    textAlign: 'center',
    color: '#D1E8FF',
    fontSize: 16,
    marginBottom: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 32,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    backgroundColor: '#3A5A73',
    height: 1,
  },
  dividerText: {
    color: '#fff',
    fontSize: 14,
  },
  errorText: {
    color: '#FF6B6B',
    marginBottom: 10,
    textAlign: 'center',
  },
});
