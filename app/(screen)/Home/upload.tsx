import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Image, Alert, ActivityIndicator,
  StyleSheet, FlatList, Platform, Modal, Pressable, Dimensions,
  ScrollView, InteractionManager, Linking
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import axios from 'axios';
import { AntDesign, Ionicons, MaterialCommunityIcons, Feather, FontAwesome } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from "expo-media-library";
import { useAuth } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Toast } from '@/app/components/toast';

interface FileItem {
  key: string;
  name: string;
  type: string;
  url: string;
  uploadDate: string;
  status: string;
}

interface UploadFile {
  uri: string;
  name: string;
  type: string;
  size: number;
  uploaded?: boolean;
  url?: string;
  key?: string;
}

const API_GATEWAY_URL = 'https://r1avl09cx9.execute-api.us-west-2.amazonaws.com/devv/profileImage';

export default function FileUploader() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewItem, setPreviewItem] = useState<FileItem | null>(null);
  const [selectionVisible, setSelectionVisible] = useState(false);

  const { userId, getToken } = useAuth();
  const CACHE_KEY = `user_uploads_${userId}`;
  const videoRef = React.useRef<Video>(null);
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
    

  // Load cached files on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const cachedData = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedData) {
          const parsedData = JSON.parse(cachedData);
          setFiles(parsedData);
        }
      } catch (error) {
        console.error('Error loading cached files:', error);
      } finally {
        setLoading(false);
      }
      
      fetchUserFiles();
    };

    if (userId) {
      loadData();
    }
  }, [userId]);

  // Update cache when files change
  useEffect(() => {
    if (!loading && userId) {
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(files))
        .catch(error => console.error('Error updating cache:', error));
    }
  }, [files, userId]);

 // ✅ FIXED: Fetch files from server with proper TypeScript
const fetchUserFiles = useCallback(async () => {
  if (!userId) return;

  try {
    setRefreshing(true);
    const token = await getToken();
    if (!token) {
      console.log('No token available');
      return;
    }

    console.log('Token format check:', {
      length: token.length,
      startsWith: token.substring(0, 10),
      isJWT: token.split('.').length === 3
    });

    // ✅ DEBUG: Check what's actually being sent
    console.log('Making request to:', API_GATEWAY_URL);
    
    // ✅ CORRECT: Simple GET request without /list endpoint
    const response = await axios.get(API_GATEWAY_URL, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      // ✅ Add timeout to prevent hanging
      timeout: 10000
    });

    console.log('Response received:', response.status, response.data);

    if (response.data?.files) {
      const serverFiles = response.data.files;
      console.log('Files received:', serverFiles.length);
      
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(serverFiles));
      setFiles(serverFiles);
    } else {
      console.log('No files in response:', response.data);
      setFiles([]);
    }
  } catch (error: any) {
    console.error('Error fetching user files:', error);
    
    if (axios.isAxiosError(error)) {
      console.error('Axios error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        config: {
          url: error.config?.url,
          headers: error.config?.headers ? {
            // Safely access headers with proper typing
            ...(typeof error.config.headers === 'object' ? error.config.headers : {}),
            // Mask the token for security
            Authorization: error.config.headers && typeof error.config.headers === 'object' && 'Authorization' in error.config.headers ? 
              `${String(error.config.headers.Authorization).substring(0, 20)}...` : 
              'undefined'
          } : 'undefined'
        }
      });
      
      if (error.response?.status === 403) {
        // Try to get a fresh token - sometimes tokens expire or get corrupted
        try {
          console.log('Attempting to get fresh token...');
          // Use proper GetTokenOptions without 'force' property
          const freshToken = await getToken();
          if (freshToken && freshToken.split('.').length === 3) {
            console.log('Retrying with fresh token...');
            const retryResponse = await axios.get(API_GATEWAY_URL, {
              headers: { 
                Authorization: `Bearer ${freshToken}`,
                'Content-Type': 'application/json'
              },
              timeout: 10000
            });
            
            if (retryResponse.data?.files) {
              const serverFiles = retryResponse.data.files;
              await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(serverFiles));
              setFiles(serverFiles);
              return;
            }
          }
        } catch (retryError) {
          console.error('Retry failed:', retryError);
        }
        
       showToast('Please sign in again to access your files.', "error");
      } else if (error.response?.status === 404) {
        // This is normal - user has no files yet
        setFiles([]);
      } else {
        showToast('Failed to load files. Please check your connection and try again.', "error");
      }
    } else {
      showToast('Failed to connect to server', "error");
    }
  } finally {
    setRefreshing(false);
  }
}, [userId, getToken]);

// Add this helper function to validate token format
const validateToken = (token: string): boolean => {
  try {
    // JWT tokens should have 3 parts separated by dots
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.error('Invalid JWT format: expected 3 parts, got', parts.length);
      return false;
    }

    // Basic validation - check if it looks like a JWT
    const header = parts[0];
    const payload = parts[1];
    
    // Simple check - JWT parts should be base64url encoded
    if (header.length < 10 || payload.length < 10) {
      console.error('JWT parts too short');
      return false;
    }

    return true;
  } catch (error) {
    console.error('Token validation error:', error);
    return false;
  }
};

// Temporary debug function to check token issues
const debugTokenIssue = async () => {
  try {
    const token = await getToken();
    if (!token) return;
    
    console.log('=== TOKEN DEBUG INFO ===');
    console.log('Token length:', token.length);
    console.log('Token starts with:', token.substring(0, 20));
    console.log('JWT parts count:', token.split('.').length);
    
    // Test if token contains problematic characters
    const hasPlus = token.includes('+');
    const hasSlash = token.includes('/');
    const hasEquals = token.includes('=');
    console.log('Problematic chars - +:', hasPlus, '/:', hasSlash, '=:', hasEquals);
  } catch (error) {
    console.error('Token debug error:', error);
  }
};

// Call this in useEffect for debugging
useEffect(() => {
  debugTokenIssue();
}, []);

 // Pick images/videos
  const pickFiles = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please allow access to your media library');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled && result.assets) {
        const newFiles = result.assets.map(asset => ({
          uri: asset.uri,
          name: asset.fileName || `file_${Date.now()}`,
          type: asset.type === 'video' ? 'video/mp4' : 'image/jpeg',
          size: asset.fileSize || 0,
          uploaded: false
        }));
        setSelectedFiles(prev => [...prev, ...newFiles]); // ✅ keep old + add new
        setSelectionVisible(true);
      }
    } catch (error) {
      console.log('Error picking files:', error);
      showToast('Failed to pick files', "error");
    }
  };

// ✅ FIXED: Upload files with proper TypeScript
const uploadFiles = async () => {
  if (selectedFiles.length === 0) return;
  setUploading(true);

  try {
    let token = await getToken();
    if (!token) {
      showToast('Not authenticated', "error");
      setUploading(false);
      return;
    }

    // Validate token
    if (!validateToken(token)) {
      const freshToken = await getToken();
      if (freshToken && validateToken(freshToken)) {
        token = freshToken;
      } else {
        throw new Error('Invalid token format');
      }
    }

    console.log('Upload token format check:', {
      length: token.length,
      startsWith: token.substring(0, 10),
      isJWT: token.split('.').length === 3
    });

    const successfullyUploaded: FileItem[] = [];

    for (const file of selectedFiles) {
      try {
        console.log('Starting upload for:', file.name);
        
        // ✅ CORRECT: POST to root endpoint
        const { data } = await axios.post(API_GATEWAY_URL, {
          filename: file.name,
          filetype: file.type,
        }, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 15000
        });

        const { presignedUrl, publicUrl, fileKey } = data;
        if (!presignedUrl) {
          throw new Error("No presigned URL received");
        }

        // Upload file to S3 using presigned URL
        const response = await fetch(file.uri);
        const blob = await response.blob();

        await fetch(presignedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: blob,
        });

        // Add to successfully uploaded list
        successfullyUploaded.push({
          key: fileKey,
          name: file.name,
          type: file.type,
          url: publicUrl,
          uploadDate: new Date().toISOString(),
          status: 'COMPLETED'
        });

        console.log('Upload successful:', file.name);

      } catch (error) {
        console.error(`Error uploading ${file.name}:`, error);
        showToast( `Failed to upload ${file.name}`, "error");
        continue;
      }
    }

    // Update UI after all uploads complete
    InteractionManager.runAfterInteractions(() => {
      if (successfullyUploaded.length > 0) {
        setFiles(prev => [...successfullyUploaded, ...prev]);
        showToast(`${successfullyUploaded.length} file(s) uploaded successfully!`, "success");
      }
      setSelectedFiles([]);
      setSelectionVisible(false);
    });
  } catch (error) {
    console.error('Upload error:', error);
    showToast( 'Failed to start upload process', "error");
  } finally {
    setUploading(false);
  }
};

  // ✅ FIXED: Download file
const handleDownload = async (file: FileItem) => {
  try {
    let downloadUrl = file.url;

    if (!downloadUrl) {
      const token = await getToken();
      const response = await axios.get(API_GATEWAY_URL, {
        headers: { Authorization: `Bearer ${token}` },
        params: { fileKey: file.key }
      });
      downloadUrl = response.data.downloadUrl;
    }

    if (!downloadUrl) {
      Alert.alert("Error", "No download URL available");
      return;
    }

    // Ask for media library permission
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Allow storage access to save files.");
      return;
    }

    // Download file to a temporary path
    const tempUri = FileSystem.cacheDirectory + file.name;
    const { uri } = await FileSystem.downloadAsync(downloadUrl, tempUri);

    // Save to Downloads folder
    const asset = await MediaLibrary.createAssetAsync(uri);
    await MediaLibrary.createAlbumAsync("Download", asset, false);

    showToast("File saved to Downloads folder.", "success");
  } catch (error) {
    console.error("Download error:", error);
   showToast("Failed to download file", "error");
  }
};


  // ✅ FIXED: Delete file
  const handleDelete = async (file: FileItem) => {
    Alert.alert(
      "Delete File",
      `Are you sure you want to delete "${file.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              const token = await getToken();
              if (!token) {
                Alert.alert('Error', 'Not authenticated');
                return;
              }

              // ✅ CORRECT: DELETE request with fileKey parameter
              await axios.delete(API_GATEWAY_URL, {
                headers: { Authorization: `Bearer ${token}` },
                params: { fileKey: file.key }
              });
              
              // Optimistic update
              setFiles(prev => prev.filter(f => f.key !== file.key));
              closePreview();
              showToast('File deleted successfully', "success");
            } catch (error) {
              console.error('Delete error:', error);
              showToast( 'Failed to delete file', "error");
            }
          }
        }
      ]
    );
  };

  // Helper functions
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const removeFile = (index: number) => {
    const newFiles = [...selectedFiles];
    newFiles.splice(index, 1);
    setSelectedFiles(newFiles);
  };

  const openPreview = (item: FileItem) => {
    setPreviewItem(item);
    setPreviewVisible(true);
  };

  const closePreview = () => {
    if (videoRef.current) {
      videoRef.current.pauseAsync();
    }
    setPreviewVisible(false);
    setPreviewItem(null);
  };

  // Render selected file item (for modal)
  const renderSelectedFileItem = ({ item, index }: { item: UploadFile, index: number }) => (
    <View style={styles.fileItem}>
      <Pressable onPress={() => {}} style={styles.fileThumbnailContainer}>
        {item.type.startsWith('image/') ? (
          <Image source={{ uri: item.uri }} style={styles.fileThumbnail} />
        ) : (
          <View style={styles.videoThumbnail}>
            <MaterialCommunityIcons name="play-circle" size={40} color="white" />
          </View>
        )}
      </Pressable>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.fileSize}>{formatFileSize(item.size)}</Text>
        <TouchableOpacity onPress={() => removeFile(index)} style={styles.removeButton}>
          <AntDesign name="closecircle" size={20} color="#F44336" />
        </TouchableOpacity>
      </View>
    </View>
  );

  // Render uploaded file item
  const renderUploadedItem = ({ item }: { item: FileItem }) => (
    <Pressable onPress={() => openPreview(item)} style={styles.uploadedItem}>
      {item.type.startsWith('image/') ? (
        <Image 
          source={{ uri: item.url }} 
          style={styles.uploadedThumbnail} 
          onError={() => fetchUserFiles()}
        />
      ) : (
        <View style={styles.uploadedVideoThumbnail}>
          <MaterialCommunityIcons name="play-circle" size={40} color="white" />
        </View>
      )}
      <Text style={styles.uploadedFileName} numberOfLines={1}>{item.name}</Text>
      <View style={styles.uploadedActions}>
        <TouchableOpacity onPress={() => handleDownload(item)} style={styles.actionButton}>
          <FontAwesome name="download" size={20} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionButton}>
          <AntDesign name="delete" size={20} color="#F44336" />
        </TouchableOpacity>
      </View>
    </Pressable>
  );

  const renderUploadedFilesSection = () => {
    if (loading) {
      return (
        <View style={styles.centeredMessage}>
          <ActivityIndicator size="large" color="#ff7d00" />
        </View>
      );
    }

    return (
      <View style={styles.uploadedContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Files ({files.length})</Text>
          <TouchableOpacity 
            onPress={fetchUserFiles} 
            style={styles.refreshButton}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Feather name="refresh-cw" size={18} color="#000" />
            )}
          </TouchableOpacity>
        </View>
        {files.length === 0 ? (
          <Text style={styles.noFilesText}>No files uploaded yet</Text>
        ) : (
          <FlatList
            data={files}
            renderItem={renderUploadedItem}
            keyExtractor={(item) => item.key}
            numColumns={3}
            columnWrapperStyle={styles.gridRow}
            scrollEnabled={false}
          />
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.subtitle}>Cloud storage for your product media</Text>

        <TouchableOpacity style={styles.pickButton} onPress={pickFiles}>
          <Ionicons name="images" size={20} color="white" />
          <Text style={styles.buttonText}>Add Files</Text>
        </TouchableOpacity>

        {renderUploadedFilesSection()}
      </ScrollView>

      {/* Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={selectionVisible}
        onRequestClose={() => setSelectionVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selected Files ({selectedFiles.length})</Text>
              <TouchableOpacity onPress={pickFiles} style={styles.addMoreButton}>
                <Feather name="plus" size={20} color="white" />
                <Text style={styles.addMoreText}>Add More</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={selectedFiles}
              renderItem={renderSelectedFileItem}
              keyExtractor={(item, index) => item.uri + index.toString()}
              style={styles.modalFileList}
            />

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setSelectedFiles([]);
                  setSelectionVisible(false);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.uploadButton]}
                onPress={uploadFiles}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.modalButtonText}>Upload</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Preview Modal */}
      <Modal
        visible={previewVisible}
        transparent={true}
        onRequestClose={closePreview}
      >
        <View style={styles.previewModalContainer}>
          <TouchableOpacity
            style={styles.closePreviewButton}
            onPress={closePreview}
          >
            <AntDesign name="close" size={24} color="white" />
          </TouchableOpacity>

          {previewItem && (
            previewItem.type.startsWith('image/') ? (
              <Image
                source={{ uri: previewItem.url }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            ) : (
              <Video
                ref={videoRef}
                source={{ uri: previewItem.url }}
                style={styles.previewVideo}
                resizeMode={ResizeMode.CONTAIN}
                useNativeControls
                isLooping
              />
            )
          )}
          {previewItem && (
            <View style={styles.previewActions}>
              <TouchableOpacity 
                style={styles.actionButtonLarge} 
                onPress={() => handleDownload(previewItem)}
              >
                <FontAwesome name="download" size={24} color="white" />
                <Text style={styles.actionButtonText}>Download</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.actionButtonLarge, styles.deleteActionButton]} 
                onPress={() => handleDelete(previewItem)}
              >
                <AntDesign name="delete" size={24} color="white" />
                <Text style={styles.actionButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
       {/* ✅ Toast */}
            {toastVisible && (
              <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
            )}
    </View>
  );
};

const { width } = Dimensions.get('window');
const itemSize = width / 3 - 20;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 60,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: "center",
    marginBottom: 20
  },
  pickButton: {
    backgroundColor: "#ff7d00",
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    marginLeft: 10,
    fontWeight: 'bold',
  },
  centeredMessage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  uploadedContainer: {
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 5,
  },
  noFilesText: {
    color: '#9ca3af',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  fileItem: {
    backgroundColor: '#cae9ff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.2,
    borderColor: "black",
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fileThumbnailContainer: {
    position: 'relative',
    marginRight: 10,
  },
  fileThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 4,
  },
  videoThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 4,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    color: '#000',
    fontWeight: '600',
    fontSize: 14,
  },
  fileSize: {
    color: '#6b7280',
    fontSize: 12,
  },
  removeButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    padding: 5,
  },
  uploadedItem: {
    width: itemSize,
    height: itemSize + 55,
    marginBottom: 5,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#cae9ff',
    padding: 5,
    justifyContent: 'space-between',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  uploadedThumbnail: {
    width: itemSize - 10,
    height: itemSize - 10,
    borderRadius: 8,
  },
  uploadedVideoThumbnail: {
    width: itemSize - 10,
    height: itemSize - 10,
    borderRadius: 8,
    backgroundColor: '#0A2D46',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadedFileName: {
    color: '#000',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
    width: '100%',
  },
  uploadedActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 5,
  },
  actionButton: {
    padding: 5,
    borderRadius: 5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#e8f1fa',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
  },
  addMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff7d00',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  addMoreText: {
    color: 'white',
    marginLeft: 5,
    fontSize: 14,
  },
  modalFileList: {
    maxHeight: Dimensions.get('window').height * 0.5,
    marginBottom: 15,
    backgroundColor: "#e8f1fa"
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#F44336',
  },
  uploadButton: {
    backgroundColor: '#4CAF50',
  },
  modalButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  previewModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closePreviewButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
  previewVideo: {
    width: '100%',
    height: '80%',
    backgroundColor: 'black',
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '80%',
    marginTop: 20,
  },
  actionButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff7d00',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginHorizontal: 5,
  },
  deleteActionButton: {
    backgroundColor: '#F44336',
  },
  actionButtonText: {
    color: 'white',
    marginLeft: 8,
    fontWeight: 'bold',
    fontSize: 16,
  },
});