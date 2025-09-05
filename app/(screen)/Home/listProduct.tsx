import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";
import { v4 as uuidv4 } from "uuid";
import { useProduct } from "../../context/ProductContext";
import { Product } from "@/app/utils/types";
import { useUser } from "@/app/context/userContext";
import { Toast } from "@/app/components/toast";
import { db } from "@/app/firebaseConfig"; // ✅ Firestore config
import { collection, doc, setDoc } from "firebase/firestore";

const IMGBB_API_KEY = "68c0a91cfd3bf85d8cef8d4689ef590f";

export default function ListProductScreen() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useUser();
  const router = useRouter();
  const { addProduct } = useProduct();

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

  // Pick image from gallery
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showToast("Permission required! We need gallery access to upload images.", "alert");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  // Upload to ImgBB
  const uploadImageToImgBB = async (uri: string): Promise<string | null> => {
    try {
      console.log("Starting image upload...");
      const response = await fetch(uri);
      const blob = await response.blob();

      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = reader.result as string;
          const base64Data = base64.split(",")[1];

          try {
            const formData = new FormData();
            formData.append("key", IMGBB_API_KEY);
            formData.append("image", base64Data);

            const uploadResponse = await fetch("https://api.imgbb.com/1/upload", {
              method: "POST",
              body: formData,
            });

            if (!uploadResponse.ok) {
              console.error("Upload failed:", uploadResponse.status);
              resolve(null);
              return;
            }

            const data = await uploadResponse.json();
            console.log("Upload response:", data);

            if (data.success) {
              resolve(data.data.url);
            } else {
              console.error("ImgBB error:", data.error);
              resolve(null);
            }
          } catch (error) {
            console.error("Upload error:", error);
            resolve(null);
          }
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error("Image processing error:", error);
      return null;
    }
  };

  // Submit product
  const handleSubmit = async () => {
    if (!name || !price || !description || !image) {
      showToast("Please fill out all fields.", "error");
      return;
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      showToast("Please enter a valid price.", "error");
      return;
    }

    setIsSubmitting(true);

    let imageUrl = image;

    try {
      console.log("Attempting ImgBB upload...");
      const uploadedImageUrl = await uploadImageToImgBB(image);
      if (uploadedImageUrl) {
        imageUrl = uploadedImageUrl;
        console.log("Image uploaded successfully");
      } else {
        showToast("Image upload failed. Using local path (not persistent).", "error");
      }

      const product: Product = {
        id: uuidv4(),
        name,
        price: parsedPrice.toFixed(2),
        description,
        image: imageUrl,
        category: "",
        badge: "",
        cancelledPrice: "",
        // seller info ✅
        sellerId: user?.userId || "",
        sellerName: user?.username || "Unknown",
        sellerEmail: user?.email || "",
        sellerContact: user?.contact?.toString() || "",
        sellerProfilePic: user?.profilePicUrl || "",
      };

      // ✅ Save to Firestore
      const productRef = doc(collection(db, "products"), product.id);
      await setDoc(productRef, product);

      // ✅ Update local state
      addProduct(product);

      // Reset form
      setName("");
      setPrice("");
      setDescription("");
      setImage(null);

      showToast("Product listed successfully!", "success");
      router.push("/(screen)/Home/sell");
    } catch (error) {
      console.error("Unexpected error:", error);
      showToast( "An unexpected error occurred. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <LinearGradient colors={["#001524", "#103957"]} style={styles.container}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.header}>List Your Product</Text>

            <TextInput
              placeholder="Product Name"
              placeholderTextColor="#ccc"
              style={styles.input}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              placeholder="Price (USD)"
              placeholderTextColor="#ccc"
              style={styles.input}
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
            />

            <TextInput
              placeholder="Description"
              placeholderTextColor="#ccc"
              style={[styles.input, styles.textArea]}
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />

            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {image ? (
                <Image source={{ uri: image }} style={styles.imagePreview} />
              ) : (
                <Text style={styles.imagePickerText}>Upload Image</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.buttonText}>
                {isSubmitting ? "Listing..." : "List Product"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
          {/* ✅ Toast */}
              {toastVisible && (
                <Toast
                  message={toastMessage}
                  type={toastType}
                  visible={toastVisible}
                  onHide={() => setToastVisible(false)}
                />
              )}
        </LinearGradient>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: Platform.OS === "android" ? 40 : 60,
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#193E52",
    color: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  imagePicker: {
    backgroundColor: "#193E52",
    height: 150,
    borderRadius: 8,
    marginBottom: 20,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  imagePickerText: {
    color: "#aaa",
    fontSize: 16,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  button: {
    backgroundColor: "#FF6B35",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonDisabled: {
    backgroundColor: "#FF6B35",
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
