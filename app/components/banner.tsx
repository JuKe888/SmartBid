// components/Banner.tsx
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type BannerProps = {
  message: string;
  type?: "success" | "error" | "warning" | "info";
  onClose: () => void;
};

export const Banner: React.FC<BannerProps> = ({ message, type = "info", onClose }) => {
  return (
    <View style={[styles.banner, styles[type]]}>
      <Text style={styles.text}>{message}</Text>
      <TouchableOpacity onPress={onClose}>
        <Text style={styles.close}>✕</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    width: "100%",
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 2000,
  },
  success: { backgroundColor: "#4CAF50" },
  error: { backgroundColor: "#F44336" },
  warning: { backgroundColor: "#FFC107" },
  info: { backgroundColor: "#2196F3" },
  text: { color: "#fff", fontWeight: "600", flex: 1 },
  close: { color: "#fff", fontWeight: "bold", marginLeft: 10 },
});
