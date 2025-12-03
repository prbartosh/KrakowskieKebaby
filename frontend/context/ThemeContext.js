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
    background: '#f8f8f8',
    screenBackground: '#fff',
    text: '#333',
    muted: '#666',
    primary: '#d32f2f',
    card: '#fff',
    cardText: '#000',
    rating: '#f1c40f',
    selected: '#f0f0f0'
  } : {
    // Dark / navy palette (darker, very deep navy with blacker top feel)
    background: '#01060a',        // almost-black navy background
    screenBackground: '#07121a',  // slightly lighter very dark navy for cards/inputs
    text: '#ffffff',              // pure white for main text in dark mode
    muted: '#8ea0b0',             // subdued bluish-gray for secondary text
    primary: '#1DA1F2',           // Twitter-like blue accent
    card: '#07121a',              // card background slightly lighter than main bg
    cardText: '#ffffff',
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
