import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { favoriteAPI } from '../services/api';
import { localFavorites } from '../services/localFavorites';

const RestaurantCard = ({ item, onFavoriteToggle }) => {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { state } = useAuth();

  const imageUri = (item.photos && item.photos.length > 0) 
    ? item.photos[0].url 
    : (item.image || item.photo_url || 'https://via.placeholder.com/600x400?text=Kebab');
  const rating = item.rating ?? '—';
  const address = (typeof item.address === 'object' && item.address !== null)
    ? `${item.address.street || ''}, ${item.address.city || ''}`
    : (item.address || item.phone_number || 'Adres nieznany');
  const [isFavorite, setIsFavorite] = useState(!!item.is_favorite);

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
      setIsFavorite(prev => !prev);
      if (!isFavorite) {
        await favoriteAPI.add(item.id, state.userToken);
        await localFavorites.add(item, state.userToken);
        if (onFavoriteToggle) onFavoriteToggle('Dodano do ulubionych', 'success');
      } else {
        await localFavorites.remove(item.id, state.userToken);
        if (onFavoriteToggle) onFavoriteToggle('Usunięto z ulubionych (lokalnie)', 'info');
      }
    } catch (e) {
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
});

export default RestaurantCard;