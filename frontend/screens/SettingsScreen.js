import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { selectionChanged, mediumImpact } from '../utils/haptics';

const LANGUAGES = [
  { code: 'pl', label: 'Polski' },
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

const SettingsScreen = () => {
  const { theme, toggleTheme, colors } = useTheme();
  const { sign_out } = useAuth();
  const navigation = useNavigation();
  const [language, setLanguage] = useState('pl');

  useEffect(() => {
    const load = async () => {
      try {
        const l = await AsyncStorage.getItem('appLanguage');
        if (l) setLanguage(l);
      } catch (e) {}
    };
    load();
  }, []);

  const selectLanguage = async (code) => {
    selectionChanged();
    setLanguage(code);
    try {
      await AsyncStorage.setItem('appLanguage', code);
    } catch (e) {}
  };

  const handleToggleTheme = () => {
    mediumImpact();
    toggleTheme();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.card }] }>
      <View style={styles.row}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name={theme === 'dark' ? 'moon' : 'moon-outline'} size={22} color={colors.text} />
          <Text style={[styles.rowTitle, { color: colors.text }]}>Motyw</Text>
        </View>
        <TouchableOpacity onPress={handleToggleTheme} style={[styles.toggleButton, { backgroundColor: colors.screenBackground }]}>
          <Text style={[styles.toggleText, { color: colors.text }]}>{theme === 'dark' ? 'Ciemny' : 'Jasny'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>Język aplikacji</Text>
      </View>

      <FlatList
        data={LANGUAGES}
        keyExtractor={(i) => i.code}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.langRow, { borderBottomColor: colors.screenBackground }]} onPress={() => selectLanguage(item.code)}>
            <Text style={[styles.langText, { color: colors.text }]}>{item.label}</Text>
            {language === item.code ? (
              <Ionicons name="checkmark" size={20} color={colors.primary} />
            ) : null}
          </TouchableOpacity>
        )}
      />

      <View style={{ marginTop: 24 }} />

      <TouchableOpacity
        style={[styles.logoutButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]}
        onPress={async () => {
          try {
            await sign_out();
          } catch (e) {
            // ignore
          }
          // Try to reset the root navigator (safer when nested navigators present)
          try {
            const rootNav = navigation.getParent ? navigation.getParent() : null;
            if (rootNav && rootNav.reset) {
              rootNav.reset({ index: 0, routes: [{ name: 'Login' }] });
              return;
            }
          } catch (e) {
            // ignore
          }

          // Fallbacks
          try { navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); } catch (e) {}
          try { navigation.navigate('Login'); } catch (e) {}
        }}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.cardText} />
        <Text style={[styles.logoutText, { color: colors.cardText }]}>Wyloguj się</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowTitle: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '600',
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  toggleText: {
    color: '#333',
    fontWeight: '600',
  },
  sectionHeader: {
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomColor: '#f0f0f0',
    borderBottomWidth: 1,
  },
  langText: {
    fontSize: 16,
  },
  logoutButton: {
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d32f2f',
    padding: 12,
    borderRadius: 10,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: 8,
  },
});

export default SettingsScreen;
