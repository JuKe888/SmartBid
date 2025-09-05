import React, { useState } from 'react';
import { View, Text, TextInput, Button, Alert, StyleSheet } from 'react-native';
import { useUser } from '@clerk/clerk-expo';
import TextInputField from '@/app/components/textInputField';
import AppButton from '@/app/components/button';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/app/context/ThemeContext';

export default function ChangePasswordScreen() {
  const { user } = useUser();
  const {theme}= useTheme()
  const [newPassword, setNewPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match');
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      await user.updatePassword({ currentPassword: oldPassword, newPassword });
      Alert.alert('Success', 'Password changed successfully');
      setOldPassword('')
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.errors?.[0]?.message || 'Password change failed');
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