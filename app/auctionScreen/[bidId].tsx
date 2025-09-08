import { router, useLocalSearchParams } from "expo-router";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Image, FlatList, ImageBackground, KeyboardAvoidingView, Dimensions, Animated, Platform } from "react-native";
import { useEffect, useState, useRef } from "react";
import PubNub from "pubnub";
import React from "react";
import Constants from "expo-constants";
import { useUser } from "@clerk/clerk-expo";
import Toast from 'react-native-toast-message';


// Define the structure of a bid message.
// The `id` is a string to match the Clerk user ID format.
type BidMessage = {
  amount: number;
  id: string; 
  time: string;
};

export default function BiddingPage() {
  const { bidId, title, image, endTime, maxPrice, startingPrice } = useLocalSearchParams();
  const parsedStartingPrice = startingPrice
  ? parseFloat(Array.isArray(startingPrice) ? startingPrice[0] : startingPrice)
  : 0;
  const parsedMaxPrice = parseFloat(maxPrice as string);
  const { user } = useUser();
  const userId = user?.id;
  const userEmail = user?.primaryEmailAddress?.emailAddress

  const [bidAmount, setBidAmount] = useState("");
  const [currentBid, setCurrentBid] = useState(parsedStartingPrice);
  const [bidHistory, setBidHistory] = useState<BidMessage[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  
  // Create a ref to hold the latest bid history. This solves the stale closure issue.
  const bidHistoryRef = useRef(bidHistory);
  const blinkAnim = useRef(new Animated.Value(0)).current;

  const isBase64 = typeof image === "string" && image.startsWith("data:image");
  const imageSource = isBase64 ? { uri: image } : { uri: decodeURIComponent(image as string) };

  const pubnub = new PubNub({
    publishKey: Constants.expoConfig?.extra?.PUBNUB_PUBLISH_KEY,
    subscribeKey: Constants.expoConfig?.extra?.PUBNUB_SUBSCRIBE_KEY,
    uuid: userId || "guest-" + Date.now(),
  });
  
  // Update the ref whenever the bid history state changes
  useEffect(() => {
    bidHistoryRef.current = bidHistory;
  }, [bidHistory]);

  // Timer effect to handle the countdown.
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const endDate = new Date(Array.isArray(endTime) ? endTime[0] : (endTime as string));
      if (isNaN(endDate.getTime())) return 0;
      const diff = endDate.getTime() - now.getTime();
      return Math.max(Math.floor(diff / 1000), 0);
    };

    setTimeLeft(calculateTimeLeft());

    const countdownInterval = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(countdownInterval);
          // Use the ref to get the most recent bid history
          setTimeout(() => {
            const finalBidHistory = bidHistoryRef.current;
            const winningBid = finalBidHistory.length > 0 
              ? finalBidHistory.reduce((max, current) => (current.amount > max.amount ? current : max))
              : null;

            console.log('Final Winning Bid:', winningBid);
            console.log('Current User ID:', userId);
            console.log('Email:', userEmail);
            console.log('Comparison:', winningBid?.id, '===', userId, '=>', winningBid?.id === userId);

            router.replace({
              pathname: "/auctionScreen/winnerScreen",
              params: {
                isWinner: winningBid?.id === userId ? "true" : "false",
                winningAmount: winningBid?.amount.toString() || "0",
                title: title as string,
                image: image as string,
                email: userEmail as string
              },
            });
          }, 3000); // Wait 3 seconds to allow for any final updates

          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, [endTime, userId]);

  // PubNub listener to update bids in real-time.
  useEffect(() => {
    const channel = `auction_bid_${bidId}`;
    pubnub.subscribe({ channels: [channel] });

    const listener = {
      message: (event: { message: BidMessage }) => {
        const { amount, id, time } = event.message;
         if (!parsedMaxPrice || amount <= parsedMaxPrice) {
      setCurrentBid(amount);
      setBidHistory((prev) => [{ amount, id, time }, ...prev]);
    }
      },
    };
    pubnub.addListener(listener);

    return () => {
      pubnub.removeListener(listener);
      pubnub.unsubscribeAll();
    };
  }, [bidId]);

const handlePlaceBid = async () => {
  if (timeLeft <= 0) {
    Toast.show({
      type: 'error',
      text1: 'Auction Ended',
      text2: 'You cannot place a bid after the auction ends.',
    });
    return;
  }

  const newBid = parseFloat(bidAmount);

  if (isNaN(newBid)) {
    Toast.show({
      type: 'error',
      text1: 'Invalid Bid',
      text2: 'Please enter a valid number.',
    });
    return;
  }

  if (newBid <= currentBid) {
    Toast.show({
      type: 'error',
      text1: 'Bid Too Low',
      text2: 'Your bid must be higher than the current bid.',
    });
    return;
  }

  if (parsedMaxPrice && newBid > parsedMaxPrice) {
    Toast.show({
      type: 'error',
      text1: 'Bid Too High',
      text2: `Bid cannot exceed the max price of GHS${parsedMaxPrice}`,
    });
    return;
  }

  const bidPayload = {
    bidEventId: bidId,
    userId: userId,
    amount: newBid,
    time: new Date().toISOString(),
  };

  try {
    const response = await fetch("https://eutejxpr61.execute-api.us-west-2.amazonaws.com/dev/bids", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bidPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Failed to save bid:", errorText);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to place bid. Try again.',
      });
      return;
    }

    // ✅ Publish to PubNub
    pubnub.publish({
      channel: `auction_bid_${bidId}`,
      message: {
        amount: newBid,
        id: userId,
        time: bidPayload.time,
      } as BidMessage,
    });

    setBidAmount("");

    Toast.show({
      type: 'success',
      text1: 'Bid Placed',
      text2: `Your bid of GHS${newBid} was placed successfully!`,
    });

  } catch (error) {
    console.error("Error placing bid:", error);
    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: 'Something went wrong while placing your bid.',
    });
  }
};

  
  // Blinking animation logic
  const startBlinking = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blinkAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  };

  const getTimeColor = () => {
    if (timeLeft <= 300) {
      if (timeLeft <= 60) startBlinking();
      return "red";
    }
    return "#fff";
  };

  const timerOpacity = blinkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.3],
  });

  const formatTime = (time: number) => {
    const hours = String(Math.floor(time / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((time % 3600) / 60)).padStart(2, "0");
    const seconds = String(time % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        style={styles.imageBackground}
        source={require("@/assets/images/authBG.jpg")}
        imageStyle={styles.backgroundImage}
      >
        <View style={styles.overlay} />
      </ImageBackground>
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={styles.keyboardAvoidingContainer}
      >
        {/* --- Main content area that scrolls --- */}
        <View style={styles.mainContent}>
          <View style={styles.imageContainer}>
            <Image source={imageSource} style={styles.image} resizeMode="contain" />
          </View>
          
          <Text style={styles.title}>{title}</Text>

          <Animated.Text style={[styles.subtitle, { color: getTimeColor(), opacity: timeLeft <= 60 ? timerOpacity : 1 }]}>
            Time Left: {formatTime(timeLeft)}
          </Animated.Text>
          
          <Text style={styles.currentBid}>Current Bid: GHS{currentBid}</Text>
          {parsedMaxPrice !== undefined && (
            <Text style={styles.maxPrice}>Max Price: GHS{parsedMaxPrice}</Text>
          )}


          <FlatList
            data={bidHistory}
            keyExtractor={(item, index) => `${item.id}_${index}`}
            initialNumToRender={10}
            renderItem={({ item, index }) => (
              <View style={[styles.bidCard, index === 0 && { borderColor: "#fbb02d", borderWidth: 2 }]}>
                <Text style={styles.bidAmount}>GHS{item.amount}</Text>
                <Text style={styles.bidTime}>{new Date(item.time).toLocaleString()}</Text>
              </View>
            )}
            showsVerticalScrollIndicator={false}
            style={styles.bidList}
          />
        </View>
        
        {/* --- Input container that sticks to the bottom --- */}
        <View style={styles.bidInputContainer}>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            placeholder="Enter bid amount"
            placeholderTextColor="#999"
            value={bidAmount}
            onChangeText={setBidAmount}
          />
          <TouchableOpacity
            style={[
              styles.bidButton,
              (timeLeft <= 0 || (parsedMaxPrice !== undefined && currentBid >= parsedMaxPrice)) && styles.disabledButton
            ]}
            onPress={handlePlaceBid}
            disabled={timeLeft <= 0 || (parsedMaxPrice !== undefined && currentBid >= parsedMaxPrice)}
          >
            <Text style={styles.buttonText}>
              {timeLeft <= 0
                ? "Auction Ended"
                : parsedMaxPrice !== undefined && currentBid >= parsedMaxPrice
                ? "Max Reached"
                : "Place Bid"}
            </Text>

          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {  
    flex: 1,
    backgroundColor: '#0f2c46', // A solid background for consistency
  },
  keyboardAvoidingContainer: {
    flex: 1,

  },
  mainContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  imageBackground: {  
    position: "absolute",  
    top: 0,  
    left: 0,  
    right: 0,  
    bottom: 0,  
  },
  backgroundImage: {  
    width: "100%",  
    height: "100%"  
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.33)",
  },
  imageContainer: {
    width: '100%',
    height: 250,
    backgroundColor: '#f0f0f0',
    borderRadius: 15,
    marginBottom: 20,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {  
    width: "100%",  
    height: "100%",
  },
  title: {  
    fontSize: 22,  
    fontWeight: "bold",  
    marginBottom: 5,  
    color: "#ff7d00",
    textAlign: 'center',
  },
  subtitle: {  
    fontSize: 24,  
    color: "#fff",  
    marginBottom: 10,  
    fontWeight: "bold",
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  currentBid: {  
    fontSize: 18,  
    fontWeight: "bold",  
    color: "#ff7d00",  
    marginBottom: 10,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  maxPrice: {
  fontSize: 16,
  color: "#fff",
  marginBottom: 10,
  textAlign: 'center',
  fontStyle: 'italic',
  opacity: 0.9,
},

  bidButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "#ff7d00",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 120,
    justifyContent: 'center'
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  buttonText: {  
    color: "white",  
    fontSize: 16,  
    fontWeight: "bold"  
  },
  bidCard: {
    width: "100%",
    backgroundColor: "#f8f8f8",
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bidAmount: {  
    fontSize: 18,  
    fontWeight: "bold",  
    color: "#333"  
  },
  bidTime: {  
    fontSize: 14,  
    color: "#666"  
  },
  bidInputContainer: {  
    flexDirection: "row",  
    alignItems: "center",  
    gap: 10,  
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#2a4b6c',
    backgroundColor: '#0f2c46', // Match container background
  },
  input: {  
    flex: 1,  
    padding: 15,
    borderColor: "#ccc",  
    borderWidth: 1,  
    borderRadius: 10,
    backgroundColor: '#fff',
    fontSize: 16,
  },
  bidList: {
    width: '100%',
    flexGrow: 1, // Allow the list to take available space
  },
});
