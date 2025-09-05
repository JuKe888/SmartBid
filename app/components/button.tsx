import React from 'react';
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  mode?: 'contained' | 'outlined';
};

export default function AppButton({
  label,
  onPress,
  disabled,
  loading,
  mode = 'contained', // default to 'contained'
}: Props) {
  const isContained = mode === 'contained';

  return (
    <Button
      mode={mode}
      onPress={onPress}
      disabled={disabled}
      loading={loading}
      contentStyle={styles.content}
      labelStyle={[styles.label, !isContained && styles.outlinedLabel]}
      style={[styles.button, !isContained && styles.outlinedButton]}
    >
      {label}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    marginTop: 12,
    backgroundColor: '#ff7d00',
  },
  outlinedButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ff7d00',
  },
  content: {
    paddingVertical: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  outlinedLabel: {
    color: '#ff7d00',
  },
});
