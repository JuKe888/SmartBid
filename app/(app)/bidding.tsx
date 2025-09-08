import { useState, useEffect, useCallback } from "react";
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, Modal, TextInput, Button, Alert, ScrollView, Platform } from "react-native";
import {  AntDesign, FontAwesome6, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useRouter } from "expo-router";
import * as FileSystem from "expo-file-system";
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import React from "react";
import { useTheme } from "../context/ThemeContext";
import TextInputField from "../components/textInputField";
import { useUser } from "@clerk/clerk-expo";
import { Toast } from "@/app/components/toast";

interface BidEvent {
  id: string;
  title: string;
  image: string;
  startTime: string;
  endTime: string;
  startingPrice: number;
  maxPrice: number;
}

export default function BiddingScreen() {
  const { user } = useUser();
  const {theme} = useTheme()
  const [showBiddingTips, setShowBiddingTips] = useState(false);
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [displayDate, setDisplayDate] = useState('');
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [bids, setBids] = useState<BidEvent[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBid, setEditingBid] = useState<BidEvent | null>(null);
  const [newBid, setNewBid] = useState({
    title: "",
    image: "",
    startTime: "",
    duration: "",  // New field for duration (in hours or minutes)
    startingPrice: "",
    maxPrice: ""
  });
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

  // filter bid events
  const [filter, setFilter] = useState<"all" | "hour" | "day" | "week" | "month" | "started">("all");

  
const filteredBids = bids.filter((bid) => {
  const now = new Date().getTime();
  const start = new Date(bid.startTime).getTime();
  const end = new Date(bid.endTime).getTime();

  if (filter === "hour") return end - now <= 60 * 60 * 1000;
  if (filter === "day") return end - now <= 24 * 60 * 60 * 1000;
  if (filter === "week") return end - now <= 7 * 24 * 60 * 60 * 1000;
  if (filter === "month") return end - now <= 30 * 24 * 60 * 60 * 1000;
  if (filter === "started") return start <= now && end > now;
  return true;
});


  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBidEvents();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchBidEvents();
  }, []);


  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleDateConfirm = (date: Date) => {
    const formattedDate = formatDateTime(date);
    setNewBid({...newBid, startTime: formattedDate});
    hideDatePicker();
  };

  const formatDateTime = (date: Date): string => {
    return `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  const showDateTimePicker = () => {
    setShowPicker(true);
  };
  
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes:["images"],
      allowsEditing: false,
      quality: 1,
    });
  
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      const fileName = uri.split("/").pop(); // Extract filename
      const localUri = `${FileSystem.documentDirectory}${fileName}`;
  
      try {
        await FileSystem.copyAsync({ from: uri, to: localUri }); // Save locally
        setNewBid({ ...newBid, image: localUri }); // Store local path
      } catch (error) {
        console.error("Error saving image locally:", error);
      }
    }
  };
  

  const handleCreateBid = async () => {
  if (!user) {
    showToast("Please log in to create or update a bid event.", "alert");
    return;
  }

  const { title, image, startTime, duration, startingPrice, maxPrice } = newBid;

  if (!title || !startTime || !image || !startingPrice || !duration || !maxPrice) {
    showToast("Please fill all fields.", "error");
    return;
  }

  const start = new Date(startTime);
  const durationInMs = parseInt(duration) * 60 * 1000;
  const endTime = new Date(start.getTime() + durationInMs).toISOString();

  const payload = {
    bidEventId: editingBid?.id,
    title,
    startTime,
    endTime,
    productImage: image,
    startingPrice: Number(startingPrice),
    maxPrice: Number(maxPrice),
    sellerId: user.id,
  };

  try {
    setIsSubmitting(true);

    const method = editingBid ? "PATCH" : "POST";
    const res = await fetch("https://eutejxpr61.execute-api.us-west-2.amazonaws.com/dev/bid-events", {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (res.ok) {
      showToast( data.message || "Success", "success");
      await fetchBidEvents();
      setEditingBid(null);
      setModalVisible(false);
      setNewBid({ title: "", image: "", startTime: "", duration: "", startingPrice: "" , maxPrice: ""});
    } else {
      showToast(data.message || "Failed to process bid.", "error");
    }
  } catch (error: any) {
    showToast(error.message || "An error occurred", "error");
  } finally {
    setIsSubmitting(false);
  }
};



  const handleEditBid = (bid: BidEvent) => {
    setEditingBid(bid);
    setNewBid({
      title: bid.title,
      image: bid.image,
      startTime: bid.startTime,
      duration: ((new Date(bid.endTime).getTime() - new Date(bid.startTime).getTime()) / (60 * 60 * 1000)).toString(),
      startingPrice: bid.startingPrice.toString(),
      maxPrice: bid.maxPrice.toString(),
    });
    setModalVisible(true);
    showToast("Bid event has been updated succesfully", "success")
  };

  const handleDeleteBid = (id: string) => {
  Alert.alert("Delete Bid", "Are you sure you want to delete this bid?", [
    { text: "Cancel", style: "cancel" },
    {
      text: "Delete",
      style: "destructive",
      onPress: async () => {
        try {
          const res = await fetch(
            `https://eutejxpr61.execute-api.us-west-2.amazonaws.com/dev/bid-events?bidEventId=${id}&sellerId=${user?.id}`,
            {
              method: "DELETE",
            }
          );

          const data = await res.json();

          if (res.ok) {
            setBids((prev) => prev.filter((bid) => bid.id !== id));
            showToast("Bid event has been removed.", "success");
          } else {
            showToast( data.message || "Failed to delete bid.", "error",);
          }
        } catch (error: any) {
          console.error("Delete error:", error);
          showToast(error.message || "Something went wrong.", "error",);
        }
      },
    },
  ]);
};


const fetchBidEvents = async () => {
  try {
    const res = await fetch("https://eutejxpr61.execute-api.us-west-2.amazonaws.com/dev/bid-events");
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || "Failed to fetch bid events");
    }

    const data = await res.json();
    const now = new Date().getTime();

    const formattedBids = await Promise.all(
      data.map(async (item: any) => {
        const bid = {
          id: item.bidEventId,
          title: item.title,
          image: item.productImage,
          startTime: item.startTime,
          endTime: item.endTime,
          startingPrice: Number(item.startingPrice),
          maxPrice: Number(item.maxPrice),
        };

        // If expired → delete from DB
        if (new Date(item.endTime).getTime() < now) {
          await fetch(
            `https://eutejxpr61.execute-api.us-west-2.amazonaws.com/dev/bid-events?bidEventId=${bid.id}&sellerId=${item.sellerId}`,
            { method: "DELETE" }
          );
          return null; // Exclude from UI
        }

        return bid;
      })
    );

    setBids(formattedBids.filter(Boolean)); // Remove nulls
  } catch (error) {
    console.error("Fetch error:", error);
  }
};


  return (
    <View style={[styles.container, {backgroundColor: theme.colors.secondary}]}>
      <TouchableOpacity
        onPress={() => setShowBiddingTips(!showBiddingTips)} 
        style={{alignSelf: "flex-end", paddingRight: 10,marginBottom: 8}}
      >
        <AntDesign name="infocirlceo" size={20} color="#ff7d00" />
      </TouchableOpacity>

      <View style={{ flexDirection: "row", marginBottom: 10, justifyContent:"space-evenly" }}>
      {["all", "hour", "day", "week", "month", "started"].map((f) => (
        <TouchableOpacity
          key={f}
          style={{ marginRight: 8, padding: 6, backgroundColor: filter === f ? "#ff7d00" : "#e8f1fa", borderRadius: 6 }}
          onPress={() => setFilter(f as any)}
        >
          <Text style={{ color: filter === f ? "#fff" : "#000" }}>{f}</Text>
        </TouchableOpacity>
      ))}
    </View>


      {/* Tooltip for the infoIcon to brief users on how bidding works */}
      {showBiddingTips && (
          <View style={[styles.tooltipContainer, {backgroundColor: theme.colors.card}]}>
            <Text style={[styles.tooltipTitle, {color: theme.colors.text}]}>Bidding Guide</Text>
            
            <View style={styles.tipItem}>
              <Text style={[styles.tipNumber, {color: theme.colors.primary}]}>1.</Text>
              <Text style={[styles.tipText, {color: theme.colors.text}]}>
                Browse available auctions and select one to participate in
              </Text>
            </View>
            
            <View style={styles.tipItem}>
              <Text style={[styles.tipNumber, {color: theme.colors.primary}]}>2.</Text>
              <Text style={[styles.tipText, {color: theme.colors.text}]}>
                Place your bid by entering an amount higher than the current bid
              </Text>
            </View>
            
            <View style={styles.tipItem}>
              <Text style={[styles.tipNumber, {color: theme.colors.primary}]}>3.</Text>
              <Text style={[styles.tipText, {color: theme.colors.text}]}>
                Monitor the auction as other participants may outbid you
              </Text>
            </View>
            
            <View style={styles.tipItem}>
              <Text style={[styles.tipNumber, {color: theme.colors.primary}]}>4.</Text>
              <Text style={[styles.tipText, {color: theme.colors.text}]}>
                If you win, you'll be notified and can proceed to payment
              </Text>
            </View>
            
            <View style={styles.tipItem}>
              <Text style={[styles.tipNumber, {color: theme.colors.primary}]}>5.</Text>
              <Text style={[styles.tipText, {color: theme.colors.text}]}>
                Complete payment within the specified time to claim your item
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.closeTooltipButton}
              onPress={() => setShowBiddingTips(false)}
            >
              <Text style={[styles.closeTooltipText, {color: theme.colors.primary}]}>Got it!</Text>
            </TouchableOpacity>
          </View>
        )}
              
      <FlatList
        data={filteredBids}
        refreshing={refreshing}
  onRefresh={onRefresh}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BidEventCard bid={item} onEdit={handleEditBid} onDelete={handleDeleteBid} />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Image
              source={require('@/assets/images/onboardingScreen2.png')} // Replace with your image path
              style={styles.emptyImage}
              resizeMode="contain"
            />
            <Text style={[styles.emptyText, {color: theme.colors.text}]}>All Auction Events Created Will Be Displayed Here</Text>
          </View>
        }
      />
      <TouchableOpacity
        style={styles.createBidButton}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={32} color="white" />
      </TouchableOpacity>

      {/* Modal for Creating/Editing Bid */}
      <Modal animationType="slide" transparent={true} visible={modalVisible}>
  <View style={styles.modalOverlay}>
    <View style={[styles.modalContainer, {backgroundColor: theme.colors.secondary}]}>
      <View style={styles.modalHeader}>
        <Text style={[styles.modalTitle, {color: theme.colors.Title}]}>
          {editingBid ? "Edit Auction" : "Create New Auction"}
        </Text>

        <TouchableOpacity 
          onPress={() => {
            setModalVisible(false);
            setEditingBid(null);
            setNewBid({ title: "", image: "", startTime: "", duration: "", startingPrice: "", maxPrice: "" });
          }}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={24} color="#666" />
        </TouchableOpacity>

      </View>

      <ScrollView style={styles.modalScrollContent}>
        
        <TextInputField
          label="Auction Title"
          value={newBid.title}
          onChangeText={(text) => setNewBid({ ...newBid, title: text })}
        />


        <TouchableOpacity 
          style={[styles.imageUploadButton, {backgroundColor: theme.colors.inputField}]} 
          onPress={pickImage}
        >
          {newBid.image ? (
            <Image source={{ uri: newBid.image }} style={styles.imagePreview} />
          ) : (
            <View style={styles.uploadPlaceholder}>
              <Ionicons name="image-outline" size={32} color="#ff7d00" />
              <Text style={styles.uploadText}>Select Image</Text>
            </View>
          )}
        </TouchableOpacity>

        
              <TouchableOpacity 
                onPress={showDatePicker}
                style={[styles.dateInput, {backgroundColor: theme.colors.secondary}]}
              >
                <Text style={newBid.startTime ? styles.dateText : styles.placeholderText}>
                  {newBid.startTime || 'Select date and time'}
                </Text>
              </TouchableOpacity>

              <DateTimePickerModal
                isVisible={isDatePickerVisible}
                mode="datetime"
                onConfirm={handleDateConfirm}
                onCancel={hideDatePicker}
                minimumDate={new Date()}
                display="spinner" // or "default" based on preference
                // headerTextIOS="Select date and time"
              />

        
        <TextInputField
          label="Duration (minutes)"
          isNumPad
          value={newBid.duration}
          onChangeText={(text) => setNewBid({ ...newBid, duration: text })}
        />

        <TextInputField 
          label="Starting Price (GHS)"
          isNumPad
          value={newBid.startingPrice}
          onChangeText={(text) => setNewBid({ ...newBid, startingPrice: text })}
        />

        <TextInputField
          label="Maximum Price (GHS)"
          isNumPad
          value={newBid.maxPrice}
          onChangeText={(text) => setNewBid({ ...newBid, maxPrice: text })}
        />

      </ScrollView>

      <View style={styles.modalFooter}>
      <TouchableOpacity 
        style={[styles.actionButton, styles.cancelButton, {backgroundColor: theme.colors.headerBgColor}]}
        onPress={() => {
          setModalVisible(false);
          setEditingBid(null);
          setNewBid({ title: "", image: "", startTime: "", duration: "", startingPrice: "", maxPrice: "" });
        }}
      >
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.submitButton]}
          onPress={handleCreateBid}
        >
          <Text style={styles.buttonText}>
            {editingBid ? "Update" : "Create"}
          </Text>
        </TouchableOpacity>

      </View>
    </View>
  </View>
</Modal>
 {/* ✅ Toast */}
      {toastVisible && (
        <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
      )}
    </View>
  );
}

function BidEventCard({ bid, onEdit, onDelete }: { bid: BidEvent; onEdit: (bid: BidEvent) => void; onDelete: (id: string) => void }) {
  const [countdown, setCountdown] = useState("");
  const router = useRouter()
  const {theme} = useTheme()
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

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const startTime = new Date(bid.startTime).getTime();
      const endTime = new Date(bid.endTime).getTime();
      const difference = startTime - now;

      if (difference <= 0) {
        setCountdown("Bid started");
        clearInterval(interval);
      } else {
        const hours = Math.floor(difference / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setCountdown(`${hours}h ${minutes}m ${seconds}s`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [bid.startTime, bid.endTime]);

  return (
    <View style={[styles.card, {backgroundColor: theme.colors.card}]}>
      <Image source={{ uri: bid.image }} style={styles.image} />
      <View style={styles.cardContent}>
        <Text style={[styles.title, {color: theme.colors.Title}]}>{bid.title}</Text>
        <Text style={styles.countdown}>{countdown}</Text>
        <Text style={[styles.price, {color: theme.colors.Title}]}>Starting at: GHS{bid.startingPrice}</Text>
      </View>
      <View style={styles.editDeleteContainer}>
        <View style={styles.iconRow}>
          <TouchableOpacity onPress={() => {onEdit(bid), showToast("Bid event has been updated succesfully", "success")}}>
            <Ionicons name="create-outline" size={24} style={styles.editIcon} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(bid.id)}>
            <Ionicons name="trash-outline" size={24} color="red" />
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={styles.joinButton}
          onPress={() => {
            router.push({
              pathname: "/auctionScreen/[bidId]",
              params: { 
                bidId: bid.id, 
                title: bid.title,
                image: encodeURIComponent(bid.image), // Local URI instead of base64
                endTime: bid.endTime,
                maxPrice: bid.maxPrice.toString(),
                startingPrice: bid.startingPrice.toString()
              }
            });
          }}
          
        >
            <Text style={styles.joinButtonText}>Join Event</Text>
          </TouchableOpacity>


      </View>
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
    padding: 10,
    paddingTop: Platform.OS === 'android' ? 20 : 30,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 170, // Adjust as needed
    padding: 10
  },
  emptyImage: {
    width: 200,
    height: 200,
  },
  emptyText: {
    fontSize: 16,
    color: "#D1E8FF",
    textAlign: "center"
  },
  card: {
    borderRadius: 12,
    padding: 10,
    marginVertical: 8,
    flexDirection: "row",
    borderWidth: 0.2,
    borderColor: "black",
    alignItems: "center",
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    margin: 16
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
  },
  cardContent: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  countdown: {
    fontSize: 14,
    color: "#ff7d00",
    marginBottom: 2,
  },
  price: {
    fontSize: 14,
    color: "#000",
    fontWeight: "600",
  },
  iconButton: {
    marginLeft: 10,
    padding: 8,
  },
  createBidButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "#ff7d00",
    borderRadius: 50,
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 4,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.3,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  modalScrollContent: {
    paddingHorizontal: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#555',
    marginTop: 12,
  },
  input: {
    width: '100%',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#f9f9f9',
  },
  imageUploadButton: {
    width: '100%',
    height: 150,
    borderWidth: 0.8,
    borderColor: 'black',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#f9f9f9',
    overflow: 'hidden',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: {
    marginTop: 8,
    color: '#ff7d00',
    fontWeight: '500',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  dateInput: {
    width: '100%',
    padding: 16,
    borderWidth: 0.7,
    borderColor: 'black',
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
    justifyContent: 'center',
  },
  dateText: {
    color: '#000',
  },
  placeholderText: {
    color: '#aaa',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 0.3,
    borderTopColor: '#eee',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    marginRight: 8,
  },
  submitButton: {
    backgroundColor: '#ff7d00',
    marginLeft: 8,
  },
  buttonText: {
    fontWeight: '600',
    color: '#fff',
  },
  cancelButtonText: {
    color: '#fff',
  },
  editDeleteContainer: {
    flexDirection: "column",
    alignItems: "center",
    marginLeft: "auto",
  }, 
  iconRow: {
    flexDirection: "row",
    justifyContent: "flex-end", // Keep icons aligned
    marginBottom: 5, // Space between icons and button
  },
  editIcon: {
    marginRight: 24,
    color: "#007AFF",
  },
  joinButton: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "#ff7d00",
    borderRadius: 5,
    alignItems: "center",
    shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5, // For Android shadow
  },
  joinButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  tooltipContainer: {
  position: 'absolute',
  top: 30,
  right: 16,
  width: '90%',
  padding: 16,
  borderTopRightRadius: 1,
  borderRadius: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.25,
  shadowRadius: 3.84,
  elevation: 5,
  zIndex: 100,
},
tooltipTitle: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 12,
},
tipItem: {
  flexDirection: 'row',
  marginBottom: 8,
},
tipNumber: {
  fontWeight: 'bold',
  marginRight: 8,
  fontSize: 16,
},
tipText: {
  flex: 1,
  fontSize: 14,
},
closeTooltipButton: {
  alignSelf: 'flex-end',
  marginTop: 12,
  paddingVertical: 6,
  paddingHorizontal: 12,
},
closeTooltipText: {
  fontWeight: 'bold',
  fontSize: 16,
},
});
