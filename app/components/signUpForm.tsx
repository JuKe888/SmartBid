import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import TextInputField from './textInputField';
import AppButton from './button';
import TextWithIconButton from './textWithIconButton';
import { Divider } from 'react-native-paper';
import SocialLoginButtons from './socialLoginButtons';
import { router } from 'expo-router';
import signIn from '../(auth)/sign-in';

interface SignupFormProps {
    onSuccess: () => void;
  }
  
  export default function SignupForm({ onSuccess }: SignupFormProps) {
  const { signUp, isLoaded } = useSignUp();
  const { signIn, setActive } = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState(''); 


// Signup logic
  const handleSignUp = async () => {
    if (!isLoaded) return;
    setRegisterLoading(true);
    setError('');

    try {
      // Step 1: Create sign up
      await signUp.create({
        emailAddress: email,
        password,
      });

      // Step 2: Send verification code to email
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      

      // Step 3: Navigate to verification screen and pass email
      router.push({ pathname: '/(auth)/verification', params: { email } });
    } catch (err: any) {
      setError(err.errors?.[0]?.message || err.message || 'Signup failed');
    } finally {
      setRegisterLoading(false);
    }
  };


  //Login logic 
    const handleLogin = async () => {
      if (!signIn || !setActive) {
        Alert.alert('Error', 'Unable to sign in, please try again.');
        return;
      }
  
      setLoginLoading(true);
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
        setLoginLoading(false);
      }
    };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SmartBid</Text>
      <Text style={styles.subTitle}>Shop. Sell. Negotiate prices</Text>

      <TextInputField label="Email" value={email} onChangeText={setEmail} isEmail />
      <TextInputField label="Password" value={password} onChangeText={setPassword} isPassword />

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      <TextWithIconButton
        text="Forgot Password?"
        onPress={() => router.push('/(auth)/forgot-password')}
      />

      <AppButton label="Login" onPress={handleLogin} loading={loginLoading} mode='contained'/>
      <AppButton label="Register" onPress={handleSignUp} loading={registerLoading} mode='outlined'/>

      <View style={styles.divider}>
        <Divider style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <Divider style={styles.dividerLine} />
      </View>

      <SocialLoginButtons
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  title: {
    color: '#000',
    fontSize: 32,
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subTitle: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 16,
    marginBottom: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    backgroundColor: '#3A5A73',
    height: 1,
  },
  dividerText: {
    color: '#000',
    fontSize: 14,
  },
  errorText: {
    color: '#FF6B6B',
    marginBottom: 10,
    textAlign: 'center',
  },
});
