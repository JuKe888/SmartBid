import { router } from 'expo-router';
import React from 'react';
import { ImageBackground, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import BackButton from '../components/backButton';
import { BlurView } from 'expo-blur';
import LoginForm from '../components/signInForm';

export default function LoginScreen() {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
        <ImageBackground source={require('@/assets/images/authBG.jpg')} resizeMode='cover' style={styles.container}>
          <BlurView intensity={70} tint="dark" style={styles.blur}>
            <BackButton/>

            {/* Signup Form */}
            <LoginForm onSuccess={() => router.replace('/(app)/home')} />
          </BlurView>
        </ImageBackground>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignContent: 'center',
    justifyContent: 'flex-start',
    backgroundColor: '#001524',
  },
  blur: {
    flex: 1,
    padding: 20,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
});
