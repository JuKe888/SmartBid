import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

type Props = {
  text: string;
  onPress: () => void;
  iconColor?: string;
  iconSize?: number;
};

export default function TextWithIconButton({
  text,
  onPress,
  iconColor = "#ff7d00",
  iconSize = 32,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{text}</Text>
      <TouchableOpacity style={styles.iconButton} onPress={onPress}>
        <MaterialIcons name="arrow-right-alt" size={iconSize} color={iconColor} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    marginVertical: 12,
    alignItems: "center",
    justifyContent: 'flex-end',
    gap: 10
  },
  text: {
    fontSize: 16,
    color: "black",
  },
  iconButton: {
    alignSelf: "center"
  },
});
