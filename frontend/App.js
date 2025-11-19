import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import MainScreen from './screens/MainScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import MapScreen from './screens/MapScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;

            // Update logic to match Polish names
            if (route.name === 'Główna') {
              iconName = focused ? 'fast-food' : 'fast-food-outline';
            } else if (route.name === 'Mapa') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'Ranking') {
              iconName = focused ? 'trophy' : 'trophy-outline';
            } else if (route.name === 'Profil') {
              iconName = focused ? 'person' : 'person-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#d32f2f', // A "spicy red" color for Kebab theme
          tabBarInactiveTintColor: 'gray',
        })}
      >
        <Tab.Screen name="Główna" component={MainScreen} />
        <Tab.Screen name="Mapa" component={MapScreen} />
        <Tab.Screen name="Ranking" component={LeaderboardScreen} />
        <Tab.Screen name="Profil" component={UserProfileScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}