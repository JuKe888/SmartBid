import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";

export default function BackButton() {
  const router = useRouter();
  

  return (
    <TouchableOpacity onPress={() => router.back()} style={styles.backIcon}>
      <Ionicons name="chevron-back" size={24} color="#333" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backIcon: {
    marginBottom: 24,
    alignSelf: "flex-start",
    backgroundColor: "#ccc",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
});
