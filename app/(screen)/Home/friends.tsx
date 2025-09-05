import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Share,
  ActivityIndicator,
  Platform,
  StyleSheet,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "@/app/context/ThemeContext";
import { Toast } from "@/app/components/toast"; // import your Toast

const InviteFriends: React.FC = () => {
  const [referralCode] = useState<string>("USER123"); // placeholder for now
  const [isSharing, setIsSharing] = useState(false);
  const [toast, setToast] = useState<{ visible: boolean; message: string; type?: "success" | "error" | "info" | "alert" }>({
    visible: false,
    message: "",
    type: "info",
  });

  const { theme } = useTheme();

  const showToast = (message: string, type: "success" | "error" | "info" | "alert" = "info") => {
    setToast({ visible: true, message, type });
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(referralCode);
    showToast("Referral code copied!", "success");
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      await Share.share({
        title: "Join me on SmartBid!",
        message: `SmartBid is coming soon 🚀. Use my referral code *${referralCode}* when signing up!`,
      });
      showToast("Referral code shared!", "success");
    } catch (error) {
      showToast("Could not open share dialog", "error");
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.secondary }]}>
      <View style={styles.header}>
        <Ionicons name="people-outline" size={40} color="#ff7d00" />
        <Text style={[styles.subtitle, { color: theme.colors.text }]}>
          Share your referral code and earn rewards when friends sign up!
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
        <Text style={styles.rewardText}>Invite friends and gain points!</Text>

        <View style={styles.linkContainer}>
          <TextInput
            value={referralCode}
            editable={false}
            style={styles.linkText}
            selectTextOnFocus
          />
          <TouchableOpacity onPress={handleCopy} style={styles.copyButton}>
            <Ionicons name="copy-outline" size={22} color="#ff7d00" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleShare}
          style={styles.shareButton}
          disabled={isSharing}
        >
          {isSharing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.shareButtonText}>
              <Ionicons name="share-social-outline" size={18} /> Share Code
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Toast Component */}
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={() => setToast({ ...toast, visible: false })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "flex-start",
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  subtitle: {
    textAlign: "center",
    fontSize: 16,
    marginBottom: 4,
  },
  card: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 0.2,
    borderColor: "black",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  rewardText: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    color: "#ff7d00",
    marginBottom: 20,
  },
  linkContainer: {
    borderWidth: 1,
    borderColor: "#dee2e6",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: "#f8f9fa",
  },
  linkText: {
    flex: 1,
    fontSize: 15,
    color: "#212529",
    fontFamily: Platform.OS === "ios" ? "Courier New" : "monospace",
  },
  copyButton: {
    padding: 8,
    marginLeft: 10,
  },
  shareButton: {
    backgroundColor: "#ff7d00",
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  shareButtonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default InviteFriends;
