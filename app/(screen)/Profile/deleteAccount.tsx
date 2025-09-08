// app/delete-account.tsx
import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { useAuth, useUser } from "@clerk/clerk-expo";
import * as SecureStore from "expo-secure-store";
import { useRouter, useLocalSearchParams } from "expo-router";
import TextInputField from "@/app/components/textInputField";
import { Feather } from "@expo/vector-icons";
import { Toast } from "@/app/components/toast";

export default function DeleteAccountScreen() {
  const { user, isLoaded } = useUser();
  const { signOut, getToken, } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const [confirmationText, setConfirmationText] = useState("");
  const [loading, setLoading] = useState(false);
  const [isPostReauth, setIsPostReauth] = useState(false);
  const [reauthenticated, setReauthenticated] = useState(false);
  // ✅ Toast state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "alert" | "info">("info");
    
  // ✅ Toast helper
  const showToast = useCallback((msg: string, type: "success" | "error" | "alert" | "info" = "info") => {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
  }, []);

useEffect(() => {
  const checkReauth = async () => {
    const flag = await SecureStore.getItemAsync("reauthenticatedForDelete");
    if (flag === "true") {
      setReauthenticated(true);
      await SecureStore.deleteItemAsync("reauthenticatedForDelete");
    }
  };
  checkReauth();
}, []);


  // 🔹 Check if we came here after re-authentication
  useEffect(() => {
    (async () => {
      const postReauth = await SecureStore.getItemAsync("postReauthRoute");
      if (postReauth === "/(screen)/profile/deleteAccount") {
        setIsPostReauth(true);
        await SecureStore.deleteItemAsync("postReauthRoute");
      }
    })();
  }, []);

  const handleDeleteAccount = async () => {
    if (!user) {
      showToast("User not loaded. Please try again.", "error");
      return;
    }

    if (confirmationText.trim().toUpperCase() !== "DELETE") {
      showToast("Please type DELETE to confirm.", "error");
      return;
    }

    // 🔹 If not yet re-authenticated → redirect to Clerk sign-in
    if (!reauthenticated) {
      await SecureStore.setItemAsync("postAuthRedirect", "/(screen)/Profile/deleteAccount");
      await SecureStore.setItemAsync("reauthenticatedForDelete", "true");
      await signOut()
      showToast("Sign in again to confirm account deletion", "info")
      router.replace("/(auth)/sign-up"); // Clerk sign-in screen
      return;
    }

    // 🔹 Already re-authenticated → now do AWS + Clerk deletion
    try {
      setLoading(true);
      const token = await getToken();

      // 1. Delete AWS data
      const res = await fetch("https://0jm8nxjxjc.execute-api.us-west-2.amazonaws.com/del/deleteAccount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const responseData = await res.json();

      if (!res.ok) {
        throw new Error("Failed to clean up AWS data");
      }

      // 2. Sign out
      await signOut();
      showToast("Your account has been permanently deleted", "success")
      router.replace("/(auth)/sign-up");

    } catch (err: any) {
      console.error("Delete error:", err);
      showToast( err.message || "Failed to delete account. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={{ flexDirection: "row", gap: 4 }}>
        <Feather name="alert-triangle" size={24} color="red" />
        <Text style={styles.title}>
          Deleting your account is permanent. All your data will be erased, including:
        </Text>
      </View>

      <Text style={styles.warning}>
        • Your listings{"\n"}• Uploaded media{"\n"}• Bids and messages{"\n"}• Account details
      </Text>

      <Text style={styles.label}>Type "DELETE" to confirm:</Text>
      <TextInputField label="DELETE" value={confirmationText} onChangeText={setConfirmationText} />

      <TouchableOpacity
        disabled={loading || confirmationText.toUpperCase() !== "DELETE"}
        onPress={handleDeleteAccount}
        style={[
          styles.deleteButton,
          confirmationText.toUpperCase() === "DELETE" ? styles.activeButton : styles.disabledButton,
        ]}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.deleteText}>
            {reauthenticated ? "Confirm Deletion" : "Re-authenticate to Delete"}
          </Text>
        )}
      </TouchableOpacity>

      {/* 🔹 Toast + Banner */}
            {toastVisible && (
              <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
            )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1, backgroundColor: "#e8f1fa", padding: 20 },
  title: { fontSize: 16, fontWeight: "600", color: "#d32f2f", marginBottom: 8 },
  warning: { fontSize: 16, marginBottom: 20, color: "#555", letterSpacing: 0.5 },
  label: { fontSize: 14, marginBottom: 5, color: "#333" },
  deleteButton: { padding: 15, borderRadius: 8, alignItems: "center" },
  activeButton: { backgroundColor: "#d32f2f" },
  disabledButton: { backgroundColor: "#ccc" },
  deleteText: { color: "#fff", fontWeight: "bold" },
});
