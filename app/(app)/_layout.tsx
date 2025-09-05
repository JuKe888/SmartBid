import { AntDesign, FontAwesome5, MaterialIcons, Entypo } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { ProductProvider } from "../context/ProductContext"; // ✅ import the provider
import BiddingScreen from "./bidding";
import CartScreen from "./cart";
import HomeScreen from "./home";
import ProfileScreen from "./profile";

const Tab = createBottomTabNavigator();

export default function AppLayout() {
  return (
    <ProductProvider>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#e8f1fa",
            borderTopWidth: 1,
            elevation: 0,
            shadowOpacity: 0,
            paddingBottom: Platform.OS === 'android' ? 10 : 10,
            height: Platform.OS === 'android' ? 70 : 80,
          },
          tabBarActiveTintColor: "#FF7D00",
          tabBarInactiveTintColor: "#000",
          tabBarItemStyle: {
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          },
        }}
      >
        <Tab.Screen
          name="home"
          component={HomeScreen}
          options={{
            tabBarLabel: ({ focused }) => (
              <View style={[styles.labelContainer, focused && styles.focusedLabel]}>
                <Text style={[styles.labelText, focused && styles.focusedLabelText]}>Home</Text>
              </View>
            ),
            tabBarIcon: ({ color, size, focused }) => (
              <AntDesign name="home" size={size} color={focused ? "#FF7D00" : color} />
            ),
          }}
        />
        <Tab.Screen
          name="biddings"
          component={BiddingScreen}
          options={{
            tabBarLabel: ({ focused }) => (
              <View style={[styles.labelContainer, focused && styles.focusedLabel]}>
                <Text style={[styles.labelText, focused && styles.focusedLabelText]}>Biddings</Text>
              </View>
            ),
            tabBarIcon: ({ color, size, focused }) => (
              <MaterialIcons name="gavel" size={size} color={focused ? "#FF7D00" : color} />
            ),
          }}
        />
        <Tab.Screen
          name="cart"
          component={CartScreen}
          options={{
            tabBarLabel: ({ focused }) => (
              <View style={[styles.labelContainer, focused && styles.focusedLabel]}>
                <Text style={[styles.labelText, focused && styles.focusedLabelText]}>Cart</Text>
              </View>
            ),
            tabBarIcon: ({ color, size, focused }) => (
              <AntDesign name="shoppingcart" size={size} color={focused ? "#FF7D00" : color} />
            ),
          }}
        />
        <Tab.Screen
          name="profile"
          component={ProfileScreen}
          options={{
            tabBarLabel: ({ focused }) => (
              <View style={[styles.labelContainer, focused && styles.focusedLabel]}>
                <Text style={[styles.labelText, focused && styles.focusedLabelText]}>Profile</Text>
              </View>
            ),
            tabBarIcon: ({ color, size, focused }) => (
              <AntDesign name="user" size={size} color={focused ? "#FF7D00" : color} />
            ),
          }}
        />
      </Tab.Navigator>
    </ProductProvider>
  );
}


const styles = StyleSheet.create({
  labelContainer: {
    borderColor: "#000",
    borderWidth: 0.2,
    // backgroundColor: "#000",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginTop: 5,
  },
  focusedLabel: {
    backgroundColor: "#FF7D00",
  },
  labelText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#000",
  },
  focusedLabelText: {
    color: "#fff",
  }
});
