import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Create the Auth Context
const AuthContext = createContext();

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = React.useReducer(
    (prevState, action) => {
      switch (action.type) {
        case 'RESTORE_TOKEN':
          return {
            ...prevState,
            userToken: action.payload,
            isLoading: false,
          };
        case 'SIGN_IN':
          return {
            ...prevState,
            isSignout: false,
            userToken: action.payload.token,
            user: action.payload.user,
          };
        case 'SIGN_OUT':
          return {
            ...prevState,
            isSignout: true,
            userToken: null,
            user: null,
          };
        case 'SIGN_UP':
          return {
            ...prevState,
            isSignout: false,
            userToken: action.payload.token,
            user: action.payload.user,
          };
      }
    },
    {
      isLoading: true,
      isSignout: false,
      userToken: null,
      user: null,
    }
  );

  // Effect to restore token on app load
  useEffect(() => {
    const bootstrapAsync = async () => {
      let userToken;
      try {
        // Restore token stored in AsyncStorage
        userToken = await AsyncStorage.getItem('userToken');
      } catch (e) {
        // Restoring token failed
      }

      dispatch({ type: 'RESTORE_TOKEN', payload: userToken });
    };

    bootstrapAsync();
  }, []);

  const authContext = {
    state,
    sign_in: async (username, password) => {
      // TODO: Call your backend API
      // const response = await authAPI.login(username, password);
      // const token = response.access_token;
      
      // For now, mock implementation
      const token = `${username}_token_${Date.now()}`;
      const user = { username, id: '1' };

      // Save token to AsyncStorage
      await AsyncStorage.setItem('userToken', token);

      dispatch({
        type: 'SIGN_IN',
        payload: { token, user },
      });

      return { token, user };
    },
    sign_up: async (username, email, password) => {
      // TODO: Call your backend API
      // const response = await authAPI.register(username, email, password);
      // const token = response.access_token;
      
      // For now, mock implementation
      const token = `${username}_token_${Date.now()}`;
      const user = { username, email, id: '1' };

      // Save token to AsyncStorage
      await AsyncStorage.setItem('userToken', token);

      dispatch({
        type: 'SIGN_UP',
        payload: { token, user },
      });

      return { token, user };
    },
    sign_out: async () => {
      // Clear token from AsyncStorage
      await AsyncStorage.removeItem('userToken');
      dispatch({ type: 'SIGN_OUT' });
    },
  };

  return (
    <AuthContext.Provider value={authContext}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use Auth Context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
