import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const RestaurantDetailsScreen = ({ route }) => {
  // We get the specific restaurant data passed from the previous screen
  const { item } = route.params;

  return (
    <ScrollView style={styles.container}>
      <Image source={{ uri: item.image }} style={styles.image} />

      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
            <Text style={styles.title}>{item.name}</Text>
            <View style={styles.ratingBox}>
                <Ionicons name="star" size={16} color="#fff" />
                <Text style={styles.ratingText}>{item.rating}</Text>
            </View>
        </View>
        
        <Text style={styles.address}>{item.address}</Text>
        
        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Opis</Text>
        <Text style={styles.description}>{item.description}</Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Menu</Text>
        {item.menu.map((menuItem, index) => (
            <View key={index} style={styles.menuItem}>
                <Text style={styles.menuName}>{menuItem.name}</Text>
                <Text style={styles.menuPrice}>{menuItem.price}</Text>
            </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  image: {
    width: '100%',
    height: 250,
  },
  contentContainer: {
    padding: 20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30, // Pulls the white background up over the image slightly
    backgroundColor: '#fff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  ratingBox: {
    backgroundColor: '#d32f2f',
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignItems: 'center',
  },
  ratingText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 5,
  },
  address: {
    color: '#666',
    marginTop: 5,
    fontSize: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  description: {
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuName: {
    fontSize: 16,
    color: '#333',
  },
  menuPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#d32f2f',
  }
});

export default RestaurantDetailsScreen;