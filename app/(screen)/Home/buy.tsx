import { useCart } from "@/app/context/CartContext";
import { useProduct } from "@/app/context/ProductContext";
import { useUser } from "@/app/context/userContext";
import { db } from "@/app/firebaseConfig";
import { AntDesign } from "@expo/vector-icons";
import { ResizeMode, Video } from "expo-av";
import { useRouter } from "expo-router";
import { collection, getDocs } from "firebase/firestore";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Product } from "@/app/utils/types";
import SearchBar from "@/app/components/searchBar";
import { Toast } from "@/app/components/toast";
import { Banner } from "@/app/components/banner";
import { PromoCarousel } from "@/app/components/promoCarousel";

const numColumns = 2;
const ITEM_WIDTH = Dimensions.get("window").width / numColumns - 30;
const ITEM_HEIGHT = 280; // approximate card height

const CATEGORIES = [
  {
    name: "All",
    subcategories: [],
  },
  {
    name: "Electronics",
    subcategories: ["Phones", "Laptops", "Accessories", "Gaming"],
  },
  {
    name: "Fashion",
    subcategories: ["Men's Clothing", "Women's Clothing", "Shoes", "Bags", "Jewelry"],
  },
  {
    name: "Food",
    subcategories: ["Cooked Meals", "Snacks", "Drinks", "Item 13"],
  },
   {
    name: "Furniture",
    subcategories: ["Chairs", "Beds", "Tables"],
  },
   {
    name: "Books & Stationary",
    subcategories: ["TextBooks", "Novels", "Pens", "NoteBooks"],
  },
   {
    name: "Services",
    subcategories: ["Tutoring", "Repairs", "Delivery"],
  },
  {
    name: "My Listings",
    subcategories: [],
  },
];


// ✅ Memoized ProductCard
const ProductCard = React.memo(
  ({ item, onAddToCart }: { item: Product; onAddToCart: (product: Product) => void }) => {
    const imageSource = typeof item.image === "string" ? { uri: item.image } : item.image;
    const router = useRouter();

    const handlePress = () => {
      router.push({
        pathname: "/(screen)/description",
        params: {
          id: item.id,
          name: item.name,
          price: item.price,
          cancelledPrice: item.cancelledPrice || "",
          badge: item.badge || "",
          description: item.description || "No description available",
          images: JSON.stringify(
            Array.isArray(item.image)
              ? item.image
              : typeof item.image === "string"
              ? [item.image]
              : item.image?.uri
              ? [item.image.uri]
              : []
          ),
          category: item.category || "",
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          sellerEmail: item.sellerEmail,
          sellerContact: item.sellerContact,
          sellerProfilePic: item.sellerProfilePic,
        },
      });
    };

    return (
      <TouchableOpacity onPress={handlePress} style={styles.productCard}>
        <View style={styles.imageWrapper}>
          {item.image ? (
            <Image source={imageSource} style={styles.productImage} />
          ) : (
            <View
              style={[
                styles.productImage,
                { backgroundColor: "#ccc", justifyContent: "center", alignItems: "center" },
              ]}
            >
              <Text>No Image</Text>
            </View>
          )}
          {item.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.productName} numberOfLines={1} ellipsizeMode="tail">
            {item.name}
          </Text>
          <View style={styles.priceContainer}>
            <Text style={styles.productPrice}>{item.price}</Text>
            {item.cancelledPrice && (
              <Text style={styles.cancelledPrice}>{item.cancelledPrice}</Text>
            )}
          </View>
          <TouchableOpacity onPress={() => onAddToCart(item)} style={styles.addButton}>
            <Text style={styles.addButtonText}>ADD TO CART</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }
);

export default function BuyScreen() {
  const router = useRouter();
  const { user } = useUser();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const { cartItems, addToCart } = useCart();
  const { products: userProducts } = useProduct();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [bannerVisible, setBannerVisible] = useState(false);
  const [bannerMessage, setBannerMessage] = useState("");

  const [productsFromDB, setProductsFromDB] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // toast helper
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
  }, []);

  // ✅ Fetch products from Firestore (pre-format price here)
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "products"));
        const products: Product[] = querySnapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const priceNum = Number(String(data.price).replace("$", ""));
          const cancelledNum = data.cancelledPrice
            ? Number(String(data.cancelledPrice).replace("$", ""))
            : undefined;

          return {
            id: docSnap.id,
            name: data.name,
            price: `$${priceNum.toFixed(2)}`,
            cancelledPrice: cancelledNum ? `$${cancelledNum.toFixed(2)}` : undefined,
            category: data.category,
            badge: data.badge,
            image: data.image ? { uri: data.image } : require("../../../assets/images/placeholder.png"),
            sellerId: data.sellerId,
            sellerName: data.sellerName,
            sellerContact: data.sellerContact,
            sellerEmail: data.sellerEmail,
            sellerProfilePic: data.sellerProfilePic,
          };
        });
        setProductsFromDB(products);
      } catch (error) {
        console.error("Error fetching products:", error);
        setBannerMessage("⚠️ Failed to load products. Please try again.");
        setBannerVisible(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // ✅ Memoized userProducts with pre-formatting
  const formattedUserProducts = useMemo(
    () =>
      userProducts.map((p) => {
        const priceNum = Number(String(p.price).replace("$", ""));
        const cancelledNum = p.cancelledPrice
          ? Number(String(p.cancelledPrice).replace("$", ""))
          : undefined;

        return {
          ...p,
          price: `$${priceNum.toFixed(2)}`,
          cancelledPrice: cancelledNum ? `$${cancelledNum.toFixed(2)}` : undefined,
          image: typeof p.image === "string" ? { uri: p.image } : p.image,
        };
      }),
    [userProducts]
  );

  // ✅ Merge products with useMemo
  const allProducts = useMemo(() => {
    const merged = [...productsFromDB, ...formattedUserProducts];

    // Deduplicate by ID
    const unique = merged.reduce((acc: Product[], curr) => {
      if (!acc.find((p) => p.id === curr.id)) {
        acc.push(curr);
      }
      return acc;
    }, []);

    return unique;
  }, [productsFromDB, formattedUserProducts]);


  // ✅ Apply filters with useMemo
  const filteredProducts = useMemo(() => {
  return allProducts.filter((p) => {
    const matchesCategory =
      selectedCategory === "All"
        ? true
        : selectedCategory === "My Listings"
        ? p.sellerId === user?.userId
        : p.category === selectedCategory;

    const matchesSubcategory =
      selectedSubcategory ? p.subcategory === selectedSubcategory : true;

    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSubcategory && matchesSearch;
  });
}, [allProducts, selectedCategory, selectedSubcategory, searchQuery, user]);


  // ✅ Memoized addToCart
  const handleAddToCart = useCallback(
    (product: Product) => {
      const priceNumber = Number(String(product.price).replace("$", ""));
      const imageUrl = typeof product.image === "string" ? product.image : product.image?.uri;
      addToCart({ ...product, price: priceNumber, image: imageUrl || "" });
      showToast(`${product.name} added to cart!`);
    },
    [addToCart, showToast]
  );

  // ✅ Memoized renderItem
  const renderProduct = useCallback(
    ({ item }: { item: Product }) => <ProductCard item={item} onAddToCart={handleAddToCart} />,
    [handleAddToCart]
  );

  return (
    <View style={styles.container}>
      {/* 🔹 Top row with cart + search */}
      <View style={styles.topRow}>
        <TouchableOpacity onPress={() => router.push("/cart")} style={styles.cartButton}>
          <View>
            <AntDesign name="shoppingcart" size={26} color="#ff7d00" />
            {cartItems.length > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartItems.length}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
        <SearchBar
          placeholder="Search products..."
          value={searchQuery}
          onChangeText={setSearchQuery} onPress={() => console.log("Search pressed")}/>
      </View>

      <PromoCarousel/>

      {/* 🔹 Category Filter */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={CATEGORIES}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterButton,
                selectedCategory === item.name && styles.filterButtonActive,
              ]}
              onPress={() => {
                setSelectedCategory(item.name);
                setSelectedSubcategory(null); // reset subcategory when main changes
              }}
            >
              <Text
                 style={[
                  styles.filterText,
                  selectedCategory === item.name && styles.filterTextActive,
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(cat) => cat.name}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 4 }}
        />
       {((CATEGORIES.find((c) => c.name === selectedCategory)?.subcategories?.length ?? 0) > 0) && (
        <FlatList
          horizontal
          data={CATEGORIES.find((c) => c.name === selectedCategory)?.subcategories || []}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterButton,
                selectedSubcategory === item && styles.filterButtonActive,
              ]}
              onPress={() => setSelectedSubcategory(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedSubcategory === item && styles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(sub) => sub}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 4, marginTop: 6 }}
        />
      )}

      </View>

      {/* 🔹 Product Grid */}
      {filteredProducts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No products available.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          renderItem={renderProduct}
          keyExtractor={(product) => product.id}
          numColumns={numColumns}
          columnWrapperStyle={{ justifyContent: "space-evenly" }}
          contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: 50 }}
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          windowSize={10}
          removeClippedSubviews
          getItemLayout={(data, index) => ({
            length: ITEM_HEIGHT,
            offset: ITEM_HEIGHT * index,
            index,
          })}
        />
      )}

      {/* 🔹 Toast + Banner */}
      {toastVisible && (
        <Toast message={toastMessage} visible={toastVisible} onHide={() => setToastVisible(false)} />
      )}
      {bannerVisible && (
        <Banner message={bannerMessage} type="error" onClose={() => setBannerVisible(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? 10 : 40,
    backgroundColor: "#e8f1fa",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  cartButton: { marginRight: 10 },
  cartBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "red",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cartBadgeText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  videoContainer: { alignItems: "center", paddingHorizontal: 20 },
  video: { width: "100%", height: 250, borderRadius: 10 },
  videoCaption: {
    position: "absolute",
    top: 20,
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  termsText: { color: "#000", fontSize: 12, fontWeight: "500", marginTop: 5, textAlign: "center" },
  filterContainer: { marginBottom: 10, paddingVertical: 10, paddingHorizontal: 16 },
  filterButton: {
    borderColor: "#000",
    borderWidth: 0.2,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginRight: 10,
    alignItems: "center",
  },
  filterButtonActive: { backgroundColor: "#ff7d00" },
  filterText: { color: "#000", fontWeight: "500" },
  filterTextActive: { color: "#fff" },
  productCard: { backgroundColor: "transparent", marginBottom: 20, width: ITEM_WIDTH },
  imageWrapper: { position: "relative" },
  productImage: { width: "100%", height: 180, resizeMode: "cover" },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#FF4C29",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  cardContent: { padding: 6 },
  productName: { color: "#000", fontSize: 15, fontWeight: "600", marginBottom: 4 },
  priceContainer: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  productPrice: { color: "#007AFF", fontSize: 16, fontWeight: "bold", marginRight: 8 },
  cancelledPrice: { color: "#999", fontSize: 14, textDecorationLine: "line-through" },
  addButton: {
    borderColor: "#ff7d00",
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  addButtonText: { color: "#000", fontWeight: "700", fontSize: 12 },
  emptyContainer: { alignItems: "center", marginTop: 30 },
  emptyText: { color: "#999", fontSize: 16 },
});
