import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Image, Alert, ActivityIndicator,
  StyleSheet, FlatList, Platform, Modal, Pressable, Dimensions,
  ScrollView, InteractionManager
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { AntDesign, Ionicons, MaterialCommunityIcons, Feather, FontAwesome } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { useAuth } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UploadFile {
  uri: string;
  name: string;
  type: string;
  size: number;
  uploaded?: boolean;
  url?: string;
  key?: string;
  lastModified?: number;
}

const VideoPreview = ({ uri }: { uri: string }) => {
  const player = useVideoPlayer(uri, (player) => {
    player.play();
  });

  return (
    <VideoView
      style={styles.previewVideo}
      player={player}
      allowsFullscreen
      allowsPictureInPicture
      contentFit="contain"
    />
  );
};

export default function FileUploader() {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectionModalVisible, setSelectionModalVisible] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewItem, setPreviewItem] = useState<UploadFile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const videoPlayerRef = useRef<any>(null);

  const { userId, getToken } = useAuth();
  const API_GATEWAY_URL = 'https://r1avl09cx9.execute-api.us-west-2.amazonaws.com/devv/profileImage';
  const CACHE_KEY = `user_uploads_${userId}`;

  // Load cached files on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const cachedData = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedData) {
          const parsedData = JSON.parse(cachedData);
          setUploadedFiles(parsedData);
        }
      } catch (error) {
        console.error('Error loading cached files:', error);
      } finally {
        setIsLoading(false);
      }
      
      fetchUserFiles();
    };

    if (userId) {
      loadData();
    }
  }, [userId]);

  // Update cache when uploadedFiles changes
  useEffect(() => {
    if (!isLoading && userId) {
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(uploadedFiles))
        .catch(error => console.error('Error updating cache:', error));
    }
  }, [uploadedFiles, userId]);

  // Fetch files from server
  const fetchUserFiles = useCallback(async () => {
    if (!userId) return;

    try {
      setRefreshing(true);
      const token = await getToken();
      if (!token) return;

      const response = await axios.get(`${API_GATEWAY_URL}/list`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { userId }
      });

      if (response.data?.files) {
        const serverFiles = response.data.files.map((file: any) => ({
          ...file,
          lastModified: Date.now()
        }));

        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(serverFiles));
        setUploadedFiles(serverFiles);
      }
    } catch (error) {
      console.error('Error fetching user files:', error);
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        Alert.alert('Error', 'You do not have permission to access these files');
      }
    } finally {
      setRefreshing(false);
    }
  }, [userId, getToken]);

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
        setFiles(prev => [...prev, ...newFiles]);
        setSelectionModalVisible(true);
      }
    } catch (error) {
      console.log('Error picking files:', error);
    }
  };

  // Upload files without retries
  const uploadFiles = async () => {
    if (files.length === 0) return;
    setUploading(true);

    try {
      const token = await getToken();
      if (!token) {
        Alert.alert('Error', 'Not authenticated');
        setUploading(false);
        return;
      }

      const successfullyUploaded: UploadFile[] = [];

      for (const file of files) {
        try {
          const { data } = await axios.post(API_GATEWAY_URL, {
            filename: `${userId}/${file.name}`,
            filetype: file.type,
          }, {
            headers: { Authorization: `Bearer ${token}` },
          });

          const { presignedUrl, publicUrl, fileKey } = data;
          if (!presignedUrl || !publicUrl || !fileKey) {
            throw new Error("Missing required data from backend");
          }

          const response = await fetch(file.uri);
          const blob = await response.blob();

          await axios.put(presignedUrl, blob, {
            headers: { 'Content-Type': file.type },
          });

          successfullyUploaded.push({
            ...file,
            uploaded: true,
            url: publicUrl,
            key: fileKey,
            lastModified: Date.now()
          });
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
          // Skip this file and continue with others
          continue;
        }
      }

      // Update UI after all uploads complete
      InteractionManager.runAfterInteractions(() => {
        setUploadedFiles(prev => [...successfullyUploaded, ...prev]);
        setFiles([]);
        setSelectionModalVisible(false);
        if (successfullyUploaded.length > 0) {
          Alert.alert('Success', 'Files uploaded successfully!');
        } else {
          Alert.alert('Error', 'No files were uploaded');
        }
      });
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Error', 'Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  // Download file
  const handleDownload = async (file: UploadFile) => {
    if (!file.url && !file.key) {
      Alert.alert('Error', 'File URL or key not available for download.');
      return;
    }

    Alert.alert(
      "Download File",
      `Are you sure you want to download "${file.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Download", 
          onPress: async () => {
            let downloadUrl = file.url;
            
            if (!downloadUrl && file.key) {
              try {
                const token = await getToken();
                if (!token) {
                  Alert.alert('Error', 'Not authenticated');
                  return;
                }
                
                const response = await axios.get(`${API_GATEWAY_URL}/download`, {
                  headers: { Authorization: `Bearer ${token}` },
                  params: { fileKey: file.key }
                });
                
                downloadUrl = response.data.downloadUrl;
              } catch (error) {
                console.error('Error getting download URL:', error);
                Alert.alert('Error', 'Failed to get download link');
                return;
              }
            }

            try {
              const localUri = FileSystem.documentDirectory + file.name;
              const { uri } = await FileSystem.downloadAsync(downloadUrl!, localUri);

              const { status } = await MediaLibrary.requestPermissionsAsync();
              if (status === 'granted') {
                await MediaLibrary.saveToLibraryAsync(uri);
                Alert.alert('Success', 'File saved successfully');
              } else {
                Alert.alert('Permission Denied', 'Cannot save without permission');
              }
            } catch (error) {
              console.error('Download error:', error);
              Alert.alert('Error', 'Failed to download file');
            }
          }
        }
      ]
    );
  };

  // Delete file without retries
  const handleDelete = async (file: UploadFile) => {
    if (!file.key) {
      Alert.alert('Error', 'Cannot delete file');
      return;
    }

    Alert.alert(
      "Delete",
      `Delete ${file.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              const token = await getToken();
              await axios.delete(API_GATEWAY_URL, {
                headers: { Authorization: `Bearer ${token}` },
                params: { fileKey: file.key }
              });
              
              // Optimistic update
              setUploadedFiles(prev => prev.filter(f => f.key !== file.key));
              closePreview();
              Alert.alert('Success', 'File deleted');
            } catch (error) {
              console.error('Delete error:', error);
              Alert.alert('Error', 'Failed to delete file');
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
    const newFiles = [...files];
    newFiles.splice(index, 1);
    setFiles(newFiles);
  };

  const openPreview = (item: UploadFile) => {
    setPreviewItem(item);
    setPreviewModalVisible(true);
  };

  const closePreview = () => {
    if (videoPlayerRef.current) videoPlayerRef.current.pause();
    setPreviewModalVisible(false);
    setPreviewItem(null);
  };

  // Render functions
  const renderFileItem = ({ item, index }: { item: UploadFile, index: number }) => (
    <View style={styles.fileItem}>
      <Pressable onPress={() => openPreview(item)} style={styles.fileThumbnailContainer}>
        {item.type.startsWith('image/') ? (
          <Image source={{ uri: item.uri }} style={styles.fileThumbnail} />
        ) : (
          <View style={styles.videoThumbnail}>
            <MaterialCommunityIcons name="play-circle" size={40} color="white" />
          </View>
        )}
        {item.uploaded && (
          <View style={styles.uploadedBadge}>
            <AntDesign name="checkcircle" size={20} color="#4CAF50" />
          </View>
        )}
      </Pressable>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.fileSize}>{formatFileSize(item.size)}</Text>
        {!item.uploaded && (
          <TouchableOpacity onPress={() => removeFile(index)} style={styles.removeButton}>
            <AntDesign name="closecircle" size={20} color="#F44336" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderUploadedItem = ({ item }: { item: UploadFile }) => (
    <Pressable onPress={() => openPreview(item)} style={styles.uploadedItem}>
      {item.type.startsWith('image/') ? (
        <Image 
          source={{ uri: item.url || item.uri }} 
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
    if (isLoading) {
      return (
        <View style={styles.centeredMessage}>
          <ActivityIndicator size="large" color="#ff7d00" />
        </View>
      );
    }

    return (
      <View style={styles.uploadedContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Files ({uploadedFiles.length})</Text>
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
        {uploadedFiles.length === 0 ? (
          <Text style={styles.noFilesText}>No files uploaded yet</Text>
        ) : (
          <FlatList
            data={uploadedFiles}
            renderItem={renderUploadedItem}
            keyExtractor={(item) => item.key || item.uri}
            numColumns={3}
            columnWrapperStyle={styles.gridRow}
            scrollEnabled={false}
            initialNumToRender={12}
            maxToRenderPerBatch={6}
            windowSize={10}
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
        visible={selectionModalVisible}
        onRequestClose={() => setSelectionModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selected Files ({files.length})</Text>
              <TouchableOpacity onPress={pickFiles} style={styles.addMoreButton}>
                <Feather name="plus" size={20} color="white" />
                <Text style={styles.addMoreText}>Add More</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={files}
              renderItem={renderFileItem}
              keyExtractor={(item, index) => item.uri + index.toString()}
              style={styles.modalFileList}
            />

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setFiles([]);
                  setSelectionModalVisible(false);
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
        visible={previewModalVisible}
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
                source={{ uri: previewItem.url || previewItem.uri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            ) : (
              <VideoPreview uri={previewItem.url || previewItem.uri} />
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
              {previewItem.key && (
                <TouchableOpacity 
                  style={[styles.actionButtonLarge, styles.deleteActionButton]} 
                  onPress={() => handleDelete(previewItem)}
                >
                  <AntDesign name="delete" size={24} color="white" />
                  <Text style={styles.actionButtonText}>Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </Modal>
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
  uploadedBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 2,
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
    height: itemSize + 40,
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
    color: 'white',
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