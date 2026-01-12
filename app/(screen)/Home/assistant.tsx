import { FontAwesome, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

// Create tab navigator
const Tab = createMaterialTopTabNavigator();

const OrderAssistant = () => {
    const [text, setText] = useState('');
    const [messages, setMessages] = useState<Array<{text: string, isUser: boolean}>>([]);
    const [hasStartedChat, setHasStartedChat] = useState(false);

    const handleSend = () => {
        if (text.trim() === '') return;
        
        // Add user message
        setMessages(prev => [...prev, {text, isUser: true}]);
        
        // Simulate AI response after a delay
        setTimeout(() => {
            setMessages(prev => [...prev, {
                text: "Thanks for your question about orders! I'll help you with that.",
                isUser: false
            }]);
        }, 1000);
        
        setText('');
        setHasStartedChat(true);
    };

    return (
        <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.contentContainer}
                keyboardVerticalOffset={80}
            >
                {!hasStartedChat ? (
                    <View style={styles.illustrationContainer}>
                        <Image 
                            source={require('@/assets/images/orderChat.png')} 
                            resizeMode="contain" 
                            style={styles.illustration}
                        />
                        <Text style={styles.descriptionText}>
                            Do you have any questions about orders? I'm here to help!
                        </Text>
                    </View>
                ) : (
                    <ScrollView 
                        style={styles.chatContainer}
                        contentContainerStyle={styles.chatContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {messages.map((msg, index) => (
                            <View 
                                key={index} 
                                style={[
                                    styles.messageBubble,
                                    msg.isUser ? styles.userMessage : styles.aiMessage
                                ]}
                            >
                                <Text style={styles.messageText}>
                                    {msg.text}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                )}
                
                <View style={styles.inputContainer}>
                    <TextInput 
                        value={text} 
                        onChangeText={setText}
                        placeholder="Type your message..."
                        placeholderTextColor="#999"
                        style={styles.inputField}
                        multiline
                    />
                    <TouchableOpacity 
                        style={styles.sendButton}
                        onPress={handleSend}
                        disabled={text.trim() === ''}
                    >
                        <Ionicons 
                            name="send" 
                            size={20} 
                            color={text.trim() === '' ? "#6c757d" : "#001524"} 
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const ListingAssistant = () => {
    const [text, setText] = useState('');
    const [messages, setMessages] = useState<Array<{text: string, isUser: boolean}>>([]);
    const [hasStartedChat, setHasStartedChat] = useState(false);

    const handleSend = () => {
        if (text.trim() === '') return;
        
        setMessages(prev => [...prev, {text, isUser: true}]);
        
        setTimeout(() => {
            setMessages(prev => [...prev, {
                text: "I can help you with product listings! What do you need to know?",
                isUser: false
            }]);
        }, 1000);
        
        setText('');
        setHasStartedChat(true);
    };

    return (
        <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.contentContainer}
                keyboardVerticalOffset={80}
            >
                {!hasStartedChat ? (
                    <View style={styles.illustrationContainer}>
                        <Image 
                            source={require('@/assets/images/listingChat.png')} 
                            resizeMode="contain" 
                            style={styles.illustration}
                        />
                        <Text style={styles.descriptionText}>
                            Need help with product listings? Ask me anything!
                        </Text>
                    </View>
                ) : (
                    <ScrollView 
                        style={styles.chatContainer}
                        contentContainerStyle={styles.chatContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {messages.map((msg, index) => (
                            <View 
                                key={index} 
                                style={[
                                    styles.messageBubble,
                                    msg.isUser ? styles.userMessage : styles.aiMessage
                                ]}
                            >
                                <Text style={styles.messageText}>
                                    {msg.text}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                )}

                <View style={styles.inputContainer}>
                    <TextInput 
                        value={text} 
                        onChangeText={setText}
                        placeholder="Type your message..."
                        placeholderTextColor="#999"
                        style={styles.inputField}
                        multiline
                    />
                    <TouchableOpacity 
                        style={styles.sendButton}
                        onPress={handleSend}
                        disabled={text.trim() === ''}
                    >
                        <Ionicons 
                            name="send" 
                            size={20} 
                            color={text.trim() === '' ? "#6c757d" : "#001524"} 
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const BiddingAssistant = () => {
    const [text, setText] = useState('');
    const [messages, setMessages] = useState<Array<{text: string, isUser: boolean}>>([]);
    const [hasStartedChat, setHasStartedChat] = useState(false);

    const handleSend = () => {
        if (text.trim() === '') return;
        
        setMessages(prev => [...prev, {text, isUser: true}]);
        
        setTimeout(() => {
            setMessages(prev => [...prev, {
                text: "Bidding can be tricky! Let me explain how it works...",
                isUser: false
            }]);
        }, 1000);
        
        setText('');
        setHasStartedChat(true);
    };

    return (
        <LinearGradient style={styles.tabContainer} colors={['#001524', '#103957']}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.contentContainer}
                keyboardVerticalOffset={80}
            >
                {!hasStartedChat ? (
                    <View style={styles.illustrationContainer}>
                        <Image 
                            source={require('@/assets/images/onboardingScreen2.png')} 
                            resizeMode="contain" 
                            style={styles.illustration}
                        />
                        <Text style={styles.descriptionText}>
                            Confused about bidding? Let me guide you through it!
                        </Text>
                    </View>
                ) : (
                    <ScrollView 
                        style={styles.chatContainer}
                        contentContainerStyle={styles.chatContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {messages.map((msg, index) => (
                            <View 
                                key={index} 
                                style={[
                                    styles.messageBubble,
                                    msg.isUser ? styles.userMessage : styles.aiMessage
                                ]}
                            >
                                <Text style={styles.messageText}>
                                    {msg.text}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                )}

                <View style={styles.inputContainer}>
                    <TextInput 
                        value={text} 
                        onChangeText={setText}
                        placeholder="Type your message..."
                        placeholderTextColor="#999"
                        style={styles.inputField}
                        multiline
                    />
                    <TouchableOpacity 
                        style={styles.sendButton}
                        onPress={handleSend}
                        disabled={text.trim() === ''}
                    >
                        <Ionicons 
                            name="send" 
                            size={20} 
                            color={text.trim() === '' ? "#6c757d" : "#001524"} 
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

// Main Assistant Screen
const Assistant = () => {
  return (
    <View style={styles.container}>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#ff7d00',
          tabBarInactiveTintColor: '#6c757d',
          tabBarIndicatorStyle: { 
            backgroundColor: '#ff7d00',
            height: 3,
          },
          tabBarLabelStyle: { 
            fontWeight: 'bold', 
            textTransform: 'none',
            fontSize: 14,
          },
          tabBarStyle: { 
            backgroundColor: '#001524',
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarItemStyle: {
            flexDirection: 'row',
          },
        }}
      >
        <Tab.Screen 
          name="Orders" 
          component={OrderAssistant}
          options={{
            tabBarIcon: ({ color,size }: { color: string; size: number }) => (
              <FontAwesome name="shopping-bag" size={18} color={color} style={styles.tabIcon}/>
            ),
          }}
        />
        <Tab.Screen 
          name="Listings" 
          component={ListingAssistant}
          options={{
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <Ionicons name="list" size={20} color={color} style={styles.tabIcon}/>
            ),
          }}
        />
        <Tab.Screen 
          name="Biddings" 
          component={BiddingAssistant}
          options={{
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <MaterialIcons name="gavel" size={20} color={color} style={styles.tabIcon}/>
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
    backgroundColor: '#001524',
  },
  tabContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  chatContainer: {
    flex: 1,
    marginBottom: 10,
  },
  chatContent: {
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  illustration: {
    width: 220,
    height: 220,
    marginBottom: 30,
  },
  descriptionText: {
    textAlign: "center", 
    fontSize: 16,
    color: "#D1E8FF",
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  inputContainer: {
    flexDirection: "row", 
    alignItems: "flex-end", 
    gap: 10,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  inputField: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 12,
    maxHeight: 120,
    fontSize: 16,
    color: '#001524',
    textAlignVertical: 'top',
  },
  sendButton: {
    backgroundColor: "#ff7d00",
    padding: 12,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    aspectRatio: 1,
    marginBottom: 5,
  },
  tabIcon: {
    marginRight: 5,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#ff7d00',
    borderBottomRightRadius: 2,
  },
  aiMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a3a5a',
    borderBottomLeftRadius: 2,
  },
  messageText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 22,
  },
});

export default Assistant;