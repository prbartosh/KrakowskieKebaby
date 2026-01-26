import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import MainScreen from './screens/MainScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import MapScreen from './screens/MapScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';
import RestaurantDetailsScreen from './screens/RestaurantDetailsScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import FavoritesScreen from './screens/FavoritesScreen';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import SettingsScreen from './screens/SettingsScreen';
import OwnerPanel from './screens/OwnerPanel';
import AddBrandScreen from './screens/AddBrandScreen';
import EditBrandScreen from './screens/EditBrandScreen';
import AddKebabPointScreen from './screens/AddKebabPointScreen';
import EditKebabPointScreen from './screens/EditKebabPointScreen';
import ManageMenuScreen from './screens/ManageMenuScreen';
import AdminPanelScreen from './screens/AdminPanelScreen';
import { useTheme } from './context/ThemeContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const AuthStack = createNativeStackNavigator();

// Home Tabs Navigation
function HomeTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Główna') iconName = focused ? 'fast-food' : 'fast-food-outline';
          else if (route.name === 'Mapa') iconName = focused ? 'map' : 'map-outline';
          else if (route.name === 'Ranking') iconName = focused ? 'trophy' : 'trophy-outline';
          else if (route.name === 'Profil') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.cardText,
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: { backgroundColor: colors.card },
      })}
    >
      <Tab.Screen name="Główna" component={MainScreen} />
      <Tab.Screen name="Mapa" component={MapScreen} />
      <Tab.Screen name="Ranking" component={LeaderboardScreen} />
      <Tab.Screen name="Profil" component={UserProfileScreen} />
    </Tab.Navigator>
  );
}

// Main App Stack (after authentication)
function AppStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen 
        name="HomeTabs" 
        component={HomeTabs} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="Details" 
        component={RestaurantDetailsScreen} 
        options={{ title: 'Szczegóły Restauracji' }}
      />
      <Stack.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{ title: 'Ulubione Kebaby' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Ustawienia' }}
      />
      <Stack.Screen
        name="OwnerPanel"
        component={OwnerPanel}
        options={{ title: 'Panel Właściciela' }}
      />
      <Stack.Screen
        name="AddBrand"
        component={AddBrandScreen}
        options={{ title: 'Dodaj Markę' }}
      />
      <Stack.Screen
        name="EditBrand"
        component={EditBrandScreen}
        options={{ title: 'Edytuj Markę' }}
      />
      <Stack.Screen
        name="AddKebabPoint"
        component={AddKebabPointScreen}
        options={{ title: 'Dodaj Lokal' }}
      />
      <Stack.Screen
        name="EditKebabPoint"
        component={EditKebabPointScreen}
        options={{ title: 'Edytuj Lokal' }}
      />
      <Stack.Screen
        name="ManageMenu"
        component={ManageMenuScreen}
        options={{ title: 'Zarządzaj Menu' }}
      />
      <Stack.Screen
        name="AdminPanel"
        component={AdminPanelScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

// Auth Stack (Login/Register)
function AuthStackComponent() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        animationEnabled: true,
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

// Root Navigation Component
function RootNavigator() {
  const { state, sign_in, sign_up, sign_out } = useAuth();

  const { colors } = useTheme();

  if (state.isLoading) {
    // Loading screen while restoring token
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {state.userToken == null ? <AuthStackComponent /> : <AppStack />}
    </NavigationContainer>
  );
}

// Main App Component
export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { colors, theme } = useTheme();
  return (
    <ErrorBoundary>
      <StatusBar backgroundColor={colors.background} barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />
      <RootNavigator />
    </ErrorBoundary>
  );
}