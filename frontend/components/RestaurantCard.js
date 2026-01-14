import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native'; // Import hook
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { favoriteAPI } from '../services/api';

const RestaurantCard = ({ item }) => {
  const navigation = useNavigation(); // Access navigation
  const { colors } = useTheme();
  const { state } = useAuth();

  const imageUri = item.image || item.photo_url || 'https://via.placeholder.com/600x400?text=Kebab';
  const rating = item.rating ?? '—';
  const address = item.address || item.phone_number || 'Adres nieznany';
  const [isFavorite, setIsFavorite] = useState(!!item.is_favorite);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartScaleAnim = useRef(new Animated.Value(1)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  // Shimmer animation for loading images
  useEffect(() => {
    if (!imageLoaded) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmerAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(shimmerAnim, {
            toValue: 0,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [imageLoaded]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const toggleFavorite = async () => {
    if (!state?.userToken) {
      navigation.navigate('Login');
      return;
    }

    // Heart animation
    Animated.sequence([
      Animated.spring(heartScaleAnim, {
        toValue: 1.4,
        friction: 3,
        useNativeDriver: true,
      }),
      Animated.spring(heartScaleAnim, {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      setIsFavorite(prev => !prev);
      if (!isFavorite) {
        await favoriteAPI.add(item.id, state.userToken);
      } else {
        await favoriteAPI.remove(item.id, state.userToken);
      }
    } catch (e) {
      // revert on error
      setIsFavorite(prev => !prev);
    }
  };

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-300, 300],
  });

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card }]}
        onPress={() => navigation.navigate('Details', { item })}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: imageUri }} 
            style={styles.image}
            onLoad={() => setImageLoaded(true)}
          />
          {!imageLoaded && (
            <Animated.View
              style={[
                styles.shimmerOverlay,
                {
                  transform: [{ translateX: shimmerTranslate }],
                },
              ]}
            />
          )}
        </View>

        <TouchableOpacity style={styles.favoriteButton} onPress={toggleFavorite}>
          <Animated.View style={{ transform: [{ scale: heartScaleAnim }] }}>
            <Ionicons 
              name={isFavorite ? 'heart' : 'heart-outline'} 
              size={22} 
              color={isFavorite ? colors.primary : colors.text} 
            />
          </Animated.View>
        </TouchableOpacity>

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
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    
    // Modern shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    
    // Modern shadow for Android
    elevation: 4,
  },
  imageContainer: {
    width: '100%',
    height: 160,
    backgroundColor: '#e0e0e0',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#e0e0e0',
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 100,
  },
  favoriteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.06)'
  },
  infoContainer: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 12,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.03)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rating: {
    fontWeight: '700',
    fontSize: 14,
  },
  address: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
});

export default RestaurantCard;