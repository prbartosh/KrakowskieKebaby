import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const RegisterScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { sign_up } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = 'Nazwa użytkownika jest wymagana';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Nazwa użytkownika musi mieć co najmniej 3 znaki';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email jest wymagany';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Podaj prawidłowy adres email (np. user@example.com)';
    }

    if (!formData.password) {
      newErrors.password = 'Hasło jest wymagane';
    } else {
      const passwordErrors = getPasswordValidationErrors(formData.password);
      if (passwordErrors.length > 0) {
        newErrors.password = passwordErrors[0];
      }
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Hasła nie są identyczne';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isValidEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const getPasswordValidationErrors = (password) => {
    const errors = [];
    
    if (password.length < 12) {
      errors.push('Hasło musi mieć co najmniej 12 znaków');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Hasło musi zawierać wielką literę');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Hasło musi zawierać małą literę');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Hasło musi zawierać cyfrę');
    }

    return errors;
  };

  const isPasswordValid = (password) => {
    return getPasswordValidationErrors(password).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setApiError('');
    try {
      await sign_up(formData.username.trim(), formData.email.trim(), formData.password);
      Alert.alert('Witaj!', 'Konto utworzone i zalogowano.');
      // Navigate to main app after successful registration
      setTimeout(() => {
        navigation.replace('MainApp');
      }, 500);
    } catch (error) {
      console.error('Registration error:', error);
      const message = error?.message || 'Nie udało się utworzyć konta. Spróbuj ponownie.';
      setApiError(message);
      Alert.alert('Błąd rejestracji', message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }] }>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Header */}
            <View style={styles.headerSection}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
              >
                <Ionicons name="chevron-back" size={24} color={colors.primary} />
              </TouchableOpacity>
              <Text style={[styles.title, { color: colors.text }]}>Rejestracja</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>Utwórz nowe konto</Text>
            </View>

            {/* Form */}
            <View style={styles.formSection}>
              {/* Username Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nazwa użytkownika</Text>
                <View
                  style={[
                    styles.inputContainer,
                    errors.username && styles.inputContainerError,
                    { backgroundColor: colors.card, borderColor: colors.screenBackground },
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="Wpisz nazwę użytkownika"
                    placeholderTextColor={colors.muted}
                    value={formData.username}
                    onChangeText={(text) => handleInputChange('username', text)}
                    editable={!loading}
                  />
                </View>
                {errors.username && (
                  <Text style={styles.errorText}>{errors.username}</Text>
                )}
              </View>

              {/* Email Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <View
                  style={[
                    styles.inputContainer,
                    errors.email && styles.inputContainerError,
                    { backgroundColor: colors.card, borderColor: colors.screenBackground },
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="your.email@example.com"
                    placeholderTextColor={colors.muted}
                    keyboardType="email-address"
                    value={formData.email}
                    onChangeText={(text) => handleInputChange('email', text)}
                    editable={!loading}
                  />
                </View>
                {errors.email && (
                  <Text style={styles.errorText}>{errors.email}</Text>
                )}
              </View>

              {/* Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Hasło</Text>
                <View
                  style={[
                    styles.inputContainer,
                    errors.password && styles.inputContainerError,
                    { backgroundColor: colors.card, borderColor: colors.screenBackground },
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="Min. 12 znaków, wielka i mała litera, cyfra"
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showPassword}
                    value={formData.password}
                    onChangeText={(text) => handleInputChange('password', text)}
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    disabled={!formData.password}
                  >
                    <Ionicons
                      name={showPassword ? 'eye' : 'eye-off'}
                      size={20}
                      color={formData.password ? colors.primary : colors.muted}
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password}</Text>
                )}
                {/* Password Requirements Display */}
                {formData.password && !isPasswordValid(formData.password) && (
                  <View style={styles.requirementsContainer}>
                    <View style={styles.requirementItem}>
                      <Ionicons 
                        name={formData.password.length >= 12 ? "checkmark-circle" : "close-circle"} 
                        size={16} 
                        color={formData.password.length >= 12 ? "#4CAF50" : colors.muted}
                      />
                      <Text style={[styles.requirementText, { color: colors.muted, marginLeft: 8 }]}>
                        Min. 12 znaków ({formData.password.length}/12)
                      </Text>
                    </View>
                    <View style={styles.requirementItem}>
                      <Ionicons 
                        name={/[A-Z]/.test(formData.password) ? "checkmark-circle" : "close-circle"} 
                        size={16} 
                        color={/[A-Z]/.test(formData.password) ? "#4CAF50" : colors.muted}
                      />
                      <Text style={[styles.requirementText, { color: colors.muted, marginLeft: 8 }]}>
                        Wielka litera
                      </Text>
                    </View>
                    <View style={styles.requirementItem}>
                      <Ionicons 
                        name={/[a-z]/.test(formData.password) ? "checkmark-circle" : "close-circle"} 
                        size={16} 
                        color={/[a-z]/.test(formData.password) ? "#4CAF50" : colors.muted}
                      />
                      <Text style={[styles.requirementText, { color: colors.muted, marginLeft: 8 }]}>
                        Mała litera
                      </Text>
                    </View>
                    <View style={styles.requirementItem}>
                      <Ionicons 
                        name={/[0-9]/.test(formData.password) ? "checkmark-circle" : "close-circle"} 
                        size={16} 
                        color={/[0-9]/.test(formData.password) ? "#4CAF50" : colors.muted}
                      />
                      <Text style={[styles.requirementText, { color: colors.muted, marginLeft: 8 }]}>
                        Cyfra
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Confirm Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Potwierdź hasło</Text>
                <View
                  style={[
                    styles.inputContainer,
                    errors.confirmPassword && styles.inputContainerError,
                    { backgroundColor: colors.card, borderColor: colors.screenBackground },
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="Powtórz hasło"
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showConfirmPassword}
                    value={formData.confirmPassword}
                    onChangeText={(text) =>
                      handleInputChange('confirmPassword', text)
                    }
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={!formData.confirmPassword}
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye' : 'eye-off'}
                      size={20}
                      color={formData.confirmPassword ? colors.primary : colors.muted}
                    />
                  </TouchableOpacity>
                </View>
                {errors.confirmPassword && (
                  <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                )}
              </View>

              {apiError ? <Text style={styles.errorText}>{apiError}</Text> : null}

              {/* Register Button */}
              <TouchableOpacity
                style={[
                  styles.registerButton,
                  loading && styles.registerButtonDisabled,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.cardText} size="small" />
                ) : (
                  <Text style={[styles.registerButtonText, { color: colors.cardText }]}>Zarejestruj się</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footerSection}>
              <Text style={[styles.footerText, { color: colors.muted }]}>Masz już konto?</Text>
              <TouchableOpacity onPress={() => navigation.replace('Login')}>
                <Text style={[styles.loginLink, { color: colors.primary }]}>Zaloguj się</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 30,
  },
  headerSection: {
    marginBottom: 32,
  },
  backButton: {
    marginBottom: 16,
    width: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  formSection: {
    gap: 20,
    marginBottom: 32,
  },
  inputGroup: {
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    height: 52,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputContainerError: {
    borderWidth: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
    letterSpacing: 0.2,
    color: '#d32f2f',
  },
  requirementsContainer: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requirementText: {
    fontSize: 12,
    fontWeight: '400',
  },
  registerButton: {
    borderRadius: 12,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  registerButtonDisabled: {
    opacity: 0.65,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerSection: {
    alignItems: 'center',
    gap: 10,
    marginTop: 'auto',
    marginBottom: 10,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '500',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default RegisterScreen;
