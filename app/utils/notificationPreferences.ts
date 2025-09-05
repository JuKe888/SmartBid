import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'notificationPreferences';

export type NotificationPrefs = {
  reminders: boolean;
  bids: boolean;
  orders: boolean;
  listings: boolean;
};

// Save preferences
export const saveNotificationPreferences = async (prefs: NotificationPrefs) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save preferences:', err);
  }
};

// Load preferences
export const loadNotificationPreferences = async (): Promise<NotificationPrefs | null> => {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json ? JSON.parse(json) : null;
  } catch (err) {
    console.error('Failed to load preferences:', err);
    return null;
  }
};