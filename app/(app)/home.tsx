import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, ImageBackground, Pressable, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import SearchBar from '../components/searchBar';
import NotificationIcon from '../components/notificationIcon';
import { AntDesign, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { InAppMessageClickEvent, OneSignal, } from 'react-native-onesignal';
import { useUser } from '../context/userContext';
import { useTheme } from '../context/ThemeContext';
import { Avatar } from 'react-native-paper';

export default function HomeScreen() {
  const [searchText, setSearchText] = useState('');
  const router = useRouter();
  const { user, fetchUserData } = useUser();
  const { theme } = useTheme();
  const [hasCheckedPermissions, setHasCheckedPermissions] = useState(false);

  const defaultFallbackImage = "https://api.dicebear.com/7.x/micah/png?seed=zigzag";

  // 📌 Set external_user_id for OneSignal targeting
  useEffect(() => {
    if (user?.userId) {
      OneSignal.login(user.userId);
      console.log("📌 Set OneSignal external user ID:", user.userId);
    }
  }, [user?.userId]);

 useEffect(() => {
    const handleNotificationPermissions = async () => {
      if (hasCheckedPermissions) return;

      try {
        // Check current permission status using the new method
        const permissionState = await OneSignal.Notifications.getPermissionAsync();
        
        if (!permissionState) {
          console.log("Requesting notification permission...");
          const canRequest = await OneSignal.Notifications.canRequestPermission();
          
          if (canRequest) {
            const granted = await OneSignal.Notifications.requestPermission(true);
            console.log("🔔 Notification permission granted:", granted);
          } else {
            // Permission previously denied - guide user to settings
            console.warn("Cannot request permission - must enable in settings");
          }
        }
        
        setHasCheckedPermissions(true);
      } catch (err) {
        console.error("❌ Error handling notification permissions:", err);
      }
    };

    handleNotificationPermissions();
  }, [hasCheckedPermissions]);


  // Handle notification icon press
  const handleNotificationPress = async () => {
    // Check permission status before navigating
    const hasPermission = await OneSignal.Notifications.getPermissionAsync();
    
    if (hasPermission) {
      router.push('/(screen)/Home/notificationScreen');
    } else {
      Alert.alert(
        "Notifications Disabled",
        "Please enable notifications to view your alerts",
        [
          { text: "Cancel", style: "cancel" },
          { 
            text: "Enable", 
            onPress: async () => {
              const granted = await OneSignal.Notifications.requestPermission(true);
              if (granted) {
                router.push('/(screen)/Home/notificationScreen');
              }
            }
          }
        ]
      );
    }
  };

  // 📨 Handle in-app message button clicks
  useEffect(() => {
    const handleInAppMessageClick = (event: InAppMessageClickEvent) => {
      const clickName = event.result.actionId;
      if (clickName === 'open_notification_settings') {
        router.push('/(screen)/Profile/notification');
      }
    };

    OneSignal.InAppMessages.addEventListener('click', handleInAppMessageClick);
    return () => {
      OneSignal.InAppMessages.removeEventListener('click', handleInAppMessageClick);
    };
  }, [router]);

  // 👤 Fetch user profile details
  useEffect(() => {
    fetchUserData();
  }, [user?.username, user?.profilePicUrl, user?.contact]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.secondary }]}>
      {/* Header */}
      <View style={styles.header}>

        <TouchableOpacity onPress={() => router.push('/(screen)/Home/reward')}>
          <AntDesign name='gift' size={30} color="#ff7d00"/>
        </TouchableOpacity>

        <View style={{flexDirection: "row", gap: 5, justifyContent:"center", alignItems:"center"}}>
          <Text style={{fontSize:30, fontWeight:"bold"}}>SmartBid</Text>
          <MaterialIcons name='gavel' size={24} color={"#ff7d00"}/>
        </View>

        <NotificationIcon onPress={handleNotificationPress} />

      </View>

      {/* Grid Layout */}
      <View style={styles.gridContainer}>
        <View style={styles.row}>
          <Pressable
            style={({ pressed }) => [styles.gridCard, pressed && styles.pressedEffect]}
            onPress={() => router.push('/(screen)/Home/buy')}
          >
            <ImageBackground
              source={require('@/assets/images/buyProduct.png')}
              style={styles.gridCardBackground}
              imageStyle={{ borderRadius: 10 }}
            >
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)']}
                style={styles.gradientOverlay}
              >
                <Text style={styles.gridText}>Buy Products</Text>
              </LinearGradient>
            </ImageBackground>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.gridCard, pressed && styles.pressedEffect]}
            onPress={() => router.push('/(screen)/Home/sell')}
          >
            <ImageBackground
              source={require('@/assets/images/sellProduct.png')}
              style={styles.gridCardBackground}
              imageStyle={{ borderRadius: 10 }}
            >
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.6)']}
                style={styles.gradientOverlay}
              >
                <Text style={styles.gridText}>Sell Products</Text>
              </LinearGradient>
            </ImageBackground>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.columnCard, pressed && styles.pressedEffect]}
          onPress={() => router.push('/(screen)/Home/upload')}
        >
          <ImageBackground
            source={require('@/assets/images/cloudStorage.png')}
            style={styles.columnCardBackground}
            imageStyle={{ borderRadius: 10 }}
          >
            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.91)']}
              style={styles.gradientOverlay}
            >
              <Text style={styles.gridText}>Upload Product Files</Text>
            </LinearGradient>
          </ImageBackground>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.columnCard, pressed && styles.pressedEffect]}
          onPress={() => router.push('/(screen)/Home/friends')}
        >
          <ImageBackground
            source={require('@/assets/images/friends.png')}
            resizeMode='contain'
            style={styles.columnCardBackground}
            imageStyle={{ borderRadius: 10 }}
          >
            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.91)']}
              style={styles.gradientOverlay}
            >
              <Text style={styles.gridText}>Invite Friends To Join</Text>
            </LinearGradient>
          </ImageBackground>
        </Pressable>
      </View>

      {/* Chatbot Button */}
      {/* <TouchableOpacity onPress={() => router.push('/(screen)/Home/assistant')} style={styles.chatBot}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Ionicons name="chatbubble-ellipses-outline" size={24} color="#fff" />
          <Text style={{ fontSize: 12, color: "#fff", textAlign: "center", fontWeight: "bold" }}>
            DomiChat AI
          </Text>
        </View>
      </TouchableOpacity> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 50,
    position: "relative"
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:"space-between"
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 20,
  },
  gridContainer: {
    gap: 20,
    alignContent: "center",
    marginTop: 24
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  gridCard: {
    flex: 1,
    height: 150,
    borderRadius: 10,
    overflow: 'hidden',
  },
  gridCardBackground: {
    flex: 1,
  },
  columnCard: {
    marginTop: 10,
    height: 160,
    borderRadius: 10,
    overflow: 'hidden',
  },
  columnCardBackground: {
    flex: 1,
  },
  gradientOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 15,
    borderRadius: 10,
  },
  gridText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
  },
  chatBot: {
    backgroundColor: "#ff7d00",
    position: "absolute",
    width: 130,
    height: 50,
    padding: 12,
    right: 20,
    bottom: 30,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  pressedEffect: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  }
});
