import React, { useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity, Pressable } from "react-native";
import { Avatar, Card, Title, Text, List, Switch, Button, Divider } from "react-native-paper";
import { AntDesign, EvilIcons, Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";
import { useUser } from "@/app/context/userContext";
import AppButton from "@/app/components/button";
import { LinearGradient } from "expo-linear-gradient";
import NotificationIcon from "../components/notificationIcon";
import { useTheme } from "../context/ThemeContext";
import { darkTheme } from "../utils/theme";


export default function ProfileScreen( ) {
  const router = useRouter();
  const {signOut} = useAuth();
  const { user, isLoading, fetchUserData } = useUser();
  const [loading, setLoading] = useState()
  const {theme, toggleTheme} = useTheme()

  // const { name, profileImage } = useUser();
  const defaultFallbackImage = "https://api.dicebear.com/7.x/micah/png?seed=zigzag";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={{flex:1, backgroundColor: theme.colors.secondary}}>
        {/* Top section */}
        <View style={{padding: 20}}>
          {/* Profile Header */}
          <View style={styles.profileHeader}>
          <Avatar.Image size={100} source={{ uri: user?.profilePicUrl || defaultFallbackImage }} />
            <Title style={[styles.username, {color: theme.colors.Title}]}>{user?.username || "Guest"}</Title>
            <Text style={{ fontSize: 14, color: theme.colors.text}}>{user?.contact || "no contact added"}</Text>
          </View>
        </View>
      
        {/* Footer section */}
        <View style={styles.footer}>
            {/* Profile Settings */}
            <Card style={[styles.card, {backgroundColor: theme.colors.card}]}>
              <Pressable onPress={()=> router.push("/(screen)/Profile/editProfile")}>
                <List.Item 
                title="Edit Profile" 
                titleStyle={{color: theme.colors.Title}}
                left={() => <Ionicons name="person-circle-outline" size={24} color="#ff7d00"/>} 
                right={() => <AntDesign name="right" size={24} color="#999" />}
                />
              </Pressable>

              <Divider style={{ backgroundColor: theme.colors.divider}}/>

              <Pressable  onPress={()=> {console.log('pressed edit'); router.push("/(screen)/Profile/changePassword")}}>
                <List.Item
                title="Change Password" 
                titleStyle={{color: theme.colors.Title}}
                left={() => <Ionicons name="key-outline" size={24} color="#ff7d00"/>}
                right={() => <AntDesign name="right" size={24} color="#999" />}
                />
                </Pressable>

              <Divider style={{ backgroundColor: theme.colors.divider}}/>

                <Pressable  onPress={()=> {console.log('pressed edit'); router.push("/(screen)/Profile/notification")}}>
              <List.Item 
              title="Notification Settings"
              titleStyle={{color: theme.colors.Title}}
              left={() => <Ionicons name="notifications-outline" size={24} color="#ff7d00"/>}
              right={() => <AntDesign name="right" size={24} color="#999" />} 
              />
              </Pressable>
              <Divider style={{ backgroundColor: theme.colors.divider}}/>

                <Pressable  onPress={()=> {console.log('pressed edit'); router.push("/(screen)/Profile/payment")}}>
              <List.Item 
              title="Payment Methods" 
              titleStyle={{color: theme.colors.Title}}
              left={() => <Ionicons name="wallet-outline" size={24} color="#ff7d00"/>}
              right={() => <AntDesign name="right" size={24} color="#999" />} 
              />
              </Pressable>

               <Divider style={{ backgroundColor: theme.colors.divider}}/>

              <Pressable  onPress={()=> {console.log('pressed edit'); router.push("/(screen)/Profile/deleteAccount")}}>
              <List.Item 
              title="Account Deletion" 
              titleStyle={{color: theme.colors.Title}}
              left={() => <Feather name="trash-2" size={24} color="#ff7d00"/>}
              right={() => <AntDesign name="right" size={24} color="#999" />} 
              />
              </Pressable>

            </Card>

            {/* Dark Mode Toggle
            <Card style={[styles.card, {backgroundColor: theme.colors.card}]}>
              <View style={styles.themeCard}>
                  <View style={styles.themeCardLeft}>
                  <Ionicons name="moon-outline" size={24} color="#ff7d00" />
                  <Title style={{fontSize: 16, color: theme.colors.Title}}>Dark Mode</Title>
                  </View>

                  <Switch 
                  value={theme === darkTheme} 
                  onValueChange={toggleTheme}
                  trackColor={{ false: "#ddd", true: "#444"}}
                  thumbColor={theme === darkTheme ? "#fff" : "#000"}
                  /> 
              </View>
              
            </Card> */}

            {/* Logout Button*/}
            <AppButton label="Logout" onPress={ async () => { await signOut(); router.replace("/(auth)/sign-in")}} loading={loading}/>

        </View>
        </View>
      
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flexGrow:1, },
  profileHeader: { 
    alignItems: "center", 
    marginBottom: 20,
  },
  username: { 
    fontSize: 28, 
    fontWeight: "bold", 
    marginTop: 14, 
    marginBottom: 4,
  },
  footer: {
    flex: 1,
    padding: 20,
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
    marginTop: -70,
    width: "100%",
  },
  card: { 
    marginVertical: 60, 
    padding: 10, 
    borderRadius: 16,
    borderWidth: 0.2,
    borderColor: "black"
   },
  themeCard: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  themeCardLeft:{
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
});
