import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native'; // Import hook
import { useTheme } from '../context/ThemeContext';

const RestaurantCard = ({ item }) => {
  const navigation = useNavigation(); // Access navigation
  const { colors } = useTheme();

  const imageUri = item.image || item.photo_url || 'https://via.placeholder.com/600x400?text=Kebab';
  const rating = item.rating ?? '—';
  const address = item.address || item.phone_number || 'Adres nieznany';

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => navigation.navigate('Details', { item })}
    >
      <Image source={{ uri: imageUri }} style={styles.image} />

      <View style={styles.infoContainer}>
        <View style={styles.headerRow}>
            <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={16} color={colors.rating} />
              <Text style={[styles.rating, { color: colors.rating }]}>{rating}</Text>
            </View>
        </View>
        <Text style={[styles.address, { color: colors.muted }]}>{address}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 15, // Rounded corners
    marginBottom: 15,
    overflow: 'hidden', // Ensures image doesn't bleed out of corners
    
    // Shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    
    // Shadow for Android
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 150,
  },
  infoContainer: {
    padding: 15,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    marginLeft: 5,
    fontWeight: 'bold',
  },
  address: {
    color: '#666',
    fontSize: 14,
  },
});

export default RestaurantCard;