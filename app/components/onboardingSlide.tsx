import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
// import { useAuth } from "@clerk/clerk-expo"; // No longer needed directly here
import * as SecureStore from 'expo-secure-store'; // Import SecureStore
import React from 'react';

type Props = {
  title: string;
  subtitle: string;
  image: any;
  nextScreen?: "/onboarding/screen2" | "/onboarding/screen3" | "/(auth)/sign-up";
  isFinal?: boolean;
  isPrev?: boolean;
};

export default function OnboardingScreen({ title, subtitle, nextScreen, isFinal, image, isPrev }: Props) {
  const router = useRouter();
  // const { isSignedIn } = useAuth(); // Remove this as it's handled in InitialLayout

  const handleNext = () => {
    if (nextScreen) {
      router.push(nextScreen);
    } else {
      // Fallback, though nextScreen should always be defined unless it's the final screen
      console.warn("Next screen not defined for non-final onboarding screen.");
    }
  };

  const handlePrev = () => {
    router.back();
  };

  const handleSkip = () =>{
    router.replace('/onboarding/screen3')
  }

  const handleGetStarted = async () => {
    try {
      // To simulate new user:
      // await SecureStore.deleteItemAsync('hasCompletedOnboarding');
      // Set the flag in SecureStore indicating onboarding is complete
      await SecureStore.setItemAsync('hasOnboarded', 'true');
      // Then navigate to the sign-up screen or your main app screen
      router.replace('/(auth)/sign-up');
    } catch (error) {
      console.error("Failed to save onboarding status:", error);
      // Even if saving fails, still try to navigate to the next step
      router.replace('/(auth)/sign-up');
    }
  };

  // The useEffect below is removed from here.
  // Its logic is now centralized in InitialLayout.tsx to prevent conflicts
  // with the onboarding flow.
  // useEffect(() => {
  //   if (!isSignedIn) {
  //     router.replace("/(app)/home"); // or your main screen
  //   }
  // }, [isSignedIn]);

  return (
    <View style={styles.container}>
      {!isFinal && (
        <View style={styles.buttonRow}>
          <TouchableOpacity onPress={handleNext}>
            <Text style={styles.buttonText}>Next</Text>
          </TouchableOpacity>

          {/* This skip button currently goes to screen3, consider making it configurable or always to final. */}
          <TouchableOpacity onPress={() => handleSkip()}>
            <Text style={styles.buttonText}>Skip</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Image source={image} style={styles.image} />

        {isFinal && (
          <TouchableOpacity onPress={handleGetStarted} style={styles.getStartedButton}>
            <Text style={styles.getStartedText}>Get Started</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Back Button */}
      { !isFinal && isPrev && (
        <TouchableOpacity onPress={handlePrev} style={styles.backButton}>
          <Text style={styles.buttonText}>Back</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#e8f1fa",
    padding: 20,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
    color: "#000",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: "#6b7280",
  },
  image: {
    width: 300,
    height: 300,
    resizeMode: 'contain',
    marginVertical: 30,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  buttonText: {
    color: "#ff8500",
    fontSize: 20,
    fontWeight: "bold",
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  getStartedButton: {
    marginTop: 20,
    backgroundColor: "#ff8500",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  getStartedText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});