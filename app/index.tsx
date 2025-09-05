// 
import { useEffect } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, ActivityIndicator } from 'react-native';
import React from 'react';
import 'react-native-get-random-values';

export default function Index() {
  // useEffect(() => {
  //   const checkOnboarding = async () => {
  //     const hasOnboarded = await AsyncStorage.getItem('hasOnboarded');
  //     if (hasOnboarded === 'true') {
  //       router.replace('/onboarding');
  //     } else {
  //       router.replace('/onboarding');
  //     }
  //   };

  //   checkOnboarding();
  // }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}
