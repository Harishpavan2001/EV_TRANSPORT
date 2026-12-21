import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';

import { EVColors, EVRadius } from '@/constants/evTheme';

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  leftIcon?: React.ReactNode;
  isPassword?: boolean;
  darkLabel?: boolean;
}

export function FormField({
  label,
  error,
  leftIcon,
  isPassword = false,
  darkLabel = false,
  multiline,
  style,
  ...rest
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, darkLabel && { color: '#E2E8F0' }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputContainer,
          multiline && styles.multilineContainer,
          focused && styles.focused,
          !!error && styles.errorBorder,
        ]}>
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={EVColors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.multilineInput, style]}
          {...rest}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={10}
            style={styles.eyeButton}>
            {showPassword ? (
              <EyeOff size={18} color={EVColors.textMuted} />
            ) : (
              <Eye size={18} color={EVColors.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: EVColors.borderStrong,
    borderRadius: EVRadius.md,
    paddingHorizontal: 13,
    minHeight: 50,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: 11,
    minHeight: 108,
  },
  focused: {
    borderColor: EVColors.electric,
    backgroundColor: '#FFFFFF',
  },
  errorBorder: {
    borderColor: EVColors.danger,
    backgroundColor: EVColors.dangerSoft,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: EVColors.textPrimary,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 86,
    paddingVertical: 0,
  },
  eyeButton: {
    marginLeft: 8,
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    color: EVColors.danger,
    fontWeight: '500',
  },
});
