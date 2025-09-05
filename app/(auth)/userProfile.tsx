import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, ImageBackground } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth, useUser } from '@clerk/clerk-expo'; // Added useUser
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import axios from 'axios';
import { useUser as useUserContext } from '../context/userContext';
import TextInputField from '../components/textInputField';
import AppButton from '../components/button';
import AsyncStorage from "@react-native-async-storage/async-storage";


const UserProfileScreen = () => {
  const { userId, getToken } = useAuth();
  const { user } = useUser(); // Clerk user data
  const router = useRouter();
  const { fetchUserData } = useUserContext();
  
  // Initialize form with Clerk user data if available
  const [username, setUsername] = useState(user?.username || '');
  const [contact, setContact] = useState('');
  const [additionalContact, setAdditionalContact] = useState('');
  const [profilePic, setProfilePic] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [imagePreview, setImagePreview] = useState(user?.imageUrl || null);
  const [isLoading, setIsLoading] = useState(false);

  // Check if user has completed profile and redirect
  useEffect(() => {
    if (user?.username) {
      router.replace('/(app)/home');
    }
  }, [user]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1]
    });

    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0];
      setImagePreview(asset.uri);
      setProfilePic({
        uri: asset.uri,
        name: asset.fileName || `profile-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg'
      });
    }
  };

 const handleSaveProfile = async () => {
  if (!username.trim() || !contact.trim()) {
    Alert.alert('Error', 'Username and contact are required');
    return;
  }

  try {
    setIsLoading(true);
    const token = await getToken();

    // ✅ Update Clerk user profile
    await user?.update({
      username: username.trim(),
    });

    // Prepare the data
    const profileData = {
      userId,
      username: username.trim(),
      contact: contact.trim(),
      additionalContact: additionalContact.trim(),
      imageType: profilePic?.type.split('/')[1] || null,
    };

    // Send to backend
    const response = await axios.post(
      'https://n24pach9il.execute-api.us-west-2.amazonaws.com/prod/editProfile',
      profileData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    // If we have an image and got a signed URL back
    if (profilePic && response.data.uploadUrl) {
      await uploadImageToS3(response.data.uploadUrl, profilePic);
    }

    // ✅ Save user info locally for offline usage
    const localUser = {
      username: username.trim(),
      contact: contact.trim(),
      additionalContact: additionalContact.trim(),
      imageUri: imagePreview, // we store local uri to show offline
    };
    await AsyncStorage.setItem("userProfile", JSON.stringify(localUser));

    // Redirect
    router.replace('/(app)/home');

  } catch (error: any) {
    console.error('Error saving profile:', error);
    Alert.alert('Error', error.response?.data?.error || 'Failed to save profile');
  } finally {
    setIsLoading(false);
  }
};

  const uploadImageToS3 = async (signedUrl: string, image: any) => {
    const response = await fetch(image.uri);
    const blob = await response.blob();

    const uploadResponse = await fetch(signedUrl, {
      method: 'PUT',
      body: blob,
      headers: {
        'Content-Type': image.type
      }
    });

    if (!uploadResponse.ok) {
      throw new Error('Image upload failed');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
            <Text style={styles.title}>Complete Your Profile</Text>
            <Text style={styles.subtitle}>The information you provide will be visible to other users. Users can get in touch with you using your contacts.</Text>

            {/* Profile Picture Upload */}
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {imagePreview ? (
                <Image source={{ uri: imagePreview }} style={styles.profileImage} />
              ) : (
                <View style={styles.profilePlaceholder}>
                  <MaterialIcons name="add-a-photo" size={32} color="#fff" />
                  <Text style={styles.placeholderText}>Add Profile Photo</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Input Fields */}
            <TextInputField label="Username" value={username} onChangeText={setUsername} />
            <TextInputField label="Contact Number*" value={contact} onChangeText={setContact}  isNumPad/>
            <TextInputField label="Additional Contact (Optional)" value={additionalContact} onChangeText={setAdditionalContact} isNumPad/>

            {/* Save Button */}
            <AppButton label='Save & Continue' onPress={handleSaveProfile} loading={isLoading} mode='contained'/>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ... (keep your existing styles)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    padding: 20,
    backgroundColor: '#e8f1fa',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 32,
    textAlign: 'center',
  },
  imagePicker: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  profilePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#fff',
    marginTop: 8,
    fontSize: 14,
    opacity: 0.8,
  },
});

export default UserProfileScreen;