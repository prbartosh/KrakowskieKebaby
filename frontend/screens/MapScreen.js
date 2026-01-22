import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Text, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import MapView, { Marker, Callout, PROVIDER_GOOGLE } from 'react-native-maps';
import { restaurantAPI } from '../services/api';

const MapScreen = ({ navigation }) => {
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [userLocation, setUserLocation] = useState(null);
    
    // Center on Kraków Main Square (Rynek Główny)
    const initialRegion = {
      latitude: 50.0614, 
      longitude: 19.9365,
      latitudeDelta: 0.05, // Zoom level optimized for city view
      longitudeDelta: 0.05,
    };
    
    const { colors } = useTheme();
    const { state } = useAuth();

    const loadRestaurants = useCallback(async () => {
      try {
        setLoading(true);
        setError('');
        const data = await restaurantAPI.getAll(state?.userToken);
        // Filter only restaurants that have valid coordinates
        const validRestaurants = (data || []).filter(r => 
          r.address?.latitude != null && 
          r.address?.longitude != null
        );
        setRestaurants(validRestaurants);
      } catch (err) {
        console.error('Map load error:', err);
        setError(err?.message || 'Nie udało się załadować restauracji');
      } finally {
        setLoading(false);
      }
    }, [state?.userToken]);

    useEffect(() => {
      loadRestaurants();
    }, [loadRestaurants]);

    const handleMarkerPress = (restaurant) => {
      // Navigate to the Details screen defined in the parent stack
      const parentNav = navigation?.getParent ? navigation.getParent() : navigation;
      parentNav?.navigate?.('Details', { item: restaurant });
    };

    const retryLoad = () => {
      loadRestaurants();
    };

    if (loading) {
      return (
        <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
          <View style={[styles.centerContainer, { backgroundColor: colors.screenBackground }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.text }]}>Ładowanie mapy...</Text>
          </View>
        </SafeAreaView>
      );
    }

    if (error) {
      return (
        <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
          <View style={[styles.centerContainer, { backgroundColor: colors.screenBackground }]}>
            <Text style={[styles.errorText, { color: colors.text }]}>❌ {error}</Text>
            <TouchableOpacity 
              style={[styles.retryButton, { backgroundColor: colors.primary }]} 
              onPress={retryLoad}
            >
              <Text style={styles.retryButtonText}>Spróbuj ponownie</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}> 
        <View style={[styles.container, { backgroundColor: colors.screenBackground }]}> 
          <MapView 
            style={styles.map} 
            initialRegion={initialRegion}
            provider={PROVIDER_GOOGLE}
            showsUserLocation={true}
            showsMyLocationButton={true}
          >
          {restaurants.map((restaurant) => {
            const coordinate = {
              latitude: restaurant.address.latitude,
              longitude: restaurant.address.longitude
            };
            
            // Calculate average rating from reviews
            const avgRating = restaurant.reviews?.length > 0
              ? (restaurant.reviews.reduce((sum, r) => sum + (r.general_stars || 0), 0) / restaurant.reviews.length).toFixed(1)
              : 'Brak ocen';

            return (
              <Marker
                key={restaurant.id}
                coordinate={coordinate}
                title={restaurant.name}
                description={`${restaurant.brand?.name || ''} • ${avgRating} ⭐`}
                pinColor={colors.primary}
                onPress={() => handleMarkerPress(restaurant)}
              >
                <Callout onPress={() => handleMarkerPress(restaurant)}>
                  <View style={styles.calloutContainer}>
                    <Text style={styles.calloutTitle}>{restaurant.name}</Text>
                    {restaurant.brand?.name && (
                      <Text style={styles.calloutBrand}>{restaurant.brand.name}</Text>
                    )}
                    <Text style={styles.calloutRating}>⭐ {avgRating}</Text>
                    {restaurant.address && (
                      <Text style={styles.calloutAddress}>
                        {restaurant.address.street}, {restaurant.address.city}
                      </Text>
                    )}
                    <Text style={styles.calloutTap}>Dotknij, aby zobaczyć szczegóły</Text>
                  </View>
                </Callout>
              </Marker>
            );
          })}
          </MapView>
          
          {/* Info badge showing number of restaurants */}
          <View style={[styles.infoBadge, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.infoBadgeText, { color: colors.text }]}>
              📍 {restaurants.length} {restaurants.length === 1 ? 'restauracja' : 'restauracji'}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  };

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  calloutContainer: {
    maxWidth: 220,
    padding: 8,
  },
  calloutTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
    color: '#333',
  },
  calloutBrand: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  calloutRating: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  calloutAddress: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  calloutTap: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
  infoBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  infoBadgeText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MapScreen;