import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, Alert, ActivityIndicator, StyleSheet, Dimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-expo';
import { useUser } from '@/app/context/userContext';
import BackButton from '@/app/components/backButton';
import TextInputField from '@/app/components/textInputField';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/app/context/ThemeContext';
import AppButton from '@/app/components/button';

const { width } = Dimensions.get('window');
type SelectedImage = {
  uri: string;
  name: string;
  type: string;
};

const ProfileEditor = () => {
  const { getToken,userId } = useAuth();
  const {theme} = useTheme()
  const [username, setUsername] = useState('');
  const [contact, setContact] = useState('');
  const [additionalContact, setAdditionalContact] = useState('');
  const [profilePic, setProfilePic] = useState<SelectedImage | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { fetchUserData } = useUser(); // Added fetchUserData
 
  const [loading, setLoading] = useState(false)

  const API_ENDPOINT = 'https://n24pach9il.execute-api.us-west-2.amazonaws.com/prod/editProfile';

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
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

  const uploadImageToS3 = async (signedUrl: string, image: SelectedImage) => {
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

  const updateProfile = async () => {
    if (!userId) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    if (!username.trim()) {
      Alert.alert('Error', 'Username cannot be empty');
      return;
    }

    if (!contact.trim()) {
      Alert.alert('Error', 'Contact cannot be empty');
      return;
    }

    try {
      setUploading(true);
      const token = await getToken(); // 👈 Get fresh token

      // First call to get signed URL if image is selected
      let imageType = null;
      if (profilePic) {
        // Extract image type from mime type (e.g., 'image/jpeg' -> 'jpeg')
        imageType = profilePic.type.split('/')[1];
      }

      // Single API call to handle both cases (with or without image)
      const response = await axios.post(API_ENDPOINT, {
        userId,
        username: username.trim(),
        contact: contact.trim(),
        additionalContact: additionalContact.trim() || null, // optional
        ...(imageType && { imageType })
      },
      {
        headers: {
          Authorization: `Bearer ${token}`, // 👈 Add this line
        },
      });

      // If we have an image and got a signed URL back
      if (profilePic && response.data.uploadUrl) {
        await uploadImageToS3(response.data.uploadUrl, profilePic);
        // await updateProfile();
        // await fetchUserData(); // Refresh the context with new data
      }
      // await fetchUserData(); 
      Alert.alert('Success', 'Profile updated successfully!', [
      {
        text: 'OK',
        onPress: () => router.replace('/(app)/profile') // Explicit navigation
      }
    ]);
    } catch (error: any) {
      console.error('Profile update error:', error);
      const errorMessage = error.response?.data?.error || 
                         error.message || 
                         'Failed to update profile';
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.secondary}]}>

      <View style={styles.profileSection}>
        <TouchableOpacity style={[styles.imagePicker, {backgroundColor: theme.colors.inputField}]} onPress={pickImage}>
          {imagePreview ? (
            <Image source={{ uri: imagePreview }} style={styles.profileImage} />
          ) : (
            <View style={styles.profilePlaceholder}>
              <MaterialIcons name="add-a-photo" size={32} color="#fd7d00" />
              <Text style={[styles.placeholderText, {color: theme.colors.text}]}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.formContainer}>
        <TextInputField
          label="Username"
          value={username}
          onChangeText={setUsername}
        />

        <TextInputField
          label="Contact"
          value={contact}
          onChangeText={setContact}
        />

        <TextInputField
          label="2nd Contact (optional)"
          value={additionalContact}
          onChangeText={setAdditionalContact}
        />

        <AppButton
          label='Save Changes'
          onPress={updateProfile}
          loading={uploading}
        />

        {/* <TouchableOpacity 
          style={[
            styles.button, 
            (!username.trim() || uploading) && styles.disabledButton
          ]} 
          onPress={updateProfile}
          disabled={!username.trim() || uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Save Changes</Text>
          )}
        </TouchableOpacity> */}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  imagePicker: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 75,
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
  editBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: '#ff7d00',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formContainer: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  button: {
    backgroundColor: '#ff7d00',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff7d00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default ProfileEditor;