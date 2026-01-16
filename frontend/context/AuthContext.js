import React, { createContext, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI } from '../services/api';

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
            userToken: action.payload?.token || null,
            user: action.payload?.user || null,
            isLoading: false,
          };
        case 'SIGN_IN':
        case 'SIGN_UP':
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
        default:
          return prevState;
      }
    },
    {
      isLoading: true,
      isSignout: false,
      userToken: null,
      user: null,
    }
  );

  // Helper to fetch user and role
  const fetchUserAndRole = async (token) => {
    try {
      const userData = await authAPI.getMe(token);
      try {
        // Try to fetch detailed role info
        const roleData = await authAPI.getRole(token);
        // Merge role data into user object. 
        // Assuming roleData is like {"OWNER": 3} or just an ID
        return { ...userData, roleDetails: roleData };
      } catch (roleError) {
        console.warn("Could not fetch extra role details:", roleError);
        return userData;
      }
    } catch (error) {
      throw error;
    }
  };

  // Effect to restore token on app load
  useEffect(() => {
    const bootstrapAsync = async () => {
      let userToken = null;
      let user = null;

      try {
        userToken = await AsyncStorage.getItem('userToken');
        if (userToken) {
          user = await fetchUserAndRole(userToken);
        }
      } catch (e) {
        // If token is invalid, clean up and continue without auth
        await AsyncStorage.removeItem('userToken');
        userToken = null;
        user = null;
      }

      dispatch({ type: 'RESTORE_TOKEN', payload: { token: userToken, user } });
    };

    bootstrapAsync();
  }, []);

  const performSignIn = async (username, password) => {
    const { access_token: token } = await authAPI.login(username, password);
    await AsyncStorage.setItem('userToken', token);
    
    const user = await fetchUserAndRole(token);

    dispatch({ type: 'SIGN_IN', payload: { token, user } });
    return { token, user };
  };

  const performSignUp = async (username, email, password) => {
    await authAPI.register(username, email, password);
    return performSignIn(username, password);
  };

  const authContext = {
    state,
    sign_in: performSignIn,
    sign_up: performSignUp,
    sign_out: async () => {
      // Clear token from AsyncStorage
      await AsyncStorage.removeItem('userToken');
      dispatch({ type: 'SIGN_OUT' });
    },
    refreshUser: async () => {
      if (state.userToken) {
        try {
          const user = await fetchUserAndRole(state.userToken);
          dispatch({ type: 'SIGN_IN', payload: { token: state.userToken, user } });
        } catch (e) {
          // If refresh fails, token might be invalid
          await AsyncStorage.removeItem('userToken');
          dispatch({ type: 'SIGN_OUT' });
        }
      }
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
