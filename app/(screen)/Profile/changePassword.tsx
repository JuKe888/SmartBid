import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, Button, Alert, StyleSheet } from 'react-native';
import { useUser, useAuth } from '@clerk/clerk-expo';
import TextInputField from '@/app/components/textInputField';
import AppButton from '@/app/components/button';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/app/context/ThemeContext';
import { router } from 'expo-router';
import { Toast } from '@/app/components/toast';

export default function ChangePasswordScreen() {
  const { user } = useUser();
  const {signOut} = useAuth()
  const {theme}= useTheme()
  const [newPassword, setNewPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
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

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', "error");
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      await user.updatePassword({ currentPassword: oldPassword, newPassword });
      showToast('Password changed successfully! Login again', "success");
      setOldPassword('')
      setNewPassword('');
      setConfirmPassword('');
      await signOut()
      router.replace("/(auth)/sign-up");
    } catch (error: any) {
      console.error(error);
      showToast(error.errors?.[0]?.message || 'Password change failed', "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.secondary}]} >

      <Text style={[{color: theme.colors.text1}, styles.header]}>Enter your old password and set a new password for your account</Text>

      <TextInputField
        label="Old Password"
        value={oldPassword}
        onChangeText={setOldPassword}
        isPassword
      />

      <TextInputField
        label="New Password"
        value={newPassword}
        onChangeText={setNewPassword}
        isPassword
      />

      <TextInputField
        label="Confirm New Password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        isPassword
      />

      <AppButton
        label='Update Password'
        onPress={handleChangePassword}
        loading={loading}
      />
      
      {/* 🔹 Toast + Banner */}
      {toastVisible && (
        <Toast message={toastMessage} type={toastType} visible={toastVisible} onHide={() => setToastVisible(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'flex-start',
  },
  header: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
});