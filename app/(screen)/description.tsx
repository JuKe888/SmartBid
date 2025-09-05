import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Carousel from 'react-native-reanimated-carousel';
import { AntDesign, Feather, MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useCart } from "../context/CartContext";
import { useUser } from "@clerk/clerk-expo";
import { usePaystack } from "react-native-paystack-webview/";
import { Toast } from "@/app/components/toast";

// Mock seller stats (static for now)
const sellerInfo = {
  rating: 4.8,
  itemsSold: 42,
};

const ProductDescriptionScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { addToCart } = useCart();
  const { user } = useUser();
  const { popup } = usePaystack();

  // ✅ Toast state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "info">("info");

  // ✅ Toast helper
  const showToast = useCallback((msg: string, type: "success" | "error" | "info" = "info") => {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
  }, []);

  // ✅ Parse images safely
  let parsedImages: string[] = [];
  try {
    parsedImages = params.images ? JSON.parse(params.images as string) : [];
  } catch (e) {
    console.warn("Failed to parse product images:", e);
    parsedImages = [];
  }

  const product = {
    id: params.id as string,
    name: params.name as string,
    price: params.price as string,
    cancelledPrice: params.cancelledPrice as string,
    category: params.category as string,
    badge: params.badge as string,
    description: params.description as string,
    images: parsedImages,
    sellerName: params.sellerName as string,
    sellerEmail: params.sellerEmail as string,
    sellerContact: params.sellerContact as string,
    sellerProfilePic: params.sellerProfilePic as string,
  };

  const width = Dimensions.get('window').width;

  // ✅ Copy text + toast
  const copyToClipboard = async (text: string, type: string) => {
    await Clipboard.setStringAsync(text);
    showToast(`${type} copied to clipboard`, "success");
  };

  // ✅ Add to cart
  const handleAddToCart = () => {
    let priceValue: number;

    if (typeof product.price === 'string') {
      const priceString = product.price.replace('$', '').replace(/,/g, '').trim();
      priceValue = parseFloat(priceString);
    } else {
      priceValue = Number(product.price);
    }

    if (isNaN(priceValue)) {
      showToast("Invalid price format", "error");
      return;
    }

    addToCart({
      id: product.id,
      name: product.name,
      price: priceValue,
      image: product.images[0],
      source: "listing",
    });

    showToast(`${product.name} added to cart`, "info");
  };

  // ✅ Buy Now (Paystack)
  const handleBuyNow = () => {
    let priceValue: number;

    if (typeof product.price === 'string') {
      const priceString = product.price.replace('$', '').replace(/,/g, '').trim();
      priceValue = parseFloat(priceString);
    } else {
      priceValue = Number(product.price);
    }

    if (isNaN(priceValue)) {
      showToast("Invalid price format", "error");
      return;
    }

    popup.newTransaction({
      email: user?.primaryEmailAddress?.emailAddress || "test@example.com",
      amount: priceValue * 100,
      reference: `TXN_${Date.now()}`,
      onSuccess: () => {
        showToast("Payment successful! Order placed.", "success");
      },
      onCancel: () => {
        showToast("Payment cancelled", "info");
      },
      onError: () => {
        showToast("Payment failed, try again", "error");
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <AntDesign name="arrowleft" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.carouselContainer}>
          <Carousel
            loop
            width={width}
            height={width * 1.1}
            autoPlay={false}
            data={product.images}
            scrollAnimationDuration={1000}
            renderItem={({ item }) => (
              <View style={styles.imageContainer}>
                <Image source={{ uri: item }} style={styles.productImage} resizeMode="cover" />
                {product.badge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{product.badge}</Text>
                  </View>
                )}
              </View>
            )}
          />
        </View>

        {/* Product Info */}
        <View style={styles.infoContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productPrice}>{product.price}</Text>
          </View>

          {product.cancelledPrice && product.cancelledPrice !== '' && (
            <Text style={styles.cancelledPrice}>{product.cancelledPrice}</Text>
          )}

          {product.category && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>{product.category}</Text>
            </View>
          )}

          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionTitle}>Description</Text>
            <Text style={styles.descriptionText}>
              {product.description || 'No description available.'}
            </Text>
          </View>
        </View>

        {/* Seller Info */}
        <View style={styles.sellerContainer}>
          <Text style={styles.sectionTitle}>Seller Information</Text>

          <View style={styles.sellerProfile}>
            <Image
              source={{ uri: product.sellerProfilePic || "https://via.placeholder.com/60" }}
              style={styles.sellerImage}
            />
            <View style={styles.sellerInfo}>
              <Text style={styles.sellerUsername}>@{product.sellerName || "Unknown"}</Text>
              <View style={styles.sellerStats}>
                <View style={styles.ratingContainer}>
                  <AntDesign name="star" size={16} color="#FFD700" />
                  <Text style={styles.ratingText}>{sellerInfo.rating}</Text>
                </View>
                <Text style={styles.itemsSold}>{sellerInfo.itemsSold} items sold</Text>
              </View>
            </View>
          </View>

          <View style={styles.contactContainer}>
            <Text style={styles.contactTitle}>Contact Seller</Text>

            {product.sellerEmail ? (
              <TouchableOpacity
                style={styles.contactItem}
                onPress={() => copyToClipboard(product.sellerEmail, 'Email')}
              >
                <MaterialIcons name="email" size={20} color="#007AFF" />
                <Text style={styles.contactText}>{product.sellerEmail}</Text>
                <Feather name="copy" size={18} color="#666" />
              </TouchableOpacity>
            ) : null}

            {product.sellerContact ? (
              <TouchableOpacity
                style={styles.contactItem}
                onPress={() => copyToClipboard(product.sellerContact, 'Phone number')}
              >
                <Feather name="phone" size={20} color="#007AFF" />
                <Text style={styles.contactText}>{product.sellerContact}</Text>
                <Feather name="copy" size={18} color="#666" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      <LinearGradient colors={['#ffffff', '#ffffff']} style={styles.actionBar}>
        <TouchableOpacity style={styles.messageButton} onPress={handleAddToCart}>
          <AntDesign name="shoppingcart" size={20} color="#000" />
          <Text style={styles.messageText}>Add to Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buyButton} onPress={handleBuyNow}>
          <Text style={styles.buyButtonText}>Buy Now</Text>
        </TouchableOpacity>
      </LinearGradient>

      {/* ✅ Toast */}
      {toastVisible && (
        <Toast
          message={toastMessage}
          type={toastType}
          visible={toastVisible}
          onHide={() => setToastVisible(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: Platform.OS === 'android' ? 10 : 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  placeholder: { width: 24 },
  scrollView: { flex: 1 },
  carouselContainer: { position: 'relative' },
  imageContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  productImage: { width: '100%', height: "100%" },
  badge: { position: 'absolute', top: 16, left: 16, backgroundColor: '#FF7D00', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  infoContainer: { padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  productName: { fontSize: 22, fontWeight: 'bold', flex: 1, marginRight: 16 },
  productPrice: { fontSize: 22, fontWeight: 'bold', color: '#007AFF' },
  cancelledPrice: { fontSize: 16, color: '#999', textDecorationLine: 'line-through', marginBottom: 16 },
  detailItem: { marginBottom: 12 },
  detailLabel: { fontSize: 12, color: '#666' },
  detailValue: { fontSize: 16, fontWeight: '500' },
  descriptionContainer: { marginBottom: 24 },
  descriptionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  descriptionText: { fontSize: 16, lineHeight: 24, color: '#333' },
  sellerContainer: { padding: 16, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  sellerProfile: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  sellerImage: { width: 60, height: 60, borderRadius: 30, marginRight: 12 },
  sellerInfo: { flex: 1 },
  sellerUsername: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  sellerStats: { flexDirection: 'row', alignItems: 'center' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 16 },
  ratingText: { marginLeft: 4, fontSize: 14 },
  itemsSold: { fontSize: 14, color: '#666' },
  contactContainer: { backgroundColor: '#f9f9f9', borderRadius: 12, padding: 16 },
  contactTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  contactItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  contactText: { flex: 1, marginLeft: 12, fontSize: 16 },
  actionBar: { flexDirection: 'row', alignItems: 'center', padding: 16, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  messageButton: { flexDirection: 'row', alignItems: 'center', padding: 12, marginRight: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ff7d00' },
  messageText: { marginLeft: 8, color: '#000', fontWeight: '500' },
  buyButton: { flex: 1, backgroundColor: '#ff7d00', padding: 16, borderRadius: 8, alignItems: 'center' },
  buyButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

export default ProductDescriptionScreen;
