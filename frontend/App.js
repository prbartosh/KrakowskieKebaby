import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Import all your screens
import MainScreen from './screens/MainScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import MapScreen from './screens/MapScreen';           // New Import
import LeaderboardScreen from './screens/LeaderboardScreen'; // New Import

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;

            if (route.name === 'Main') {
              // Using fast-food icon for the main feed
              iconName = focused ? 'fast-food' : 'fast-food-outline';
            } else if (route.name === 'Map') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'Leaderboard') {
              iconName = focused ? 'trophy' : 'trophy-outline';
            } else if (route.name === 'Profile') {
              iconName = focused ? 'person' : 'person-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: 'tomato', // You can change this color to match your brand!
          tabBarInactiveTintColor: 'gray',
        })}
      >
        {/* The order here determines the order in the bottom bar */}
        <Tab.Screen name="Main" component={MainScreen} />
        <Tab.Screen name="Map" component={MapScreen} />
        <Tab.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Tab.Screen name="Profile" component={UserProfileScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}