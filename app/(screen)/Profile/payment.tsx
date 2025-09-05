import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, ToastAndroid, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppButton from '@/app/components/button';
import Collapsible from 'react-native-collapsible';
import {useAuth}from '@clerk/clerk-expo';

type CardDetails = {
  cardName: string;
  cardNumber: string;
  expiryDate: string;
  bankName: string;
  accountNumber: string;
  cvv?: string;
};

type MomoDetails = {
  momoName: string;
  momoNumber: string;
  momoProvider: string;
};

type PaymentMethod = {
  id?: string;
  type: 'card' | 'momo';
  cardDetails?: CardDetails;
  momoDetails?: MomoDetails;
  createdAt?: string;
  updatedAt?: string;
};

const API_BASE_URL = "https://lpwqrdaa24.execute-api.us-west-2.amazonaws.com/devpm/payment-method";

export default function PaymentMethodSetup() {
  const {getToken} = useAuth()
  // Form fields
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [momoName, setMomoName] = useState('');
  const [momoNumber, setMomoNumber] = useState('');
  const [momoProvider, setMomoProvider] = useState('');

  // Saved payment method state
  const [savedMethod, setSavedMethod] = useState<PaymentMethod | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchPaymentMethod();
  }, []);

  const fetchPaymentMethod = async () => {
    try {
      setIsLoading(true);
      const token = await getToken();
      const response = await fetch(API_BASE_URL, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data: PaymentMethod = await response.json();
        setSavedMethod(data);
      } else if (response.status !== 404) {
        throw new Error('Failed to fetch payment method');
      }
    } catch (error) {
      showError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpanded = async () => {
    const newVal = !expanded;
    setExpanded(newVal);
    await AsyncStorage.setItem('paymentExpanded', newVal.toString());
  };

  const handleSave = async () => {
    try {
      setIsLoading(true);
      let methodData: PaymentMethod;

      if (cardNumber) {
        methodData = {
          type: 'card',
          cardDetails: {
            cardName,
            cardNumber,
            expiryDate,
            bankName,
            accountNumber,
            cvv
          }
        };
      } else if (momoNumber) {
        methodData = {
          type: 'momo',
          momoDetails: {
            momoName,
            momoNumber,
            momoProvider
          }
        };
      } else {
        throw new Error('Please fill in either card or mobile money details');
      }

      const token = await getToken();
      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(methodData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save payment method');
      }

      const savedData: PaymentMethod = await response.json();
      setSavedMethod(savedData);
      showToast('Payment method saved successfully');
      
      // Clear form fields
      setCardName('');
      setCardNumber('');
      setExpiryDate('');
      setCvv('');
      setBankName('');
      setAccountNumber('');
      setMomoName('');
      setMomoNumber('');
      setMomoProvider('');
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to save payment method');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsLoading(true);
      const token = await getToken();
      const response = await fetch(API_BASE_URL, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete payment method');
      }

      setSavedMethod(null);
      await AsyncStorage.removeItem('paymentExpanded');
      setExpanded(false);
      showToast('Payment method deleted successfully');
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to delete payment method');
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert(message);
    }
  };

  const showError = (message: string) => {
    console.error(message);
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.LONG);
    } else {
      Alert.alert('Error', message);
    }
  };

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.container}>
        <Text style={styles.header}>
          You can setup only one method at a time. If you want to change your payment method, delete the old one and setup a new one.
        </Text>

        {/* Saved Method Summary */}
        {savedMethod && (
          <View style={styles.summaryContainer}>
            <TouchableOpacity onPress={toggleExpanded} style={styles.summaryHeader}>
              <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color="#333" />
              <Text style={styles.summaryTitle}>Saved Payment Method</Text>
            </TouchableOpacity>

            <Collapsible collapsed={!expanded}>
              <View style={styles.summaryContent}>
                {savedMethod.cardDetails ? (
                  <>
                    <Text>Cardholder: {savedMethod.cardDetails.cardName}</Text>
                    <Text>Card Number: **** **** **** {savedMethod.cardDetails.cardNumber?.slice(-4)}</Text>
                    <Text>Expiry: {savedMethod.cardDetails.expiryDate}</Text>
                    <Text>Bank: {savedMethod.cardDetails.bankName}</Text>
                    <Text>Account #: {savedMethod.cardDetails.accountNumber}</Text>
                  </>
                ) : savedMethod.momoDetails ? (
                  <>
                    <Text>Name: {savedMethod.momoDetails.momoName}</Text>
                    <Text>Number: {savedMethod.momoDetails.momoNumber}</Text>
                    <Text>Provider: {savedMethod.momoDetails.momoProvider}</Text>
                  </>
                ) : null}
                <TouchableOpacity 
                  style={styles.deleteButton} 
                  onPress={handleDelete}
                  disabled={isLoading}
                >
                  <Text style={styles.deleteText}>
                    {isLoading ? 'Deleting...' : 'Delete'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Collapsible>
          </View>
        )}

        {/* Form only shows if no saved method */}
        {!savedMethod && (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="card-outline" size={20} color="#000" />
                <Text style={styles.sectionTitle}>Card / Bank Details</Text>
              </View>
              <TextInput 
                style={styles.input} 
                placeholder="Cardholder Name" 
                placeholderTextColor="#999" 
                value={cardName} 
                onChangeText={setCardName} 
              />
              <TextInput 
                style={styles.input} 
                placeholder="Card Number" 
                placeholderTextColor="#999" 
                keyboardType="numeric" 
                value={cardNumber} 
                onChangeText={setCardNumber} 
              />
              <View style={styles.row}>
                <TextInput 
                  style={[styles.input, { flex: 1, marginRight: 8 }]} 
                  placeholder="MM/YY" 
                  placeholderTextColor="#999" 
                  value={expiryDate} 
                  onChangeText={setExpiryDate} 
                />
                <TextInput 
                  style={[styles.input, { flex: 1, marginLeft: 8 }]} 
                  placeholder="CVV" 
                  placeholderTextColor="#999" 
                  secureTextEntry 
                  keyboardType="numeric" 
                  value={cvv} 
                  onChangeText={setCvv} 
                />
              </View>
              <TextInput 
                style={styles.input} 
                placeholder="Bank Name" 
                placeholderTextColor="#999" 
                value={bankName} 
                onChangeText={setBankName} 
              />
              <TextInput 
                style={styles.input} 
                placeholder="Account Number" 
                placeholderTextColor="#999" 
                keyboardType="numeric" 
                value={accountNumber} 
                onChangeText={setAccountNumber} 
              />
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="phone-portrait-outline" size={20} color="#000" />
                <Text style={styles.sectionTitle}>Mobile Money</Text>
              </View>
              <TextInput 
                style={styles.input} 
                placeholder="Full Name" 
                placeholderTextColor="#999" 
                value={momoName} 
                onChangeText={setMomoName} 
              />
              <TextInput 
                style={styles.input} 
                placeholder="Mobile Money Number" 
                placeholderTextColor="#999" 
                keyboardType="phone-pad" 
                value={momoNumber} 
                onChangeText={setMomoNumber} 
              />
              <TextInput 
                style={styles.input} 
                placeholder="Network Provider" 
                placeholderTextColor="#999" 
                value={momoProvider} 
                onChangeText={setMomoProvider} 
              />
            </View>

            <AppButton 
              label={isLoading ? 'Saving...' : 'Save Payment Method'} 
              onPress={handleSave} 
              disabled={isLoading}
            />
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e8f1fa', padding: 16 },
  header: {
    fontSize: 16,
    marginBottom: 16,
    color: "#999",
    textAlign: "center",
    letterSpacing: 1
  },
  section: {
    backgroundColor: '#cae9ff',
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
    borderColor: "#000",
    borderWidth: 0.2,
    shadowColor: 'black',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginLeft: 8, color: '#333' },
  input: {
    backgroundColor: '#e8f1fa',
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 10,
    borderColor: "#000",
    borderWidth: 0.7
  },
  row: { flexDirection: 'row' },
  summaryContainer: {
    backgroundColor: '#cae9ff',
    borderColor: "black",
    borderWidth: 0.2,
    padding: 16,
    borderRadius: 10,
    marginBottom: 20
  },
  summaryHeader: { flexDirection: 'row', alignItems: 'center' },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', marginLeft: 8, color: '#333' },
  summaryContent: { marginTop: 10 },
  deleteButton: { 
    marginTop: 10, 
    backgroundColor: 'red', 
    padding: 8, 
    borderRadius: 6,
    opacity: 1
  },
  deleteButtonDisabled: {
    opacity: 0.5
  },
  deleteText: { color: '#fff', fontWeight: 'bold', textAlign: 'center' }
});