// screens/WinnerScreen.tsx

import { View, Text, Image, TouchableOpacity, StyleSheet, ImageBackground } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import ConfettiCannon from 'react-native-confetti-cannon'; 
import { useTheme } from '../context/ThemeContext';
import { useCart } from "../context/CartContext"; 

export default function WinnerScreen() {
  const { isWinner, winningAmount, title, image, email } = useLocalSearchParams();
  const isBase64 = typeof image === "string" && image.startsWith("data:image");
  const imageSource = isBase64 ? { uri: image } : { uri: decodeURIComponent(image as string) };
  const {theme} = useTheme()
  const { addToCart } = useCart();

  const handleProceedToCart = () => {
    // Add the winning item directly to the cart
    addToCart({
      id: `bid_${Date.now()}`,
      name: title as string,
      price: parseFloat(winningAmount as string),
      image: image as string,
      // quantity: 1,
    });

    // Navigate to cart
    router.replace("/(app)/cart");
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.secondary}]} >
      {/* Confetti component - only renders when isWinner is true */}
      {isWinner === "true" && (
        <ConfettiCannon
           count={80}
          origin={{ x: 0, y: -10 }}
          explosionSpeed={100}
          fallSpeed={1000}
          colors={['#ff7d00', '#4CAF50', '#fff', '#fbb02d']}
          fadeOut={true}
          autoStart={true}
        />
      )}

      <View style={styles.content}>
        <Image source={require("@/assets/images/trophy.png")} style={styles.trophyImage} />
        
        <Text style={styles.title}>
          {isWinner === "true" ? "Congratulations! You Won!" : "Auction Ended!"}
        </Text>

        <Image source={imageSource} style={styles.itemImage} resizeMode="contain" />
        <Text style={styles.itemTitle}>{title}</Text>

        {winningAmount !== "0" && (
          <>
            <Text style={styles.text}>Winning Bid:</Text>
            <Text style={styles.winningAmount}>GHS{winningAmount}</Text>
          </>
        )}

        <View style={styles.buttonsContainer}>
          {isWinner === "true" && (
            <TouchableOpacity 
              style={[styles.button, styles.paymentButton]} 
              onPress={handleProceedToCart}
            >
              <Text style={styles.buttonText}>Proceed to Checkout</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={[styles.button, styles.homeButton]} 
            onPress={() => router.replace("/(app)/bidding")}
          >
            <Text style={styles.buttonText}>View other Bids</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// ... keep your existing styles ...

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    width: '100%',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
  },
  trophyImage: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#ff7d00',
    marginBottom: 20,
    textAlign: 'center',
  },
  itemImage: {
    width: "100%",
    height: 200,
    borderRadius: 10,
    marginBottom: 10,
  },
  itemTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: "black"
  },
  text: {
    fontSize: 16,
    color: '#5fa8d3',
    marginBottom: 5,
  },
  winningAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ff7d00',
    marginBottom: 30,
  },
  buttonsContainer: {
    width: '100%',
    gap: 12,
  },
  button: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  paymentButton: {
    backgroundColor: '#5fa8d3',
  },
  homeButton: {
    backgroundColor: '#ff7d00',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});