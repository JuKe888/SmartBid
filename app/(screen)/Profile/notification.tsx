import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Switch } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import Collapsible from 'react-native-collapsible';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from '@clerk/clerk-expo';
import { useTheme } from '@/app/context/ThemeContext';

type NotificationItem = {
  id: string;
  label: string;
  description?: string;
  enabled: boolean;
};

type NotificationGroup = {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  enabled: boolean;
  items: NotificationItem[];
};

const STORAGE_KEY = '@notification_preferences';
const COLLAPSE_KEY = '@notification_collapsed';

const NotificationSettingsScreen = () => {
  const [notificationGroups, setNotificationGroups] = useState<NotificationGroup[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<{ [key: string]: boolean }>({});
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useUser();
  const userId = user?.id ?? 'guest';
  const { theme } = useTheme();

  // Load preferences & collapse state
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        const collapseStored = await AsyncStorage.getItem(COLLAPSE_KEY);
        if (stored) {
          setNotificationGroups(JSON.parse(stored));
        } else {
          setNotificationGroups(defaultNotificationGroups);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultNotificationGroups));
        }
        if (collapseStored) {
          setCollapsedGroups(JSON.parse(collapseStored));
        }
      } catch (err) {
        console.error('Failed to load preferences', err);
        setNotificationGroups(defaultNotificationGroups);
      } finally {
        setIsLoading(false);
      }
    };
    loadPreferences();
  }, []);

  const savePreferences = async (groups: NotificationGroup[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
    } catch (err) {
      console.error('Failed to save preferences', err);
    }
  };

  const saveCollapseState = async (state: { [key: string]: boolean }) => {
    try {
      await AsyncStorage.setItem(COLLAPSE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save collapse state', err);
    }
  };

  const toggleCollapse = (groupId: string) => {
    const newCollapsedState = {
      ...collapsedGroups,
      [groupId]: !collapsedGroups[groupId],
    };
    setCollapsedGroups(newCollapsedState);
    saveCollapseState(newCollapsedState);
  };

  const updateBackend = async (
    userId: string,
    category: string,
    subSettingId: string | null,
    enabled: boolean
  ) => {
    try {
      const response = await fetch(
        'https://enrjlk6s9b.execute-api.us-west-2.amazonaws.com/notdevtog/notificationSettingsToggle',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            category,
            subSettingId,
            enabled,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to update setting');
      console.log('Backend update successful:', data);
      return true;
    } catch (error) {
      console.error('API Error:', error);
      Alert.alert('Error', 'Failed to save changes. Please try again.');
      return false;
    }
  };

  const toggleItem = async (groupId: string, itemId: string) => {
    const originalGroups = [...notificationGroups];
    try {
      const updatedGroups = notificationGroups.map(group => {
        if (group.id === groupId) {
          const updatedItems = group.items.map(item =>
            item.id === itemId ? { ...item, enabled: !item.enabled } : item
          );
          const groupEnabled = updatedItems.some(item => item.enabled);
          return { ...group, enabled: groupEnabled, items: updatedItems };
        }
        return group;
      });

      setNotificationGroups(updatedGroups);
      await savePreferences(updatedGroups);

      const item = updatedGroups.find(g => g.id === groupId)?.items.find(i => i.id === itemId);
      const fullSubSettingId = `${groupId}:${itemId}`;
      const success = await updateBackend(userId, groupId, fullSubSettingId, item?.enabled ?? false);
      if (!success) {
        setNotificationGroups(originalGroups);
        await savePreferences(originalGroups);
      }
    } catch (error) {
      setNotificationGroups(originalGroups);
      await savePreferences(originalGroups);
    }
  };

  const toggleGroup = async (groupId: string) => {
    const originalGroups = [...notificationGroups];
    const group = notificationGroups.find(g => g.id === groupId);
    if (!group) return;

    const newEnabled = !group.enabled;
    const updatedGroup = {
      ...group,
      enabled: newEnabled,
      items: group.items.map(item => ({ ...item, enabled: newEnabled })),
    };

    const updatedGroups = notificationGroups.map(g => (g.id === groupId ? updatedGroup : g));
    setNotificationGroups(updatedGroups);
    await savePreferences(updatedGroups);

    const success = await updateBackend(userId, groupId, null, newEnabled);
    if (!success) {
      setNotificationGroups(originalGroups);
      await savePreferences(originalGroups);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.secondary }}>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 16, color: theme.colors.text }}>
            Loading your preferences...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.secondary }}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={[styles.screenSubtitle, { color: theme.colors.Title }]}>
          Customize how we notify you
        </Text>

        {notificationGroups.map(group => (
          <View key={group.id} style={[styles.groupContainer, { backgroundColor: theme.colors.card }]}>
            {/* HEADER */}
            <TouchableOpacity style={styles.groupHeader} onPress={() => toggleCollapse(group.id)}>
              <View style={styles.groupIcon}>
                <MaterialIcons
                  name={group.icon}
                  size={24}
                  color={group.enabled ? '#ff7d00' : '#6c757d'}
                />
              </View>
              <View style={styles.groupText}>
                <Text
                  style={[
                    styles.groupTitle,
                    { color: theme.colors.Title },
                    !group.enabled && styles.disabledText,
                  ]}
                >
                  {group.title}
                </Text>
                <Text style={{ fontSize: 14, color: theme.colors.text1 }}>
                  {group.description}
                </Text>
              </View>
              <MaterialIcons
                name={collapsedGroups[group.id] ? 'keyboard-arrow-down' : 'keyboard-arrow-up'}
                size={24}
                color={theme.colors.text}
              />
              <Switch
                value={group.enabled}
                onValueChange={() => toggleGroup(group.id)}
                color="#ff7d00"
                thumbColor={group.enabled ? '#fff' : '#f8f9fa'}
              />
            </TouchableOpacity>

            {/* COLLAPSIBLE CONTENT */}
            <Collapsible collapsed={collapsedGroups[group.id]}>
              {group.items.map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemContainer,
                    { borderColor: theme.colors.divider },
                    index === 0 && styles.firstItem,
                    !group.enabled && styles.disabledItem,
                  ]}
                >
                  <View style={styles.itemText}>
                    <Text
                      style={[
                        { fontSize: 14, color: theme.colors.text },
                        !group.enabled && styles.disabledText,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.description && (
                      <Text style={{ fontSize: 12, color: theme.colors.text1 }}>
                        {item.description}
                      </Text>
                    )}
                  </View>
                  <Switch
                    value={group.enabled && item.enabled}
                    onValueChange={() => toggleItem(group.id, item.id)}
                    disabled={!group.enabled}
                    color="#ff7d00"
                    thumbColor={group.enabled && item.enabled ? '#fff' : '#f8f9fa'}
                  />
                </View>
              ))}
            </Collapsible>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const defaultNotificationGroups: NotificationGroup[] = [
  {
    id: 'bidding',
    title: 'Bidding Activity',
    description: 'Updates about your bids and auctions',
    icon: 'gavel',
    enabled: true,
    items: [
      { id: 'auction_starting', label: 'Auction about to start', description: 'Get notified when auctions you saved are starting soon', enabled: true },
      { id: 'outbid', label: 'When you get outbid', description: 'Immediate notification when someone outbids you', enabled: true },
      { id: 'win', label: "When you win", description: 'Celebrate your auction wins', enabled: true },
      { id: 'auction_ending', label: 'Auction ending soon', description: 'Reminder when auctions you bid on are closing', enabled: true },
    ],
  },
  {
    id: 'orders',
    title: 'Orders & Shipping',
    description: 'Updates about your purchases',
    icon: 'local-shipping',
    enabled: true,
    items: [
      { id: 'order_confirmed', label: 'Order confirmation', enabled: true },
      { id: 'shipping_update', label: 'Shipping updates', enabled: true },
      { id: 'delivery', label: 'Delivery notifications', enabled: true },
    ],
  },
  {
    id: 'account',
    title: 'Account Activity',
    description: 'Important account notifications',
    icon: 'account-circle',
    enabled: true,
    items: [
      { id: 'security', label: 'Security alerts', enabled: true },
      { id: 'password', label: 'Password changes', enabled: true },
      { id: 'payment', label: 'Payment updates', enabled: true },
    ],
  },
  {
    id: 'reminders',
    title: 'Reminders & Tips',
    description: 'Daily info for users',
    icon: 'notifications-active',
    enabled: true,
    items: [
      { id: 'bidding_reminder', label: 'Tips on Bidding', enabled: true },
      { id: 'payment_reminder', label: 'Tips on Payment', enabled: true },
      { id: 'referral_reminder', label: 'Tips on Friends Referral', enabled: true },
    ],
  },
];

const styles = StyleSheet.create({
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  screenSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  groupContainer: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 0.2,
    borderColor: 'black',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupIcon: {
    marginRight: 10,
  },
  groupText: {
    flex: 1,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  firstItem: {
    borderTopWidth: 0,
  },
  itemText: {
    flex: 1,
  },
  disabledText: {
    color: '#777',
  },
  disabledItem: {
    opacity: 0.6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default NotificationSettingsScreen;
