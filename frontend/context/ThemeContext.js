import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const load = async () => {
      try {
        const t = await AsyncStorage.getItem('appTheme');
        if (t) setTheme(t);
      } catch (e) {
        // ignore
      }
    };
    load();
  }, []);

  useEffect(() => {
    const save = async () => {
      try {
        await AsyncStorage.setItem('appTheme', theme);
      } catch (e) {}
    };
    save();
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const colors = theme === 'light' ? {
    // Modern light palette with vibrant accent
    background: '#f5f7fa',        // Soft light gray-blue background
    screenBackground: '#ffffff',  // Pure white
    text: '#1a202c',              // Dark text for contrast
    muted: '#718096',             // Soft gray
    primary: '#e63946',           // Modern vibrant red
    secondary: '#ff6b6b',         // Lighter red accent
    card: '#ffffff',              // White cards
    cardText: '#1a202c',          // Dark text on cards
    rating: '#ffd700',            // Gold for ratings
    selected: '#e8eef5',          // Light blue-gray selection
    border: '#e2e8f0',            // Subtle borders
  } : {
    // Modern dark palette - sleek and sophisticated
    background: '#0f172a',        // Deep blue-black background
    screenBackground: '#1e293b',  // Slightly lighter for cards
    text: '#f1f5f9',              // Soft white text
    muted: '#94a3b8',             // Medium gray-blue
    primary: '#f43f5e',           // Modern hot pink-red
    secondary: '#ff6b6b',         // Lighter vibrant red
    card: '#1e293b',              // Card background
    cardText: '#f1f5f9',          // Light text
    rating: '#fbbf24',            // Warm gold
    selected: '#334155',          // Dark slate selection
    border: '#334155',            // Subtle dark border
    rating: '#FFD700',
    selected: '#0b2433'
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
