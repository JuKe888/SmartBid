import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { Product } from "@/app/utils/types";
import { useProduct } from "../../context/ProductContext";
import { useUser } from "@/app/context/userContext";
import { Toast } from "@/app/components/toast";

const { width } = Dimensions.get("window");

export default function SellScreen() {
  const router = useRouter();
  const {user} = useUser()
  const { products, removeProduct, updateProduct } = useProduct();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newPrice, setNewPrice] = useState("");
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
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
  

  const handleDelete = (id: string) => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete this product?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {removeProduct(id), showToast("Product deleted successfully.", "success");}
      },
    ]);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setNewName(product.name);
    setNewPrice(product.price.toString().replace('$', ''));
    setNewDescription(product.description || "");
    setNewImage(typeof product.image === "string" ? product.image : null);
    setIsEditModalVisible(true);
  };

  // Pick image
const pickImage = async () => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== "granted") {
    showToast("Permission required! Enable gallery access.", "alert");
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.8,
  });

  if (!result.canceled) {
    setNewImage(result.assets[0].uri);
  }
};

  const handleSaveEdit = () => {
    if (!editingProduct || !newPrice || !newName || !newDescription) {
      showToast("Please fill all fields.", "error");
      return;
    }

    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      showToast("Invalid price entered.", "error");
      return;
    }

    const updateData: Partial<Product> = {
    name: newName,
    description: newDescription,
    image: newImage || editingProduct.image,
    price: parsedPrice.toFixed(2),
    sellerId: user?.userId || "",
    sellerName: user?.username || "Unknown",
    sellerEmail: user?.email || "",
    sellerContact: user?.contact || "",
    sellerProfilePic: user?.profilePicUrl || "",
  };
// If price changed → set cancelledPrice
  if (parsedPrice.toFixed(2) !== editingProduct.price.toString()) {
    updateData.cancelledPrice = editingProduct.price.toString();
  }

  updateProduct(editingProduct.id, updateData);

  setIsEditModalVisible(false);
  setEditingProduct(null);
  setNewName("");
  setNewPrice("");
  setNewDescription("");
  setNewImage(null);

  showToast("Product updated successfully.", "success");
  };

  const renderItem = ({ item }: { item: Product }) => {
    const imageSource = typeof item.image === 'string' 
      ? { uri: item.image }
      : item.image;

    return (
      <View style={styles.productCard}>
        <Image
          source={imageSource}
          style={styles.productImage}
          defaultSource={{ uri: "https://via.placeholder.com/150" }}
        />
        
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>
          
          <View style={styles.priceContainer}>
            <Text style={styles.productPrice}>
              ${parseFloat(item.price.toString()).toFixed(2)}
            </Text>
            {item.cancelledPrice && (
              <Text style={styles.cancelledPrice}>
                ${parseFloat(item.cancelledPrice.toString()).toFixed(2)}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={() => handleEdit(item)}
          >
            <Ionicons name="pencil-outline" size={20} color="#007AFF" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDelete(item.id)}
          >
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const myProducts = products.filter((p) => p.sellerId === user?.userId)

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>My Listings</Text>
        <Text style={styles.subtitle}>
          {myProducts.length} product{myProducts.length !== 1 ? 's' : ''} listed
        </Text>
      </View>

      {myProducts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={64} color="#999" />
          <Text style={styles.emptyTitle}>
            No listings yet
          </Text>
          <Text style={styles.emptySubtitle}>
            Start selling by listing your first product
          </Text>
          <TouchableOpacity
            style={styles.createListingButton}
            onPress={() => router.push("/(screen)/Home/listProduct")}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.createListingButtonText}>Create Listing</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={myProducts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {myProducts.length > 0 && (
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => router.push("/(screen)/Home/listProduct")}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      )}

      {/* Edit Price Modal */}
      <Modal
        visible={isEditModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView 
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={styles.modalContent}
            >
              <Text style={styles.modalTitle}>Edit Listing</Text>

              {/* Name */}
              <TextInput
                style={styles.priceInput}
                placeholder="Product name"
                value={newName}
                onChangeText={setNewName}
              />

              {/* Price */}
              <TextInput
                style={styles.priceInput}
                placeholder="Enter new price"
                keyboardType="numeric"
                value={newPrice}
                onChangeText={setNewPrice}
              />

              {/* Description */}
              <TextInput
                style={[styles.priceInput, { height: 80, textAlignVertical: "top" }]}
                placeholder="Description"
                multiline
                value={newDescription}
                onChangeText={setNewDescription}
              />

              {/* Image */}
              <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                {newImage ? (
                  <Image source={{ uri: newImage }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
                ) : (
                  <Text style={{ color: "#666" }}>Pick an image</Text>
                )}
              </TouchableOpacity>

              {/* Buttons */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setIsEditModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={handleSaveEdit}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>

          </View>
        </TouchableWithoutFeedback>
      </Modal>

       {/* ✅ Toast */}
      {toastVisible && (
        <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: Platform.OS === "android" ? 50 : 70,
    backgroundColor: "#f8f9fa",
  },
  headerContainer: {
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  header: {
    fontSize: 32,
    fontWeight: "800",
    marginBottom: 4,
    color: "#1a1a1a",
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    color: "#666",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
    color: "#1a1a1a",
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 32,
    opacity: 0.7,
    color: "#666",
  },
  createListingButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
    backgroundColor: "#007AFF",
  },
  createListingButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 100,
  },
  productCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
    justifyContent: "center",
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#1a1a1a",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  productPrice: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "700",
  },
  cancelledPrice: {
    color: "#999",
    fontSize: 14,
    textDecorationLine: "line-through",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
  },
  editButton: {
    backgroundColor: "#e6f2ff",
  },
  deleteButton: {
    backgroundColor: "#ffe6e6",
  },
  floatingButton: {
    position: "absolute",
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#007AFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: width - 40,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    color: "#1a1a1a",
  },
  modalProductName: {
    fontSize: 16,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  priceInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  imagePicker: {
  backgroundColor: "#f0f0f0",
  height: 150,
  width: "100%",
  borderRadius: 8,
  marginBottom: 20,
  justifyContent: "center",
  alignItems: "center",
  overflow: "hidden",
},
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  saveButton: {
    backgroundColor: "#007AFF",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "600",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
});