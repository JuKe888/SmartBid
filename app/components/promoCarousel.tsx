// components/PromoCarousel.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ColorValue } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// Define the promo items with proper color types
const PROMO_ITEMS = [
  {
    id: 1,
    title: "Smart Bidding System",
    description: "Seamless bidding and negotiation platform! Handle all your price discussions directly in the app with real-time updates.",
    icon: "trending-up" as const,
    colors: ["#667eea", "#764ba2"] as [ColorValue, ColorValue, ...ColorValue[]]
  },
  {
    id: 2,
    title: "Cloud Storage",
    description: "Free cloud storage for sellers! Store your product images securely and access them from anywhere.",
    icon: "cloud" as const,
    colors: ["#f093fb", "#f5576c"] as [ColorValue, ColorValue, ...ColorValue[]]
  },
  {
    id: 3,
    title: "AI Recommendations",
    description: "Coming soon: AI-powered bid suggestions! Get smart pricing recommendations based on market trends.",
    icon: "sparkles" as const,
    colors: ["#4facfe", "#00f2fe"] as [ColorValue, ColorValue, ...ColorValue[]]
  },
  {
    id: 4,
    title: "Secure Payments",
    description: "Safe payment processing! Multiple options with escrow protection for both buyers and sellers.",
    icon: "shield-checkmark" as const,
    colors: ["#43e97b", "#38f9d7"] as [ColorValue, ColorValue, ...ColorValue[]]
  },
  {
    id: 5,
    title: "Instant Messaging",
    description: "Real-time chat system! Communicate directly with buyers/sellers for quick negotiations.",
    icon: "chatbubbles" as const,
    colors: ["#fa709a", "#fee140"] as [ColorValue, ColorValue, ...ColorValue[]]
  }
];

export const PromoCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const renderItem = ({ item }: { item: typeof PROMO_ITEMS[0] }) => (
    <TouchableOpacity activeOpacity={0.9} style={styles.carouselItem}>
      <LinearGradient
        colors={item.colors}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name={item.icon} size={32} color="#fff" />
          </View>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.description}>{item.description}</Text>
          <View style={styles.ctaContainer}>
            <Text style={styles.ctaText}>Learn More →</Text>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Carousel
        loop
        width={width - 40}
        height={200}
        autoPlay={true}
        data={PROMO_ITEMS}
        scrollAnimationDuration={1000}
        autoPlayInterval={4000}
        onSnapToItem={setCurrentIndex}
        renderItem={renderItem}
      />
      
      {/* Pagination indicators */}
      <View style={styles.pagination}>
        {PROMO_ITEMS.map((_, index) => (
          <View
            key={index}
            style={[
              styles.paginationDot,
              currentIndex === index && styles.paginationDotActive
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 20,
  },
  carouselItem: {
    borderRadius: 20,
    overflow: 'hidden',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  gradientBackground: {
    padding: 20,
    height: '100%',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 8,
    borderRadius: 20,
    marginBottom: 8,
    marginTop:10
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  ctaContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom:20
  },
  ctaText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 12,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: '#007AFF',
    width: 12,
  },
});