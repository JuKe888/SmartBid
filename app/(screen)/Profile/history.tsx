import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';

const Tab = createMaterialTopTabNavigator();

const ordersData = [
  {
    id: '1',
    type: 'Purchase',
    title: 'Vintage Camera',
    price: '$120',
    status: 'Delivered',
    date: 'May 15, 2023',
    image: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f',
  },
  {
    id: '2',
    type: 'Purchase',
    title: 'Leather Wallet',
    price: '$45',
    status: 'Shipped',
    date: 'June 2, 2023',
    image: 'https://images.unsplash.com/photo-1591561954555-607968c989ab',
  },
  {
    id: '3',
    type: 'Return',
    title: 'Wireless Headphones',
    price: '$89',
    status: 'Refunded',
    date: 'April 28, 2023',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
  },
];

// Dummy data for listings
const listingsData = [
  {
    id: '1',
    title: 'Antique Chair',
    price: '$250',
    status: 'Sold',
    date: 'May 10, 2023',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc',
  },
  {
    id: '2',
    title: 'Smart Watch',
    price: '$199',
    status: 'Active',
    date: 'June 5, 2023',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30',
  },
  {
    id: '3',
    title: 'Designer Handbag',
    price: '$350',
    status: 'Expired',
    date: 'April 15, 2023',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea',
  },
];

// Dummy data for biddings
const biddingsData = [
  {
    id: '1',
    title: 'Rare Coin Collection',
    myBid: '$180',
    currentBid: '$200',
    status: 'Outbid',
    date: 'May 22, 2023',
    image: 'https://images.unsplash.com/photo-1579963333765-b4129b3250fc',
  },
  {
    id: '2',
    title: 'Vinyl Record Set',
    myBid: '$75',
    currentBid: '$75',
    status: 'Winning',
    date: 'June 8, 2023',
    image: 'https://images.unsplash.com/photo-1572635148818-ef6fd45eb394',
  },
  {
    id: '3',
    title: 'Sports Memorabilia',
    myBid: '$300',
    currentBid: '$320',
    status: 'Lost',
    date: 'April 30, 2023',
    image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b',
  },
];

// Order History Component
const OrdersHistory = () => {
  return (
    <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
      <FlatList
        data={ordersData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.itemContainer}>
            <Image source={{ uri: item.image }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemPrice}>{item.price}</Text>
              <View style={styles.itemStatusRow}>
                <Text style={[styles.itemStatus, 
                  item.status === 'Delivered' ? styles.statusSuccess : 
                  item.status === 'Shipped' ? styles.statusWarning : 
                  styles.statusDanger]}>
                  {item.status}
                </Text>
                <Text style={styles.itemDate}>{item.date}</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#6c757d" />
          </View>
        )}
      />
    </LinearGradient>
  );
};

// Listings History Component
const ListingsHistory = () => {
  return (
    <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
      <FlatList
        data={listingsData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.itemContainer}>
            <Image source={{ uri: item.image }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemPrice}>{item.price}</Text>
              <View style={styles.itemStatusRow}>
                <Text style={[styles.itemStatus, 
                  item.status === 'Sold' ? styles.statusSuccess : 
                  item.status === 'Active' ? styles.statusWarning : 
                  styles.statusDanger]}>
                  {item.status}
                </Text>
                <Text style={styles.itemDate}>{item.date}</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#6c757d" />
          </View>
        )}
      />
    </LinearGradient>
  );
};

// Biddings History Component
const BiddingsHistory = () => {
  return (
    <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
      <FlatList
        data={biddingsData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.itemContainer}>
            <Image source={{ uri: item.image }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <View style={styles.bidRow}>
                <Text style={styles.bidLabel}>Your bid:</Text>
                <Text style={styles.bidValue}>{item.myBid}</Text>
              </View>
              <View style={styles.bidRow}>
                <Text style={styles.bidLabel}>Current bid:</Text>
                <Text style={styles.bidValue}>{item.currentBid}</Text>
              </View>
              <View style={styles.itemStatusRow}>
                <Text style={[styles.itemStatus, 
                  item.status === 'Winning' ? styles.statusSuccess : 
                  item.status === 'Outbid' ? styles.statusWarning : 
                  styles.statusDanger]}>
                  {item.status}
                </Text>
                <Text style={styles.itemDate}>{item.date}</Text>
              </View>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#6c757d" />
          </View>
        )}
      />
    </LinearGradient>
  );
};

// Main History Screen
const HistoryScreen = () => {
  return (
    <View style={styles.container} >
            
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#ff7d00',
          tabBarInactiveTintColor: '#6c757d',
          tabBarIndicatorStyle: { backgroundColor: '#ff7d00' },
          tabBarLabelStyle: { fontWeight: 'bold', textTransform: 'none' },
          tabBarStyle: { backgroundColor: '#001524' },
        }}
      >
        <Tab.Screen 
          name="Orders" 
          component={OrdersHistory}
          options={{
            tabBarIcon: ({ color }) => (
              <FontAwesome name="shopping-bag" size={20} color={color} />
            ),
          }}
        />
        <Tab.Screen 
          name="Listings" 
          component={ListingsHistory}
          options={{
            tabBarIcon: ({ color }) => (
              <Ionicons name="list" size={22} color={color} />
            ),
          }}
        />
        <Tab.Screen 
          name="Biddings" 
          component={BiddingsHistory}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="gavel" size={22} color={color} />
            ),
          }}
        />
      </Tab.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flex: 1,
    padding: 16,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "#0A2D46",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemDetails: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ff7d00',
    marginBottom: 4,
  },
  bidRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  bidLabel: {
    fontSize: 13,
    color: '#6c757d',
    marginRight: 6,
  },
  bidValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ff7d00',
  },
  itemStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  itemStatus: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusSuccess: {
    backgroundColor: 'rgba(40, 167, 69, 0.2)',
    color: '#28a745',
  },
  statusWarning: {
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
    color: '#ffc107',
  },
  statusDanger: {
    backgroundColor: 'rgba(220, 53, 69, 0.2)',
    color: '#dc3545',
  },
  itemDate: {
    fontSize: 12,
    color: "#D1E8FF",
  },
});

export default HistoryScreen;