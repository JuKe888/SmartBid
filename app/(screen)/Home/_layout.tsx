import { ProductProvider } from '@/app/context/ProductContext';
import { useTheme } from '@/app/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack'; // Updated import
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function ProfileLayout() {
  const router = useRouter();
  const {theme} = useTheme()

  const defaultScreenOptions: NativeStackNavigationOptions = {
    headerStyle: {
      backgroundColor: theme.colors.headerBgColor,
    },
    headerTintColor: '#111827',
    headerTitleAlign: 'center',
    // headerTitle: 'Home',
    headerBackTitle: 'Home',
    headerLeft: () => (
      <TouchableOpacity onPress={() => router.back()}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons
            name="chevron-back"
            size={24}
            color="#fff"
            style={{ marginLeft: 6 }}
          />
          <Text
            style={{
              color: '#fff',
              fontSize: 14,
              fontWeight: 'bold',
              marginLeft: 2,
            }}
          >
            Home
          </Text>
        </View>
      </TouchableOpacity>
    ),
  };

  return (
    <ProductProvider>
      <Stack screenOptions={defaultScreenOptions}>
        <Stack.Screen name="buy" options={{ title: 'Buy Products', headerTitleStyle: { fontSize: 20 }}}/>
        <Stack.Screen name="sell" options={{ title: 'Sell Products', headerTitleStyle: { fontSize: 20 },}}/>
        {/* <Stack.Screen name="listProduct" options={{title: 'List Product',headerTitleStyle: { fontSize: 20 },headerBackVisible: false,}}/> */}
        <Stack.Screen name="upload" options={{ title: 'Upload Media', headerTitleStyle: { fontSize: 20 } }} />
        <Stack.Screen name="friends" options={{ title: 'Invite Friends', headerTitleStyle: { fontSize: 20 } }} />
        <Stack.Screen name="assistant" options={{ title: 'DomiChat', headerTitleStyle: { fontSize: 20 } }} />
        <Stack.Screen name="notificationScreen" options={{ title: 'Notification History', headerTitleStyle: { fontSize: 20 } }} />
        <Stack.Screen name="reward" options={{ title: 'My Rewards', headerTitleStyle: { fontSize: 20 } }} />
      </Stack>
    </ProductProvider>
  );
}