// screens/CartScreen.tsx
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useCart } from "./../context/CartContext";
import { AntDesign } from "@expo/vector-icons";
import { useUser } from "@clerk/clerk-expo";
import { usePaystack } from "react-native-paystack-webview/"; // keep as you had it
import AppButton from "../components/button";
import { Toast } from "@/app/components/toast";

export default function CartScreen() {
  const { cartItems, removeFromCart, clearCart, updateCartItemQuantity } = useCart();
  const { user } = useUser();
  const router = useRouter();
  const { popup } = usePaystack();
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


  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handlePayment = () => {
    if (totalPrice <= 0) {
      showToast("Your cart is empty", "info");
      return;
    }

    popup.newTransaction({
      email: user?.primaryEmailAddress?.emailAddress || "test@example.com",
      amount: totalPrice * 100, // Paystack expects amount in kobo
      reference: `TXN_${Date.now()}`,
      onSuccess: (res) => {
        console.log("Payment success", res);
        clearCart();
        showToast("Payment Successful! Your order has been placed", "success");
      },
      onCancel: () => {
        console.log("Payment cancelled");
        showToast("Payment cancelled", "info")
      },
      onError: (err) => {
        console.log("Payment error", err);
        showToast("Payment Error! Something went wrong", "error");
      },
    });
  };

  const confirmClearCart = () => {
    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all items from your cart?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {clearCart(), showToast("All products have been removed.", "info");},
        },
      ]
    );
  };

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    updateCartItemQuantity(itemId, newQuantity);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={styles.container}>
        <Text style={styles.header}>Shopping list</Text>

        {cartItems.length === 0 ? (
          <View style={{flex:1, justifyContent:"center",alignItems:"center", marginTop:70}}>
            <Image
              source={require('@/assets/images/cart.png')} // Replace with your image path
              style={styles.emptyImage}
              resizeMode="contain" 
            />
          </View>
        ) : (
          <>
            {cartItems.map((item) => (
              <View key={item.id} style={styles.itemContainer}>
                <View style={styles.itemContent}>
                  <Image
                    source={
                      typeof item.image === "string"
                        ? { uri: item.image }
                        : item.image
                    }
                    style={styles.itemImage}
                  />
                  <View style={styles.itemDetails}>
                    <Text style={styles.itemTitle}>{item.name}</Text>
                    <Text style={styles.itemPrice}>
                      ${(item.price * item.quantity).toFixed(2)}
                    </Text>

                    {/* Only show quantity controls for listings */}
                    {item.source !== 'bid' && (
                      <View style={styles.quantityContainer}>
                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() =>
                            handleQuantityChange(item.id, item.quantity - 1)
                          }
                        >
                          <AntDesign name="minus" size={16} color="#666" />
                        </TouchableOpacity>

                        <Text style={styles.quantityText}>{item.quantity}</Text>

                        <TouchableOpacity
                          style={styles.quantityButton}
                          onPress={() =>
                            handleQuantityChange(item.id, item.quantity + 1)
                          }
                        >
                          <AntDesign name="plus" size={16} color="#666" />
                        </TouchableOpacity>
                      </View>
                    )}

                    {/* If it's a bid, show a label that quantity is fixed */}
                    {item.source === 'bid' && (
                      <Text style={{ marginTop: 8, color: '#555' }}>
                        (1 item — won via auction)
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => {removeFromCart(item.id), showToast(`${item.name} has been removed.`, "info");}}
                  >
                    <AntDesign name="close" size={20} color="#ff7d00" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={styles.summarySection}>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Subtotal</Text>
                <Text style={styles.priceValue}>${totalPrice.toFixed(2)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Total</Text>
                <Text style={[styles.priceValue, styles.totalPrice]}>
                  ${totalPrice.toFixed(2)}
                </Text>
              </View>

              <AppButton label="Proceed to payment" onPress={handlePayment} />
              <AppButton
                label="Remove all items"
                onPress={confirmClearCart}
                mode="outlined"
              />
            </View>
          </>
        )}
      </ScrollView>

       {/* ✅ Toast */}
      {toastVisible && (
        <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#e8f1fa",
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#000",
    textAlign: "center",
  },
  emptyImage: {
   width:300,
   height:300,
  },
  itemContainer: {
    marginBottom: 16,
    borderBottomWidth: 0.3,
    borderBottomColor: "#ccc",
    paddingBottom: 16,
  },
  itemContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  itemDetails: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  quantityButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ddd",
    justifyContent: "center",
    alignItems: "center",
  },
  quantityText: {
    marginHorizontal: 12,
    fontSize: 16,
  },
  removeButton: {
    padding: 8,
  },
  summarySection: {
    paddingTop: 16,
    marginBottom: 40,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  priceLabel: {
    fontSize: 16,
    color: "#666",
  },
  priceValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  totalPrice: {
    fontWeight: "bold",
  },
});
