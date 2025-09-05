import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import { AntDesign, Feather } from "@expo/vector-icons";
import { Toast } from "@/app/components/toast"; // ✅ your Toast component

type Feature = {
  id: string;
  name: string;
  cost: number;
  duration: number; // in ms
};

const FEATURES: Feature[] = [
  { id: "1", name: "Automatic Bid Recommendation", cost: 100, duration: 7 * 24 * 60 * 60 * 1000 },
  { id: "2", name: "Free Media Download", cost: 100, duration: 7 * 24 * 60 * 60 * 1000 },
  { id: "3", name: "Special Badge", cost: 50, duration: 7 * 24 * 60 * 60 * 1000 },
  { id: "4", name: "SmartBid Special Package", cost: 200, duration: 14 * 24 * 60 * 60 * 1000 },
];

const RewardScreen = () => {
  const [points, setPoints] = useState(0);
  const [activeFeatures, setActiveFeatures] = useState<{ [key: string]: number }>({});
  const [toast, setToast] = useState({ message: "", type: "info", visible: false });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setActiveFeatures((prev) => {
        const updated: { [key: string]: number } = {};
        for (let key in prev) {
          if (prev[key] > now) updated[key] = prev[key];
        }
        return updated;
      });
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (message: string, type: "success" | "error" | "info" | "alert" = "info") => {
    setToast({ message, type, visible: true });
  };

  const handleUnlock = (feature: Feature) => {
    const now = Date.now();
    const expiry = activeFeatures[feature.id];
    const isActive = !!(expiry && expiry > now);
    const isExpired = expiry && expiry <= now;

    let cost = feature.cost;
    if (isExpired) cost = feature.cost / 2;

    if (points < cost) {
      showToast("Not enough points!", "error");
      return;
    }

    setPoints((prev) => prev - cost);
    setActiveFeatures((prev) => ({
      ...prev,
      [feature.id]: now + feature.duration,
    }));

    showToast(
      isExpired
        ? `🔄 ${feature.name} renewed for ${cost} pts`
        : `🎉 ${feature.name} unlocked!`,
      "success"
    );
  };

  const renderFeature = ({ item }: { item: Feature }) => {
    const now = Date.now();
    const expiry = activeFeatures[item.id];
    const isActive = !!(expiry && expiry > now);
    const isExpired = expiry && expiry <= now;

    return (
      <View style={[styles.featureCard, isActive ? styles.unlocked : styles.locked]}>
        <View style={styles.iconContainer}>
          {isActive ? (
            <AntDesign name="checkcircle" size={24} color="#007AFF" />
          ) : (
            <Feather name="lock" size={24} color="#999" />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.featureName, isActive && { color: "#007AFF" }]}>
            {item.name}
          </Text>
          {isActive && expiry && (
            <Text style={styles.featureHint}>
              Expires in {Math.ceil((expiry - now) / (1000 * 60 * 60 * 24))} days
            </Text>
          )}
          {!isActive && !isExpired && (
            <Text style={styles.featureHint}>
              Unlock for {item.cost} points
            </Text>
          )}
          {isExpired && (
            <Text style={styles.featureHint}>
              Expired – renew for {item.cost / 2} points
            </Text>
          )}
        </View>
        {!isActive && (
          <TouchableOpacity onPress={() => handleUnlock(item)}>
            <Text style={{ color: "#ff7d00", fontWeight: "600" }}>Unlock</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Text style={styles.subheading}>Earn points, unlock features, and shop smarter!</Text>

      {/* Points Display */}
      <View style={styles.pointsBox}>
        <Text style={styles.pointsText}>{points}</Text>
        <Text style={styles.pointsLabel}>Total Points</Text>
      </View>

      {/* Features List */}
      <FlatList
        data={FEATURES}
        keyExtractor={(item) => item.id}
        renderItem={renderFeature}
        contentContainerStyle={{ paddingVertical: 16 }}
      />

      {/* Test Button */}
      <TouchableOpacity style={styles.testButton} onPress={() => setPoints(points + 10)}>
        <Text style={styles.testButtonText}>+10 Points (Test)</Text>
      </TouchableOpacity>

      {/* Toast */}
      <Toast
        message={toast.message}
        type={toast.type as any}
        visible={toast.visible}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9f9", padding: 20 },
  title: { fontSize: 28, fontWeight: "700", textAlign: "center", marginBottom: 4 },
  subheading: { fontSize: 16, textAlign: "center", color: "#555", marginBottom: 20 },
  pointsBox: {
    alignSelf: "center",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    width: 140,
    height: 140,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 24,
  },
  pointsText: { fontSize: 36, fontWeight: "bold", color: "#ff7d00" },
  pointsLabel: { fontSize: 16, color: "#666", marginTop: 4 },
  featureCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  unlocked: { borderLeftWidth: 6, borderLeftColor: "#007AFF" },
  locked: { borderLeftWidth: 6, borderLeftColor: "#ccc" },
  iconContainer: { marginRight: 12 },
  featureName: { fontSize: 16, fontWeight: "600", color: "#333" },
  featureHint: { fontSize: 14, color: "#777", marginTop: 4 },
  testButton: {
    backgroundColor: "#ff7d00",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  testButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});

export default RewardScreen;
