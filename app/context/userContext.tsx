import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';

type User = {
  userId: string;
  username: string;
  profilePicUrl: string | null;
  updatedAt: string;
  email: string;
  contact: number | null;
  additionalContact?: number | null;
};

type UserContextType = {
  user: User | null;
  fetchUserData: () => Promise<void>;
  saveUserData: (data: User) => Promise<void>; // new
  isLoading: boolean;
};

const UserContext = createContext<UserContextType>({
  user: null,
  fetchUserData: async () => {},
  saveUserData: async () => {},
  isLoading: false,
});

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { getToken, userId } = useAuth();

  // 🔹 Save user data locally (after profile update or fetch)
  const saveUserData = async (data: User) => {
    try {
      setUser(data);
      await AsyncStorage.setItem("userData", JSON.stringify(data));
    } catch (err) {
      console.error("Failed to save user data locally:", err);
    }
  };

  // 🔹 Fetch user data from backend
  const fetchUserData = async () => {
    if (!userId) {
      setUser(null);
      return;
    }

    try {
      setIsLoading(true);
      const token = await getToken();
      console.log('Fetching user data for userId:', userId);

      const response = await axios.get(
        `https://n24pach9il.execute-api.us-west-2.amazonaws.com/prod/editProfile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: { userId },
        }
      );

      const fetchedUser = response.data.user;
      await saveUserData(fetchedUser); // ✅ Save to AsyncStorage
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        console.warn('User profile not found in DB (expected for new users):', error.message);
      } else {
        console.error('Failed to fetch user data, using cached version if available:', error);
      }

      // 🔹 Try to load cached data if API fails
      try {
        const cachedUser = await AsyncStorage.getItem("userData");
        if (cachedUser) {
          setUser(JSON.parse(cachedUser));
        }
      } catch (err) {
        console.error("Failed to load cached user data:", err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 🔹 Load cached data on startup
  useEffect(() => {
    (async () => {
      try {
        const cachedUser = await AsyncStorage.getItem("userData");
        if (cachedUser) {
          setUser(JSON.parse(cachedUser));
        }
      } catch (err) {
        console.error("Failed to load cached user data on init:", err);
      }
    })();
  }, []);

  // 🔹 Refetch when userId changes (login/logout)
  useEffect(() => {
    if (userId) fetchUserData();
  }, [userId]);

  return (
    <UserContext.Provider value={{ user, fetchUserData, saveUserData, isLoading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
