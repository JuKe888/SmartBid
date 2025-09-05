// Text Input Field reusable component for email, password, name etc
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';
import { useTheme } from '../context/ThemeContext';

type Props = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  isPassword?: boolean;
  isEmail?: boolean;
  isNumPad?: boolean;
  isMultiline?: boolean;
  numberOfLines?: number
};

export default function TextInputField({
  label,
  value,
  onChangeText,
  isPassword,
  isEmail,
  isNumPad,
  isMultiline,
  numberOfLines
}: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const {theme} = useTheme()
  return (
    <View style={styles.container}>
      <TextInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        multiline={isMultiline}
        numberOfLines={numberOfLines}
        mode='outlined'
        keyboardType={isEmail ? 'email-address' : isNumPad? 'numeric' : 'default'} 
        secureTextEntry={isPassword && !showPassword}
        autoCapitalize="none"
        outlineColor='black'
        outlineStyle= {{borderWidth: 0.8}}
        activeOutlineColor="#ff8500"
        textColor="black"
        style={{backgroundColor: "#e8f1fa", }}
        // theme={{ colors: { placeholder: '#aaa' } }}
        right={
          isPassword ? (
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowPassword(!showPassword)}
              color="#ff8500"
            />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
});
