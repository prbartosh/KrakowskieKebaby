import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { localFavorites } from '../services/localFavorites';
import { isRestaurantOpen } from '../services/api';
import { lightImpact, successNotification, errorNotification } from '../utils/haptics';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const getFullImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BASE_URL}${cleanPath}`;
};

// Tag emoji mapping
const TAG_EMOJIS = {
  'halal': '🕋', 'vegan': '🥬', 'vege': '🥬', 'vegetarian': '🥬',
  'spicy': '🌶️', 'ostre': '🌶️', 'xxl': '🍖', 'duży': '🍖',
  'nocne': '🌙', 'late': '🌙', 'tanie': '💰', 'budget': '💰',
  'premium': '⭐', 'dostawa': '🚚', 'delivery': '🚚', 'kebab': '🥙',
  'falafel': '🧆', 'kurczak': '🍗', 'chicken': '🍗', 'wołowina': '🥩', 
  'beef': '🥩', 'baranina': '🐑', 'lamb': '🐑', 'mieszane': '🍖',
  'mix': '🍖', 'wegetariański': '🥬', 'pikantny': '🌶️',
};

const getTagEmoji = (tagName) => {
  const lower = (tagName || '').toLowerCase();
  return TAG_EMOJIS[lower] || '🏷️';
};

const RestaurantCard = ({ item, onFavoriteToggle, index = 0 }) => {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { state } = useAuth();
  
  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  const heartBounce = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslateY = useRef(new Animated.Value(30)).current;

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.spring(cardTranslateY, {
        toValue: 0,
        tension: 50,
        friction: 8,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const animateHeart = (adding) => {
    if (adding) {
      // Burst animation when adding to favorites
      Animated.sequence([
        Animated.timing(heartScale, {
          toValue: 0.6,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(heartScale, {
          toValue: 1.3,
          tension: 200,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.spring(heartScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Subtle shrink when removing
      Animated.sequence([
        Animated.timing(heartScale, {
          toValue: 0.8,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(heartScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  // Get the LAST photo from the array (most recently added)
  const rawImageUri = (item.photos && item.photos.length > 0) 
    ? item.photos[item.photos.length - 1].url 
    : (item.image || item.photo_url);

  const imageUri = getFullImageUrl(rawImageUri) || 'https://via.placeholder.com/600x400?text=Kebab';

  // Use average_rating from backend if available, fallback to rating
  const rating = item.average_rating ?? item.rating ?? item._rating ?? null;
  const displayRating = rating !== null && rating !== undefined ? parseFloat(rating).toFixed(1) : '—';
  
  const address = (typeof item.address === 'object' && item.address !== null)
    ? `${item.address.street || ''}, ${item.address.city || ''}`
    : (item.address || item.phone_number || 'Adres nieznany');
  const [isFavorite, setIsFavorite] = useState(!!item.is_favorite);

  // Use tags from backend - show ALL tags
  const tags = React.useMemo(() => {
    if (Array.isArray(item.tags) && item.tags.length > 0) {
      return item.tags.map(tag => ({
        emoji: getTagEmoji(tag),
        label: tag
      }));
    }
    return [];
  }, [item.tags]);

  // Get menu summary from backend data
  const menuSummary = React.useMemo(() => {
    if (!item.menu || !item.menu.categories) return null;
    
    let totalItems = 0;
    let minPrice = Infinity;
    let maxPrice = 0;
    
    item.menu.categories.forEach(category => {
      if (category.menu_items) {
        category.menu_items.forEach(menuItem => {
          totalItems++;
          const price = parseFloat(menuItem.price);
          if (price < minPrice) minPrice = price;
          if (price > maxPrice) maxPrice = price;
        });
      }
    });
    
    if (totalItems === 0) return null;
    
    return {
      itemCount: totalItems,
      categoryCount: item.menu.categories.length,
      priceRange: minPrice === maxPrice 
        ? `${minPrice.toFixed(0)} zł`
        : `${minPrice.toFixed(0)}-${maxPrice.toFixed(0)} zł`
    };
  }, [item.menu]);

  // Check if restaurant is currently open
  const openStatus = React.useMemo(() => {
    // If _isOpen was passed from filtered list, use it
    if (item._isOpen !== undefined) return item._isOpen;
    // Otherwise compute it
    return isRestaurantOpen(item.opening_hours);
  }, [item.opening_hours, item._isOpen]);

  React.useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const fav = await localFavorites.isFavorite(item.id, state?.userToken);
        if (mounted) setIsFavorite(fav);
      } catch {}
    };
    check();
    return () => { mounted = false; };
  }, [item.id, state?.userToken]);

  const toggleFavorite = async () => {
    if (!state?.userToken) {
      navigation.navigate('Login');
      return;
    }
    try {
      lightImpact();
      const wasNotFavorite = !isFavorite;
      setIsFavorite(prev => !prev);
      animateHeart(wasNotFavorite);
      if (wasNotFavorite) {
        await localFavorites.add(item, state.userToken);
        successNotification();
        if (onFavoriteToggle) onFavoriteToggle('Dodano do ulubionych', 'success');
      } else {
        await localFavorites.remove(item.id, state.userToken);
        successNotification();
        if (onFavoriteToggle) onFavoriteToggle('Usunięto z ulubionych', 'success');
      }
    } catch (e) {
      errorNotification();
      setIsFavorite(prev => !prev);
      if (onFavoriteToggle) onFavoriteToggle(e?.message || 'Wystąpił błąd', 'error');
    }
  };

  return (
    <Animated.View style={{ 
      opacity: cardOpacity, 
      transform: [
        { translateY: cardTranslateY },
        { scale: scaleAnim }
      ] 
    }}>
      <Pressable
        style={[styles.card, { backgroundColor: colors.card }]}
        onPress={() => navigation.navigate('Details', { item })}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <Image source={{ uri: imageUri }} style={styles.image} />
      
        {/* Open/Closed Badge */}
        {openStatus !== null && (
          <View style={[
            styles.openBadge,
            { backgroundColor: openStatus ? '#22c55e' : '#ef4444' }
          ]}>
            <View style={[styles.openDot, { backgroundColor: openStatus ? '#86efac' : '#fca5a5' }]} />
            <Text style={styles.openBadgeText}>
              {openStatus ? 'Otwarte' : 'Zamknięte'}
            </Text>
          </View>
        )}
      
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={toggleFavorite}
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
        >
          <Animated.View style={{ transform: [{ scale: heartScale }] }}>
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
              <Text style={[styles.rating, { color: colors.rating }]}>{displayRating}</Text>
            </View>
          </View>
          <Text style={[styles.address, { color: colors.muted }]}>{address}</Text>
        
          {/* Menu Summary */}
          {menuSummary && (
            <View style={[styles.menuSummary, { backgroundColor: colors.screenBackground }]}>
              <Ionicons name="restaurant-outline" size={14} color={colors.primary} />
              <Text style={[styles.menuSummaryText, { color: colors.text }]}>
                {menuSummary.itemCount} pozycji • {menuSummary.priceRange}
              </Text>
            </View>
          )}
        
          {/* Tag Badges - Show all tags */}
          {tags.length > 0 && (
            <View style={styles.tagContainer}>
              {tags.map((tag, idx) => (
                <View key={idx} style={[styles.tagBadge, { backgroundColor: colors.border }]}>
                  <Text style={styles.tagBadgeEmoji}>{tag.emoji}</Text>
                  <Text style={[styles.tagBadgeText, { color: colors.text }]}>{tag.label}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Pressable>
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
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#e0e0e0',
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
  menuSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  menuSummaryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  tagBadgeEmoji: {
    fontSize: 10,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  openBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  openBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default RestaurantCard;