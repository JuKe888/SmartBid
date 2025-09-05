import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import React from 'react';
import { useRouter } from 'expo-router';
import { useTheme } from '@/app/context/ThemeContext';

export default function ProfileLayout() {
    const router = useRouter()
    const {theme} = useTheme()
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.headerBgColor, // light gray background
        },
        headerTitleAlign: 'center',
        headerBackVisible: true,
        headerBackTitle: 'Profile', // default back label
        headerLeft: () => (
          <>
          <TouchableOpacity onPress={()=> router.replace('/(app)/profile')}>
            <View style={{flexDirection: "row", alignItems: "center"}}>
                <Ionicons name="chevron-back" size={24} color="#fff" style={{ marginLeft: 6 }} />
                <Text style={{ color: "#fff", fontSize: 14, fontWeight: "bold", marginLeft: 2 }}>Profile</Text>
            </View>
          </TouchableOpacity>
          </>
        ),
      }}
    >
      <Stack.Screen name="editProfile" options={{ title: 'Edit Profile', }} />
      <Stack.Screen name="changePassword" options={{ title: 'Change Password', headerTitleStyle:{fontSize: 20},  }} />
      <Stack.Screen name="notification" options={{ title: 'Notification Settings', headerTitleStyle:{fontSize: 20}  }} />
      <Stack.Screen name="payment" options={{ title: 'Payment Methods', headerTitleStyle:{fontSize: 20} }} />
      <Stack.Screen name="deleteAccount" options={{ title: 'Delete Account', headerTitleStyle:{fontSize: 20} }} />
    </Stack>
  );
}