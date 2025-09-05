import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { AntDesign, Feather } from "@expo/vector-icons";

type ToastProps = {
  message: string;
  type?: "success" | "error" | "info" | "alert";
  visible: boolean;
  onHide: () => void;
};

export const Toast: React.FC<ToastProps> = ({ message, type = "info", visible, onHide }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();

      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
          onHide();
        });
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  const getConfig = () => {
    switch (type) {
      case "success":
        return { color: "#167013ff", icon: <AntDesign name="checkcircle" size={20} color="#fff" /> };
      case "error":
        return { color: "#E53935", icon: <AntDesign name="closecircle" size={20} color="#fff" /> };
      case "alert":
        return { color: "#FFC107", icon: <Feather name="alert-triangle" size={20} color="#fff" /> };
      default:
        return { color: "#007AFF", icon: <AntDesign name="infocirlce" size={20} color="#fff" /> };
    }
  };

  const { color, icon } = getConfig();

  return (
    <Animated.View style={[styles.toastContainer, { opacity: fadeAnim }]}>
      {/* Left colored section with icon */}
      <View style={[styles.iconContainer, { backgroundColor: color }]}>
        {icon}
      </View>
      {/* Right white section with message */}
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>{message}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    borderRadius: 12,
    overflow: "hidden",
    minWidth: "85%",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  iconContainer: {
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  messageContainer: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  messageText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
});
