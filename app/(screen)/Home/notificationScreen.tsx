import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useUser } from '@/app/context/userContext';

type NotificationType = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
};

const Notification = () => {
  const { user } = useUser();
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBatchMode, setIsBatchMode] = useState(false);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const userId = user?.userId;
      const response = await fetch(
        `https://ptmkwqlahi.execute-api.us-west-2.amazonaws.com/devNH/notificationhistory?userId=${userId}`
      );
      const data = await response.json();
      
      if (response.ok) {
        setNotifications(data.notifications || []);
      } else {
        setError(data.message || 'Failed to fetch notifications');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  // Delete notification
  const deleteNotification = async (id: string) => {
    try {
      const response = await fetch(
        `https://ptmkwqlahi.execute-api.us-west-2.amazonaws.com/devNH/notificationhistory/${id}`,
        { method: 'DELETE' }
      );
      
      if (response.ok) {
        setNotifications(prev => prev.filter(notification => notification.id !== id));
      } else {
        const data = await response.json();
        Alert.alert('Error', data.message || 'Failed to delete notification');
      }
    } catch (err) {
      Alert.alert('Error', 'Network error. Please try again.');
    }
  };

  // Batch delete notifications
  const batchDeleteNotifications = async () => {
    try {
      const response = await fetch(
        `https://ptmkwqlahi.execute-api.us-west-2.amazonaws.com/devNH/notificationhistory`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: selectedIds }),
        }
      );

      if (response.ok) {
        setNotifications(prev => prev.filter(n => !selectedIds.includes(n.id)));
        setSelectedIds([]);
        setIsBatchMode(false);
      } else {
        const data = await response.json();
        Alert.alert('Error', data.message || 'Failed to delete notifications');
      }
    } catch (err) {
      Alert.alert('Error', 'Network error. Please try again.');
    }
  };

  // Handle delete confirmation
  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', onPress: () => deleteNotification(id) },
      ]
    );
  };

  // Toggle expanded state
  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  // Toggle selection in batch mode
  const toggleSelection = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Initial fetch
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Render each notification item
  const renderItem = ({ item }: { item: NotificationType }) => {
    const isSelected = selectedIds.includes(item.id);
    const isExpanded = expandedId === item.id;
    const isLongMessage = item.message.split('\n').length > 1 || item.message.length > 100;

    return (
      <View style={[
        styles.notificationContainer,
        isSelected && styles.selectedNotification
      ]}>
        <TouchableOpacity
          onLongPress={() => {
            setIsBatchMode(true);
            toggleSelection(item.id);
          }}
          onPress={() => {
            if (isBatchMode) {
              toggleSelection(item.id);
            } else {
              toggleExpand(item.id);
            }
          }}
          activeOpacity={0.8}
        >
          <View style={styles.notificationHeader}>
            <Text style={styles.notificationTitle}>{item.title}</Text>
            <Text style={styles.notificationDate}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
          
          <Text 
            style={styles.notificationMessage}
            numberOfLines={isExpanded || !isLongMessage ? undefined : 1}
            ellipsizeMode="tail"
          >
            {item.message}
          </Text>
          
          {isLongMessage && !isBatchMode && (
            <Text style={styles.expandText}>
              {isExpanded ? 'Show less' : 'Show more'}
            </Text>
          )}
        </TouchableOpacity>
        
        {!isBatchMode && (
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={fetchNotifications}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (notifications.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>No notifications found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={notifications}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshing={loading}
        onRefresh={fetchNotifications}
      />
      
      {isBatchMode && (
        <View style={styles.batchActions}>
          <TouchableOpacity
            style={[styles.batchButton, styles.cancelButton]}
            onPress={() => {
              setIsBatchMode(false);
              setSelectedIds([]);
            }}
          >
            <Text style={styles.batchButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.batchButton, styles.deleteBatchButton]}
            onPress={() => {
              if (selectedIds.length === 0) {
                Alert.alert('No Selection', 'Select at least one notification');
                return;
              }
              Alert.alert(
                'Delete Selected',
                `Delete ${selectedIds.length} notification(s)?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', onPress: batchDeleteNotifications }
                ]
              );
            }}
          >
            <Text style={styles.batchButtonText}>
              Delete ({selectedIds.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80, // Space for batch actions
  },
  notificationContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedNotification: {
    backgroundColor: '#e3f2fd',
    borderColor: '#2196f3',
    borderWidth: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  notificationDate: {
    fontSize: 12,
    color: '#666',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#444',
    marginBottom: 8,
  },
  expandText: {
    color: '#007AFF',
    fontSize: 12,
    marginBottom: 8,
  },
  deleteButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF3B30',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginTop: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#FF3B30',
    marginBottom: 8,
  },
  retryText: {
    color: '#007AFF',
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
  batchActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#eee',
  },
  batchButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#e0e0e0',
  },
  deleteBatchButton: {
    backgroundColor: '#FF3B30',
  },
  batchButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default Notification;