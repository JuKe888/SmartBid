import { Slot, useRouter, useSegments } from "expo-router";
import { Provider as PaperProvider } from "react-native-paper";
import { ClerkProvider, useAuth, useUser } from "@clerk/clerk-expo";
import { UserProvider } from "./context/userContext";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState, useRef } from "react";
import { StatusBar } from "react-native";
import React from "react";
import { OneSignal, LogLevel } from "react-native-onesignal";
import NetInfo from "@react-native-community/netinfo";

import Toast from "react-native-toast-message";
import { PaystackProvider } from "react-native-paystack-webview/production/lib/PaystackProvider";
import { CartProvider } from "./context/CartContext";
import { ProductProvider } from "./context/ProductContext";

const tokenCache = {
  async getToken(key: string) {
    return SecureStore.getItemAsync(key);
  },
  async saveToken(key: string, value: string) {
    return SecureStore.setItemAsync(key, value);
  },
};

const InitialLayout = () => {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const segments = useSegments();
  const router = useRouter();
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);
  const [checkedOffline, setCheckedOffline] = useState(false);

  // Initialize OneSignal
  useEffect(() => {
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    OneSignal.initialize("d4647d52-3c48-4df5-9992-8a477302a4db");
  }, []);

  // Check onboarding flag
  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const onboarded = await SecureStore.getItemAsync("hasOnboarded");
        setIsOnboarded(onboarded === "true");
      } catch (error) {
        console.error("Failed to retrieve onboarding status", error);
        setIsOnboarded(false);
      }
    };

    checkOnboardingStatus();
  }, []);

  // ✅ Handle offline persistence (token + onboarding)
  useEffect(() => {
    const checkOfflineState = async () => {
      const netInfo = await NetInfo.fetch();
      const isConnected = netInfo.isConnected;

      if (!isConnected) {
        const token = await SecureStore.getItemAsync("__clerk_client_jwt");

        if (token) {
          // Offline but token exists → trust cache
          router.replace("/(app)/home");
        } else {
          // Offline and no token → first time user
          router.replace("/(auth)/sign-up");
        }
        setCheckedOffline(true);
      } else {
        setCheckedOffline(true);
      }
    };

    checkOfflineState();
  }, []);

  // 🔑 Restore post-auth redirect (delete intent)
useEffect(() => {
  if (!isLoaded || !isSignedIn) return;

  const handleRedirect = async () => {
    const redirectPath = await SecureStore.getItemAsync("postAuthRedirect");
    if (redirectPath === "/(screen)/Profile/deleteAccount") {
      await SecureStore.deleteItemAsync("postAuthRedirect");
      router.replace(redirectPath); // 👈 send them to delete-account
    }
  };

  handleRedirect();
}, [isSignedIn, isLoaded]);

  // 🔑 Normal auth/onboarding navigation
  useEffect(() => {
    if (!isLoaded || isOnboarded === null || !checkedOffline) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inOnboardingGroup = segments[0] === "onboarding";
    const inAppGroup = segments[0] === "(app)";
    const isProfileComplete = !!user?.username;

    if (!isSignedIn) {
      if (!isOnboarded && !inOnboardingGroup) {
        router.replace("/onboarding");
      } else if (isOnboarded && !inAuthGroup) {
        router.replace("/(auth)/sign-up");
      } else if (!isProfileComplete && !inAuthGroup && isOnboarded) {
        router.replace("/(auth)/sign-in");
      } else {
        router.replace("/(auth)/sign-in");
      }
    }

    if (isSignedIn) {
       if (!isProfileComplete && (inAuthGroup || inOnboardingGroup)) {
        router.replace("/(auth)/userProfile");
      } else {
        router.replace("/(app)/home");
      }
    }
  }, [isLoaded, isSignedIn, isOnboarded, checkedOffline]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#001524" }}>
      <StatusBar backgroundColor="#001524" barStyle="light-content" />
      <Slot />
      <Toast />
    </SafeAreaView>
  );
};

export default function RootLayout() {
  const CLERK_PUBLISHABLE_KEY =
    Constants.expoConfig?.extra?.CLERK_PUBLISHABLE_KEY;

  if (!CLERK_PUBLISHABLE_KEY) {
    console.error("Clerk publishable key is missing!");
    console.error = (...args) => {
  if (typeof args[0] === "string" && args[0].includes("Invalid prop `style` supplied to `React.Fragment`")) {
    console.log("🚨 Invalid style trace:");
    console.trace();
  }
  // Still show the error
  return console.log(...args);
};

    return null;
  }

  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <PaystackProvider
        debug
        publicKey="pk_live_80be79eeed0e49d5eafdbdf94761417c96aa08b3"
        currency="GHS"
        defaultChannels={["card", "mobile_money", "bank"]}
      >
        <UserProvider>
          <SafeAreaProvider>
            <PaperProvider>
              <ProductProvider>
              <CartProvider>
                <InitialLayout />
              </CartProvider>
              </ProductProvider>
            </PaperProvider>
          </SafeAreaProvider>
        </UserProvider>
      </PaystackProvider>
    </ClerkProvider>
  );
}
