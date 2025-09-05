import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ImageBackground } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSignIn, useAuth} from '@clerk/clerk-expo';
import BackButton from '../components/backButton';
import AppButton from '../components/button';
import TextInputField from '../components/textInputField';
import OtpInput from '../components/OTPInput';
import { BlurView } from 'expo-blur';


export default function ResetPassword() {
  const params = useLocalSearchParams();
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useSignIn();
  const { signOut } = useAuth();
  const router = useRouter();
  const [resendTimer, setResendTimer] = useState(60);

  // Get email safely from params
  const email = Array.isArray(params.email) ? params.email[0] : params.email;

  useEffect(() => {
    if (resendTimer === 0) return;
    const interval = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

const handlePasswordReset = async () => {
  if (!code || !newPassword) {
    Alert.alert('Error', 'Please fill in all fields');
    return;
  }

  setIsLoading(true);
  
  try {
    // Attempt to reset the password
    const result = await signIn?.attemptFirstFactor({
      strategy: 'reset_password_email_code',
      code,
      password: newPassword,
    });

    if (result?.status === 'complete') {
      // Successfully changed password - now sign out
      try {
        await signOut();
        
        // Show success message and redirect to sign-in
        Alert.alert(
          'Password Changed', 
          'Your password has been updated successfully. Please sign in with your new password.',
          [{
            text: 'OK',
            onPress: () => router.replace({
              pathname: '/(auth)/sign-up',
              params: { 
                message: 'Please sign in with your new password',
                messageType: 'success' 
              }
            })
          }]
        );
        
      } catch (signOutError) {
        // Handle sign-out error case
        Alert.alert(
          'Password Changed', 
          'Your password was updated but we encountered an issue signing you out. Please manually sign out and sign in again.',
          [{
            text: 'OK',
            onPress: () => router.replace('/(auth)/sign-up')
          }]
        );
      }
    } else {
      console.log('Reset result:', result);
    }
  } catch (err: any) {
    Alert.alert(
      'Error', 
      err.errors?.[0]?.message || 'Something went wrong during password reset'
    );
  } finally {
    setIsLoading(false);
  }
};

  const resendCode = async () => {
    try {
      if (!signIn) throw new Error('Sign-in instance not ready');
      await signIn?.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });

      setResendTimer(60);
      Alert.alert('Verification code sent', 'Please check your email.');
    } catch (err: any) {
      Alert.alert('Error', err.errors?.[0]?.message || 'Failed to resend code.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <BackButton/>

          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subTitle}>Enter the code sent to your email and set a new password</Text>

          <OtpInput code={code} setCode={setCode}/>
          <Text style={styles.subTitle}>Enter code above </Text>
          <TextInputField label='New Password' value={newPassword} onChangeText={setNewPassword} isPassword/>

          <AppButton label="Reset Password" onPress={handlePasswordReset} loading={isLoading} />

          {resendTimer > 0 ? (
            <Text style={styles.timerText}>You can resend the code in {resendTimer}s</Text>
            ) : (
            <TouchableOpacity onPress={resendCode}>
              <Text style={styles.resendText}>Resend Code</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    padding: 20,
    backgroundColor: '#e8f1fa',
  },
  title: {
    color: '#000',
    fontSize: 42,
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subTitle: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 16,
    marginBottom: 30,
  },
  timerText: {
    textAlign: 'center',
    color: '#e8f1fa',
    marginTop: 16,
  },
  resendText: {
    textAlign: 'center',
    color: '#ff8500',
    fontWeight: 'bold',
    marginTop: 16,
  },
});
