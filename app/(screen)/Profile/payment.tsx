import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  ScrollView, 
  TouchableOpacity, 
  ToastAndroid, 
  Platform, 
  KeyboardAvoidingView, 
  Alert, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '@/app/components/button';
import Collapsible from 'react-native-collapsible';
import { useAuth } from '@clerk/clerk-expo';
import { Toast } from '@/app/components/toast';

type CardDetails = {
  cardName: string;
  cardNumber: string;
  expiryDate: string;
  bankName: string;
  accountNumber: string;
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
  const { getToken } = useAuth();
  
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

  // UI state
  const [savedMethod, setSavedMethod] = useState<PaymentMethod | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'card' | 'momo'>('card');
  const [refreshing, setRefreshing] = useState(false);
  const [useMockData, setUseMockData] = useState(false);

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
    fetchPaymentMethod();
  }, []);

  const fetchPaymentMethod = async () => {
    try {
      setIsFetching(true);
      setFetchError(null);
      
      // For development: uncomment next line to force mock data
      // throw new Error('Simulated server error');
      
      const token = await getToken();
      
      if (!token) {
        throw new Error('Authentication token not available');
      }

      const response = await fetch(API_BASE_URL, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
      });
      
      console.log('API Response status:', response.status);
      
      if (response.ok) {
        const data: PaymentMethod = await response.json();
        setSavedMethod(data);
        setUseMockData(false);
      } else if (response.status === 404) {
        // No payment method found - this is normal
        setSavedMethod(null);
        setUseMockData(false);
      } else {
        // Server error - fall back to mock data for demo
        console.warn('Server error, using mock data for demonstration');
        setSavedMethod // Use first mock item
        setUseMockData(true);
        setFetchError('Server temporarily unavailable. Showing demo data.');
      }
    } catch (error) {
      console.warn('API connection failed, using mock data:', error);
      // Fall back to mock data for demonstration
      setSavedMethod; // Use first mock item
      setUseMockData(true);
      setFetchError('Cannot connect to server. Showing demo data.');
    } finally {
      setIsFetching(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPaymentMethod();
  };

  const handleSave = async () => {
    if (useMockData) {
      // Simulate success for demo purposes
      showToast('Payment method would be saved (demo mode)');
      
      // Create mock saved method based on form data
      const mockMethod: PaymentMethod = activeTab === 'card' ? {
        type: 'card',
        cardDetails: {
          cardName: cardName || 'Demo User',
          cardNumber: '•••• •••• •••• ' + (cardNumber.slice(-4) || '1234'),
          expiryDate: expiryDate || '12/25',
          bankName: bankName || 'Demo Bank',
          accountNumber: '•••• ' + (accountNumber.slice(-4) || '5678')
        }
      } : {
        type: 'momo',
        momoDetails: {
          momoName: momoName || 'Demo User',
          momoNumber: momoNumber || '+1234567890',
          momoProvider: momoProvider || 'Demo Provider'
        }
      };
      
      setSavedMethod(mockMethod);
      clearForm();
      return;
    }

    try {
      setIsLoading(true);
      let methodData: any = { type: activeTab };

      if (activeTab === 'card') {
        if (!cardName || !cardNumber || !expiryDate || !bankName || !accountNumber) {
          throw new Error('Please fill all required card details');
        }
        methodData = {
          type: 'card',
          cardName,
          cardNumber,
          expiryDate,
          bankName,
          accountNumber,
          ...(cvv && { cvv })
        };
      } else {
        if (!momoName || !momoNumber || !momoProvider) {
          throw new Error('Please fill all required mobile money details');
        }
        methodData = {
          type: 'momo',
          momoName,
          momoNumber,
          momoProvider
        };
      }

      const token = await getToken();
      if (!token) {
        throw new Error('Authentication token not available');
      }

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(methodData)
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.error || 'Failed to save payment method');
      }

      setSavedMethod(responseData.paymentMethod || responseData);
      showToast('Payment method saved successfully', "success");
      clearForm();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save payment method';
      showToast(errorMessage, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {

    try {
      setIsLoading(true);
      const token = await getToken();
      
      if (!token) {
        throw new Error('Authentication token not available');
      }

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
      setExpanded(false);
      showToast('Payment method deleted successfully', "success");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete payment method';
      showToast(errorMessage, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const clearForm = () => {
    setCardName('');
    setCardNumber('');
    setExpiryDate('');
    setCvv('');
    setBankName('');
    setAccountNumber('');
    setMomoName('');
    setMomoNumber('');
    setMomoProvider('');
  };

  // Loading state
  if (isFetching && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Connecting to payment service...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView 
        style={styles.container} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
            tintColor={'#007AFF'}
          />
        }
      >
        
        {/* Header */}
          <Text style={styles.headerSubtitle}>
            {savedMethod 
              ? "Your current payment method for receiving funds" 
              : "Set up your payment method to receive payments"
            }
          </Text>
  

        {/* Server Status Banner */}
        {fetchError && (
          <View style={styles.warningBanner}>
            <Ionicons name="warning-outline" size={20} color="#8B5A2B" />
            <Text style={styles.warningText}>{fetchError}</Text>
            <TouchableOpacity onPress={onRefresh} style={styles.retryIcon}>
              <Ionicons name="refresh" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Saved Payment Method */}
        {savedMethod && (
          <View style={styles.savedMethodContainer}>
            <View style={styles.savedMethodHeader}>
              <Ionicons 
                name={savedMethod.type === 'card' ? "card-outline" : "phone-portrait-outline"} 
                size={24} 
                color="#007AFF" 
              />
              <Text style={styles.savedMethodTitle}>
                {savedMethod.type === 'card' ? 'Card Payment' : 'Mobile Money'}
              </Text>
              <TouchableOpacity onPress={() => setExpanded(!expanded)} style={styles.expandButton}>
                <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color="#666" />
              </TouchableOpacity>
            </View>

            <Collapsible collapsed={!expanded}>
              <View style={styles.savedMethodContent}>
                {savedMethod.cardDetails ? (
                  <>
                    <View style={styles.detailRow}>
                      <Ionicons name="person-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.cardDetails.cardName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="card-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.cardDetails.cardNumber}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="calendar-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>Expires {savedMethod.cardDetails.expiryDate}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="business-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.cardDetails.bankName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="key-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>Account •••• {savedMethod.cardDetails.accountNumber?.slice(-4)}</Text>
                    </View>
                  </>
                ) : savedMethod.momoDetails && (
                  <>
                    <View style={styles.detailRow}>
                      <Ionicons name="person-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.momoDetails.momoName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="call-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.momoDetails.momoNumber}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Ionicons name="globe-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>{savedMethod.momoDetails.momoProvider}</Text>
                    </View>
                  </>
                )}
                
                <TouchableOpacity 
                  style={[styles.deleteButton, isLoading && styles.buttonDisabled]} 
                  onPress={handleDelete}
                  disabled={isLoading}
                >
                  <Ionicons name="trash-outline" size={18} color="#FFF" />
                  <Text style={styles.deleteButtonText}>
                    {isLoading ? 'Deleting...' : 'Remove Payment Method'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Collapsible>
          </View>
        )}

        {/* Setup Form for New Users */}
        {!savedMethod && (
          <View style={styles.setupContainer}>
            <Text style={styles.setupTitle}>Add Payment Method</Text>
            
            {/* Tab Selection */}
            <View style={styles.tabContainer}>
              <TouchableOpacity 
                style={[styles.tab, activeTab === 'card' && styles.activeTab]}
                onPress={() => setActiveTab('card')}
              >
                <Ionicons name="card-outline" size={20} color={activeTab === 'card' ? '#007AFF' : '#666'} />
                <Text style={[styles.tabText, activeTab === 'card' && styles.activeTabText]}>
                  Card/Bank
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.tab, activeTab === 'momo' && styles.activeTab]}
                onPress={() => setActiveTab('momo')}
              >
                <Ionicons name="phone-portrait-outline" size={20} color={activeTab === 'momo' ? '#007AFF' : '#666'} />
                <Text style={[styles.tabText, activeTab === 'momo' && styles.activeTabText]}>
                  Mobile Money
                </Text>
              </TouchableOpacity>
            </View>

            {/* Card Form */}
            {activeTab === 'card' && (
              <View style={styles.formSection}>
                <TextInput 
                  style={styles.input} 
                  placeholder="Cardholder Name *" 
                  placeholderTextColor="#aaa"
                  value={cardName} 
                  onChangeText={setCardName} 
                />
                <TextInput 
                  style={styles.input} 
                  placeholder="Card Number *" 
                  placeholderTextColor="#aaa"
                  keyboardType="numeric" 
                  value={cardNumber} 
                  onChangeText={setCardNumber} 
                  maxLength={16}
                />
                <View style={styles.row}>
                  <TextInput 
                    style={[styles.input, styles.halfInput]} 
                    placeholder="MM/YY *" 
                    placeholderTextColor="#aaa"
                    value={expiryDate} 
                    onChangeText={setExpiryDate} 
                    maxLength={5}
                  />
                  <TextInput 
                    style={[styles.input, styles.halfInput]} 
                    placeholder="CVV" 
                    secureTextEntry 
                    keyboardType="numeric" 
                    placeholderTextColor="#aaa"
                    value={cvv} 
                    onChangeText={setCvv} 
                    maxLength={4}
                  />
                </View>
                <TextInput 
                  style={styles.input} 
                  placeholder="Bank Name *" 
                  placeholderTextColor="#aaa"
                  value={bankName} 
                  onChangeText={setBankName} 
                />
                <TextInput 
                  style={styles.input} 
                  placeholder="Account Number *" 
                  placeholderTextColor="#aaa"
                  keyboardType="numeric" 
                  value={accountNumber} 
                  onChangeText={setAccountNumber} 
                />
              </View>
            )}

            {/* Mobile Money Form */}
            {activeTab === 'momo' && (
              <View style={styles.formSection}>
                <TextInput 
                  style={styles.input} 
                  placeholder="Full Name *" 
                  placeholderTextColor="#aaa"
                  value={momoName} 
                  onChangeText={setMomoName} 
                />
                <TextInput 
                  style={styles.input} 
                  placeholder="Phone Number *" 
                  placeholderTextColor="#aaa"
                  keyboardType="phone-pad" 
                  value={momoNumber} 
                  onChangeText={setMomoNumber} 
                />
                <TextInput 
                  style={styles.input} 
                  placeholder="Network Provider *" 
                  placeholderTextColor="#aaa"
                  value={momoProvider} 
                  onChangeText={setMomoProvider} 
                />
              </View>
            )}

            <AppButton 
              label={isLoading ? 'Saving...' : 'Save Payment Method'} 
              onPress={handleSave} 
              disabled={isLoading}
              // style={styles.saveButton}
            />

            {useMockData && (
              <Text style={styles.demoNote}>
                Note: In demo mode, your data is not being saved to the server.
              </Text>
            )}
          </View>
        )}

        {/* Security Notice */}
        <View style={styles.securityNotice}>
          <Ionicons name="shield-checkmark-outline" size={16} color="#666" />
          <Text style={styles.securityText}>
            Your payment information is encrypted and securely stored.
          </Text>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFD',
    padding: 20,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    position: 'relative',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3CD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#8B5A2B',
  },
  retryIcon: {
    padding: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginVertical:16
  },
  savedMethodContainer: {
    backgroundColor: '#cae9ff',
    borderRadius: 16,
    borderColor:"black",
    borderWidth:0.2,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  savedMethodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  savedMethodTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginLeft: 12,
    flex: 1,
  },
  expandButton: {
    padding: 8,
  },
  savedMethodContent: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef3f4dff',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  setupContainer: {
    backgroundColor: '#cae9ff',
    borderRadius: 16,
    borderColor:"black",
    borderWidth:0.2,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  setupTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  activeTab: {
    borderColor:"#007AFF",
    borderWidth:1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
  },
  formSection: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 12,
    color: '#000',
  },
  halfInput: {
    flex: 1,
    marginHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  saveButton: {
    marginTop: 10,
  },
  demoNote: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#F1F8FF',
    borderRadius: 12,
    marginTop: 10,
    gap: 8,
  },
  securityText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});