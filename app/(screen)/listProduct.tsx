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
  View,
} from "react-native";
import { v4 as uuidv4 } from "uuid";
import { useProduct } from "@/app/context/ProductContext";
import { Product } from "@/app/utils/types";
import { useUser } from "@/app/context/userContext";
import { Toast } from "@/app/components/toast";
import { db } from "@/app/firebaseConfig"; // ✅ Firestore config
import { collection, doc, setDoc } from "firebase/firestore";
import TextInputField from "@/app/components/textInputField";
import AppButton from "@/app/components/button";
import { AntDesign } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";

const IMGBB_API_KEY = "68c0a91cfd3bf85d8cef8d4689ef590f";

export default function ListProductScreen() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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

  const categories: Record<string, string[]> = {
  "Electronics": ["Phones", "Laptops", "Accessories", "Gaming"],
  "Fashion": ["Men's Clothing", "Women's Clothing", "Shoes", "Bags", "Jewelry"],
  "Food & Drinks": ["Snacks", "Meals", "Drinks", "Item 13"],
  "Books & Stationery": ["Textbooks", "Novels", "Notebooks", "Pens"],
  "Furniture": ["Chairs", "Beds", "Tables"],
  "Services": ["Tutoring", "Repairs", "Delivery"],
};

const [category, setCategory] = useState<string>("");
const [subcategory, setSubcategory] = useState<string>("");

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
  if (!name || !price || !description || !image || !category || !subcategory) {
    showToast("Please fill out all fields including category & subcategory.", "error");
    return;
  }

  const parsedPrice = parseFloat(price);
  if (isNaN(parsedPrice) || parsedPrice < 0) {
    showToast("Please enter a valid price.", "error");
    return;
  }

  setLoading(true);

  let imageUrl = image;

  try {
    const uploadedImageUrl = await uploadImageToImgBB(image);
    if (uploadedImageUrl) {
      imageUrl = uploadedImageUrl;
    }

    const product: Product = {
      id: uuidv4(),
      name,
      price: parsedPrice.toFixed(2),
      description,
      image: imageUrl,
      category,
      badge: "",
      cancelledPrice: "",
      // seller info
      sellerId: user?.userId || "",
      sellerName: user?.username || "Unknown",
      sellerEmail: user?.email || "",
      sellerContact: user?.contact?.toString() || "",
      sellerProfilePic: user?.profilePicUrl || "",
      // ✅ new field
      subcategory,
    };

    const productRef = doc(collection(db, "products"), product.id);
    await setDoc(productRef, product);

    addProduct(product);
    setName("");
    setPrice("");
    setDescription("");
    setImage(null);
    setCategory("");
    setSubcategory("");

    showToast("Product listed successfully!", "success");
    router.push("/(screen)/Home/sell");
  } catch (error) {
    console.error("Unexpected error:", error);
    showToast("An unexpected error occurred. Please try again.", "error");
  } finally {
    setLoading(false);
  }
};

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
            {/* Header */}
      <View style={styles.header1}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <AntDesign name="arrowleft" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>List Product</Text>
        <View style={styles.placeholder} />
      </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.header}>Fill the forms below to create your listing</Text>

            <TextInputField
              label="Product Name"
              value={name}
              onChangeText={setName}
            />

            <TextInputField
              label="Price (USD)"
              isNumPad
              value={price}
              onChangeText={setPrice}
            />

            <TextInputField
              label="Description"
              isMultiline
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

            <Text style={{ fontWeight: "bold", marginBottom: 5 }}>Category</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={category}
                onValueChange={(value) => {
                  setCategory(value);
                  setSubcategory(""); // reset subcategory when category changes
                }}
                 style={{ color: "#000" }}
                 dropdownIconColor={"#ff7d00"}
              >
                <Picker.Item label="Select a category" value="" color="#ff7d00"  />
                {Object.keys(categories).map((cat) => (
                  <Picker.Item key={cat} label={cat} value={cat} />
                ))}
              </Picker>
            </View>

            {category ? (
              <>
                <Text style={{ fontWeight: "bold", marginBottom: 5 }}>Subcategory</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={subcategory}
                    onValueChange={(value) => setSubcategory(value)}
                     style={{ color: "#000" }}
                    dropdownIconColor={"#ff7d00"}
                  >
                    <Picker.Item label="Select a subcategory" value="" color="#ff7d00"/>
                    {categories[category].map((sub) => (
                      <Picker.Item key={sub} label={sub} value={sub} />
                    ))}
                  </Picker>
                </View>
              </>
            ) : null}


            <AppButton label="List Product" onPress={handleSubmit} loading={loading}/>
            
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
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: Platform.OS === "android" ? 10 : 20,
    backgroundColor: "#e8f1fa"
  },
  header1: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',},
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  placeholder: { width: 24 },
  header: {
    fontSize: 16,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  imagePicker: {
    backgroundColor: "#c6d2daff",
    height: 150,
    borderRadius: 8,
    borderColor:"#000",
    borderWidth:0.3,
    marginBottom: 20,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  imagePickerText: {
    color: "#000",
    fontSize: 16,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  pickerContainer: {
  borderWidth: 1,
  borderColor: "#000",
  borderRadius: 8,
  marginBottom: 20,
  backgroundColor: "#e8f1fa",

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
