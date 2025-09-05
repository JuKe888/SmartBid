import React, { useRef } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

type Props = {
  code: string;
  setCode: (value: string) => void;
  digits?: number;
};

export default function OtpInput({ code, setCode, digits = 6 }: Props) {
//   const inputs = useRef<(TextInput | null)[]>([]);
  const inputRefs = useRef<Array<TextInput | null>>([]);


  const handleChange = (text: string, index: number) => {
    const newCode = code.split('');
    newCode[index] = text;

    const updatedCode = newCode.join('');
    setCode(updatedCode);

    if (text && index < digits - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length: digits }).map((_, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputRefs.current[index] = ref;
          }}
          style={styles.input}
          keyboardType="number-pad"
          maxLength={1}
          value={code[index] || ''}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 20,
  },
  input: {
    width: 40,
    height: 50,
    borderBottomWidth: 2,
    borderColor: '#ff8500',
    textAlign: 'center',
    fontSize: 20,
    color: '#000',
  },
});
