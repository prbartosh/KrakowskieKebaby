import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { localFavorites } from '../services/localFavorites';
import { lightImpact, successNotification, errorNotification } from '../utils/haptics';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const getFullImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  // If relative path, prepend backend URL
  // Remove leading slash if strictly needed, but browsers handle double slashes // okay usually.
  // Backend likely returns 'uploads/...' or '/uploads/...'
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BASE_URL}${cleanPath}`;
};

const RestaurantCard = ({ item, onFavoriteToggle }) => {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { state } = useAuth();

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

  // Tag emoji mapping
  const TAG_EMOJIS = {
    'halal': '🕋', 'vegan': '🥬', 'vege': '🥬', 'vegetarian': '🥬',
    'spicy': '🌶️', 'ostre': '🌶️', 'xxl': '🍖', 'duży': '🍖',
    'nocne': '🌙', 'late': '🌙', 'tanie': '💰', 'budget': '💰',
    'premium': '⭐', 'dostawa': '🚚', 'delivery': '🚚', 'kebab': '🥙',
    'falafel': '🧆', 'kurczak': '🍗', 'wołowina': '🥩', 'baranina': '🐑',
  };

  // Use tags from backend if available, otherwise generate from name/description
  const tags = React.useMemo(() => {
    // If backend provides tags array, use it
    if (Array.isArray(item.tags) && item.tags.length > 0) {
      return item.tags.slice(0, 3).map(tag => ({
        emoji: TAG_EMOJIS[tag.toLowerCase()] || '🏷️',
        label: tag
      }));
    }
    
    // Fallback: generate from name/description
    const tagList = [];
    const name = (item.name || '').toLowerCase();
    const desc = (item.description || '').toLowerCase();
    const combined = name + ' ' + desc;
    
    if (combined.includes('halal')) tagList.push({ emoji: '🕋', label: 'Halal' });
    if (combined.includes('vege') || combined.includes('vegan')) tagList.push({ emoji: '🥬', label: 'Vege' });
    if (combined.includes('ostre') || combined.includes('spicy')) tagList.push({ emoji: '🌶️', label: 'Ostre' });
    if (combined.includes('xxl') || combined.includes('duży')) tagList.push({ emoji: '🍖', label: 'XXL' });
    
    return tagList.slice(0, 3);
  }, [item]);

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
      setIsFavorite(prev => !prev);
      if (!isFavorite) {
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
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => navigation.navigate('Details', { item })}
    >
      <Image source={{ uri: imageUri }} style={styles.image} />
      <TouchableOpacity
        style={styles.favoriteButton}
        onPress={toggleFavorite}
        accessibilityRole="button"
        accessibilityLabel={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
      >
        <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={22} color={isFavorite ? colors.primary : colors.text} />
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
        
        {/* Tag Badges */}
        {tags.length > 0 && (
          <View style={styles.tagContainer}>
            {tags.map((tag, index) => (
              <View key={index} style={[styles.tagBadge, { backgroundColor: colors.border }]}>
                <Text style={styles.tagBadgeEmoji}>{tag.emoji}</Text>
                <Text style={[styles.tagBadgeText, { color: colors.text }]}>{tag.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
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
});

export default RestaurantCard;