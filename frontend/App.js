import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack'; // New Import
import { Ionicons } from '@expo/vector-icons';

import MainScreen from './screens/MainScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import MapScreen from './screens/MapScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';
import RestaurantDetailsScreen from './screens/RestaurantDetailsScreen'; // New Import

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator(); // Create Stack

// We move the Tab logic into its own component called "HomeTabs"
function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false, // Hide the header for tabs, the screens have their own
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Główna') iconName = focused ? 'fast-food' : 'fast-food-outline';
          else if (route.name === 'Mapa') iconName = focused ? 'map' : 'map-outline';
          else if (route.name === 'Ranking') iconName = focused ? 'trophy' : 'trophy-outline';
          else if (route.name === 'Profil') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#d32f2f',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Główna" component={MainScreen} />
      <Tab.Screen name="Mapa" component={MapScreen} />
      <Tab.Screen name="Ranking" component={LeaderboardScreen} />
      <Tab.Screen name="Profil" component={UserProfileScreen} />
    </Tab.Navigator>
  );
}

// The App component now manages the Stack (Tabs + Details)
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {/* Screen 1: The entire bottom tab navigation */}
        <Stack.Screen 
          name="Home" 
          component={HomeTabs} 
          options={{ headerShown: false }} 
        />
        
        {/* Screen 2: The Details Page (hidden until we navigate to it) */}
        <Stack.Screen 
          name="Details" 
          component={RestaurantDetailsScreen} 
          options={{ title: 'Szczegóły Restauracji' }} // Polish Header Title
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}