// components/SearchBar.tsx
import React from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onPress: () => void;
  placeholder?: string;
  containerStyle?: object;
  inputStyle?: object;
  iconColor?: string;
};

export default function SearchBar({
  value,
  onChangeText,
  onPress,
  placeholder = 'Search',
  containerStyle = {},
  inputStyle = {},
  iconColor = '#ff8500',
}: Props) {
  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        placeholder={placeholder}
        placeholderTextColor="#aaa"
        value={value}
        onChangeText={onChangeText}
        style={[styles.input, inputStyle]}
      />
      <TouchableOpacity onPress={onPress}>
        <Feather 
          name="search" 
          size={20} 
          color={iconColor} 
          style={styles.icon} 
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 2,
    flex:1,
    alignItems: 'center',
    borderWidth: 0.8,
    borderColor: "black",
    backgroundColor: "#e8f1fa"
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "black",
    // paddingHorizontal: 8,
  },
  icon: {
    marginRight: 8,
    marginLeft: 8
  },
});