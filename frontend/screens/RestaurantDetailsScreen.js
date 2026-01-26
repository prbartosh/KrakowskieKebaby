import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Modal,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  Dimensions,
  Animated,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI, reviewAPI, favoriteAPI, authAPI, brandAPI } from '../services/api';
import { localFavorites } from '../services/localFavorites';
import { DetailsSkeleton, SkeletonLoader } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { lightImpact, successNotification } from '../utils/haptics';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const getFullImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BASE_URL}${cleanPath}`;
};

// Animated Star component for review input
const AnimatedStar = ({ index, selected, onPress, color, size = 32 }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const handlePress = () => {
    lightImpact();
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.6,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1.2,
          tension: 200,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
    
    rotateAnim.setValue(0);
    onPress?.();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Pressable onPress={handlePress}>
      <Animated.View style={{ 
        transform: [{ scale: scaleAnim }, { rotate: rotation }],
        marginRight: 8,
      }}>
        <Ionicons 
          name={selected ? 'star' : 'star-outline'} 
          size={size} 
          color={color} 
        />
      </Animated.View>
    </Pressable>
  );
};

// Animated Star Rating Row
const AnimatedStarRating = ({ rating, onRatingChange, color, size = 28 }) => {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 12 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <AnimatedStar
          key={s}
          index={s}
          selected={s <= rating}
          onPress={() => onRatingChange(s)}
          color={color}
          size={size}
        />
      ))}
    </View>
  );
};

const RestaurantDetailsScreen = ({ route }) => {
  const { item } = route.params;
  const { state } = useAuth();
  const { colors } = useTheme();
  const { toast, showToast, hideToast, success, error: showError } = useToast();
  
  // Heart animation
  const heartScale = useRef(new Animated.Value(1)).current;

  const [details, setDetails] = useState(item || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailsRetrying, setDetailsRetrying] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');
  const [reviewsRetrying, setReviewsRetrying] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Local-only state for the add-review modal
  const [modalVisible, setModalVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [sizeToPrice, setSizeToPrice] = useState(0);
  const [comment, setComment] = useState('');

  const fetchDetails = useCallback(async () => {
    if (!item?.id) {
      setLoading(false);
      return;
    }
    try {
      let data = await restaurantAPI.getById(item.id, state?.userToken);
      if (!data) data = { ...item };
      else data = { ...data };

      // Initialize photos from data
      if (data.photos) {
        setPhotos(data.photos);
      }

      // --- LOCAL MENU OVERRIDE START ---
      try {
          const storageKey = `local_menu_v1_${item.id}`;
          const localMenuJson = await AsyncStorage.getItem(storageKey);
          if (localMenuJson) {
              const localMenu = JSON.parse(localMenuJson);
              if (localMenu.categories && localMenu.categories.length > 0) {
                  data.menu_categories = localMenu.categories.map(cat => ({
                      name: cat.name.replace(/\s\d+$/, ''),
                      items: (cat.menu_items || []).map(mi => ({
                          name: mi.product?.name || 'Produkt',
                          price: `${mi.price} zł`
                      }))
                  }));
                  data.menu = []; 
              }
          }
      } catch (err) {
          console.warn("Failed to load local menu override", err);
      }
      // --- LOCAL MENU OVERRIDE END ---

      setDetails(data);
    } catch (err) {
      console.warn("Fetch details failed", err);
    } finally {
      setLoading(false);
      setDetailsRetrying(false);
    }
  }, [item?.id, state?.userToken, showError]);

  const loadReviews = useCallback(async () => {
    if (!item?.id) {
      setReviewsLoading(false);
      return;
    }
    try {
      const list = await reviewAPI.getByRestaurant(item.id, state?.userToken);
      setReviews(list || []);
      setReviewsError('');
    } catch (err) {
      const errorMsg = err?.message || 'Nie udało się pobrać opinii';
      setReviewsError(errorMsg);
    } finally {
      setReviewsLoading(false);
      setReviewsRetrying(false);
    }
  }, [item?.id, state?.userToken]);

  useFocusEffect(
    useCallback(() => {
      fetchDetails();
      loadReviews();
    }, [fetchDetails, loadReviews])
  );

  useEffect(() => {
    fetchDetails();
    loadReviews();
  }, []);

  // Check if current user owns this kebab point
  useEffect(() => {
    const checkOwnership = async () => {
      if (!state?.userToken || !details?.brand_id) {
        setIsOwner(false);
        return;
      }

      try {
        const currentUser = await authAPI.getMe(state.userToken);
        if (!currentUser) {
          setIsOwner(false);
          return;
        }

        const brand = await brandAPI.get(details.brand_id, state.userToken);
        if (!brand || !brand.owners) {
          setIsOwner(false);
          return;
        }

        const isUserOwner = brand.owners.some(owner => owner.id === currentUser.id);
        setIsOwner(isUserOwner);
      } catch (err) {
        setIsOwner(false);
      }
    };

    if (details?.brand_id) {
        checkOwnership();
    }
  }, [details?.brand_id, state?.userToken]);

  const openAddReview = () => {
    setRating(0);
    setSizeToPrice(0);
    setComment('');
    setModalVisible(true);
  };

  const animateHeart = (adding) => {
    if (adding) {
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

  const toggleFavorite = async () => {
    if (!state?.userToken) {
      showError('Zaloguj się, aby dodać do ulubionych');
      return;
    }
    try {
      lightImpact();
      const wasNotFavorite = !isFavorite;
      animateHeart(wasNotFavorite);
      if (wasNotFavorite) {
        await favoriteAPI.add(item.id, state.userToken);
        await localFavorites.add(details || item, state.userToken);
        setIsFavorite(true);
        successNotification();
        success('Dodano do ulubionych');
      } else {
        await localFavorites.remove(item.id, state.userToken);
        setIsFavorite(false);
        success('Usunięto z ulubionych');
      }
    } catch (e) {
      showError(e?.message || 'Nie udało się zaktualizować ulubionych');
    }
  };

  const deletePhotoHandler = async (photoId) => {
    if (!state?.userToken) {
      showError('Zaloguj się, aby usunąć zdjęcie');
      return;
    }
    try {
      await restaurantAPI.deletePhoto(item.id, photoId, state.userToken);
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      success('Zdjęcie usunięte');
    } catch (e) {
      showError(e?.message || 'Nie udało się usunąć zdjęcia');
    }
  };

  const pickAndUploadPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showError('Potrzebujemy dostępu do galerii');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setUploadingPhoto(true);
      try {
        const newPhoto = await restaurantAPI.addPhoto(item.id, result.assets[0], state.userToken);
        setPhotos(prev => [...prev, newPhoto]);
        success('Zdjęcie dodane!');
      } catch (e) {
        showError(e?.message || 'Nie udało się dodać zdjęcia');
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const submitReview = async () => {
    if (rating <= 0) {
      showError('Wybierz ocenę ogólną (1-5 gwiazdek)');
      return;
    }
    try {
      if (!state?.userToken) {
        showError('Zaloguj się, aby dodać opinię.');
        return;
      }
      const created = await reviewAPI.create(
        item.id, 
        rating, 
        sizeToPrice,
        comment, 
        state.userToken
      );
      
      const newReviews = [created, ...reviews];
      setReviews(newReviews);

      // Recalculate average immediately for UI feedback
      if (newReviews.length > 0) {
          const sum = newReviews.reduce((acc, r) => acc + (r.rating || 0), 0);
          const newAvg = sum / newReviews.length;
          
          setDetails(prev => ({
              ...prev,
              rating: newAvg, // Update legacy field
              average_rating: newAvg, // Update new field if exists
              review_count: (prev.review_count || 0) + 1
          }));
      }

      success('Opinia została dodana!');
      setModalVisible(false);
      setRating(0);
      setSizeToPrice(0);
      setComment('');
    } catch (e) {
      showError(e?.message || 'Nie udało się dodać opinii');
    }
  };

  useEffect(() => {
    const checkIfFavorite = async () => {
      if (!state?.userToken || !item?.id) {
        setIsFavorite(false);
        return;
      }
      try {
        const isFav = await localFavorites.isFavorite(item.id, state.userToken);
        setIsFavorite(isFav);
      } catch (err) {
        setIsFavorite(false);
      }
    };
    checkIfFavorite();
  }, [state?.userToken, item?.id]);

  // Image logic
  const sourceObject = (photos && photos.length > 0) ? { photos } : (item?.photos ? item : details);
  
  // Use last photo for hero image
  const rawImageUri = (sourceObject?.photos && sourceObject.photos.length > 0) 
    ? sourceObject.photos[sourceObject.photos.length - 1].url 
    : (sourceObject?.image || sourceObject?.photo_url);

  const imageUri = getFullImageUrl(rawImageUri) || 'https://via.placeholder.com/800x400?text=Kebab';

  const ratingValue = details?.average_rating ? details.average_rating.toFixed(1) : '—';
  const brandName = details?.brand?.name;
  const brandLogo = details?.brand?.logo_url;
  const phone = details?.phone_number;
  const openingHours = details?.opening_hours || {};
  
  const addressString = (details?.address && typeof details.address === 'object')
    ? [details.address.street, details.address.city, details.address.postal_code].filter(Boolean).join(', ')
    : (details?.address || 'Adres nieznany');
  
  // Handle menu - can be object with categories (from backend) or array (legacy/local)
  const menuData = details?.menu;
  const menuCategories = React.useMemo(() => {
    // If menu is an object with categories (new backend format)
    if (menuData && typeof menuData === 'object' && !Array.isArray(menuData) && menuData.categories) {
      return menuData.categories;
    }
    // If menu_categories exists directly on details
    if (details?.menu_categories && Array.isArray(details.menu_categories)) {
      return details.menu_categories;
    }
    return null;
  }, [menuData, details?.menu_categories]);
  
  // Flat menu items for legacy fallback
  const flatMenuItems = React.useMemo(() => {
    if (Array.isArray(menuData)) {
      return menuData;
    }
    return [];
  }, [menuData]);

  if (loading) {
    return (
      <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
          <DetailsSkeleton />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (error && !details) {
    return (
      <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.muted} />
          <Text style={[styles.title, { color: colors.text, textAlign: 'center', marginTop: 16 }]}>Błąd</Text>
          <Text style={[styles.description, { color: colors.muted, textAlign: 'center', marginTop: 8 }]}>{error}</Text>
          <TouchableOpacity 
            style={[styles.addReviewButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1, marginTop: 24 }]}
            onPress={() => {
              setDetailsRetrying(true);
              setLoading(true);
              fetchDetails();
            }}
            disabled={detailsRetrying}
          >
            <Text style={[styles.addReviewText, { color: colors.cardText }]}>
              {detailsRetrying ? 'Ładowanie...' : 'Spróbuj ponownie'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Photo Gallery */}
        {sourceObject?.photos && sourceObject.photos.length > 0 ? (
          <View style={styles.photoGalleryContainer}>
            <FlatList
              data={[...sourceObject.photos].reverse()}
              keyExtractor={(_, idx) => idx.toString()}
              horizontal
              pagingEnabled
              scrollEventThrottle={16}
              onScroll={(e) => {
                const contentOffsetX = e.nativeEvent.contentOffset.x;
                const currentIndex = Math.round(contentOffsetX / Dimensions.get('window').width);
                setCurrentPhotoIndex(currentIndex);
              }}
              renderItem={({ item }) => (
                <Image 
                  source={{ uri: getFullImageUrl(item.url) }} 
                  style={[styles.image, { width: Dimensions.get('window').width }]} 
                />
              )}
              showsHorizontalScrollIndicator={false}
            />

            <View pointerEvents="none" style={styles.photoOverlayTop} />
            <View pointerEvents="none" style={styles.photoOverlayBottom} />
            
            <TouchableOpacity 
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              style={[styles.favoriteButton, { backgroundColor: isFavorite ? colors.rating : 'rgba(0,0,0,0.3)' }]}
              onPress={toggleFavorite}
            >
              <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                <Ionicons name={isFavorite ? 'heart' : 'heart-outline'} size={24} color="#fff" />
              </Animated.View>
            </TouchableOpacity>
            
            {sourceObject.photos.length > 1 && (
              <View style={[styles.photoIndicators, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
                {sourceObject.photos.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.dot,
                      { backgroundColor: idx === currentPhotoIndex ? colors.cardText : 'rgba(255,255,255,0.4)' }
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <Image source={{ uri: imageUri }} style={styles.image} />
        )}

        <View style={[styles.contentContainer, { backgroundColor: colors.card }] }>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>{details?.name || 'Kebab Point'}</Text>
            <View style={[styles.ratingBox, { backgroundColor: colors.background }]}>
              <Ionicons name="star" size={16} color={colors.rating} />
              <Text style={[styles.ratingText, { color: colors.rating }]}>{ratingValue}</Text>
              <Text style={[styles.reviewCountText, { color: colors.muted }]}>
                ({details?.review_count || 0})
              </Text>
            </View>
          </View>

          <Text style={[styles.address, { color: colors.muted }]}>{addressString}</Text>

          <View style={styles.divider} />

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Informacje</Text>
          
          {brandName && (
            <View style={styles.infoRow}>
              {brandLogo ? (
                <Image source={{ uri: brandLogo }} style={styles.brandLogo} />
              ) : (
                <View style={[styles.brandLogoDummy, { backgroundColor: colors.muted }]} />
              )}
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.muted }]}>Marka</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{brandName}</Text>
              </View>
            </View>
          )}

          {phone && (
            <View style={styles.infoRow}>
              <Ionicons name="call" size={20} color={colors.muted} style={styles.infoIcon} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.muted }]}>Telefon</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{phone}</Text>
              </View>
            </View>
          )}

          {Object.keys(openingHours).length > 0 && (
            <View style={styles.infoRow}>
              <Ionicons name="time" size={20} color={colors.muted} style={styles.infoIcon} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.muted }]}>Godziny otwarcia</Text>
                {Object.entries(openingHours).map(([day, hours]) => (
                  <Text key={day} style={[styles.hoursText, { color: colors.text }]}>
                    {day}: {hours}
                  </Text>
                ))}
              </View>
            </View>
          )}

          <View style={styles.divider} />

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Opis</Text>
          <Text style={[styles.description, { color: colors.muted }]}>{details?.description || 'Brak opisu.'}</Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Menu</Text>
          
          {menuCategories && menuCategories.length > 0 ? (
              <View>
                {menuCategories.map((category, index) => (
                    <View key={index} style={styles.menuCategory}>
                        <Text style={[styles.categoryHeader, { color: colors.primary }]}>{category.name}</Text>
                        {(!category.menu_items || category.menu_items.length === 0) ? (
                            <Text style={{ color: colors.muted, fontStyle: 'italic', marginBottom: 10 }}>Brak pozycji.</Text>
                        ) : (
                            <View>
                              {category.menu_items.map((item, itemIndex) => (
                                  <View key={itemIndex} style={styles.menuItem}>
                                      <View style={{ flex: 1 }}>
                                        <Text style={[styles.menuName, { color: colors.text }]}>{item.product_name || item.name || 'Bez nazwy'}</Text>
                                        {item.tags && item.tags.length > 0 && (
                                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                                            {item.tags.map((tag, tagIdx) => (
                                              <View key={tagIdx} style={{
                                                backgroundColor: colors.primary + '20',
                                                paddingHorizontal: 8,
                                                paddingVertical: 2,
                                                borderRadius: 10,
                                                marginRight: 4,
                                                marginBottom: 2
                                              }}>
                                                <Text style={{ fontSize: 11, color: colors.primary }}>{tag}</Text>
                                              </View>
                                            ))}
                                          </View>
                                        )}
                                      </View>
                                      <Text style={[styles.menuPrice, { color: colors.cardText }]}>{item.price ? `${item.price} zł` : ''}</Text>
                                  </View>
                              ))}
                            </View>
                        )}
                    </View>
                ))}
              </View>
          ) : (
              // Fallback for flat list
              (flatMenuItems.length === 0) ? (
                <Text style={[styles.description, { color: colors.muted }]}>Brak pozycji menu.</Text>
              ) : (
                <View>
                  {flatMenuItems.map((menuItem, index) => (
                    <View key={index} style={styles.menuItem}>
                      <Text style={[styles.menuName, { color: colors.text }]}>{menuItem.product_name || menuItem.name}</Text>
                      <Text style={[styles.menuPrice, { color: colors.cardText }]}>{menuItem.price}</Text>
                    </View>
                  ))}
                </View>
              )
          )}

          <View style={styles.divider} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Galeria Zdjęć ({String(photos.length)})
            </Text>
            {isOwner && (
              <TouchableOpacity 
                onPress={pickAndUploadPhoto}
                disabled={uploadingPhoto}
                style={[styles.smallButton, { backgroundColor: colors.primary }]}
              >
                <Ionicons name={uploadingPhoto ? 'hourglass' : 'camera'} size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          {photos.length === 0 ? (
            <View style={{ padding: 16, backgroundColor: colors.screenBackground, borderRadius: 12, alignItems: 'center' }}>
              <Ionicons name="image-outline" size={32} color={colors.muted} />
              <Text style={[styles.description, { color: colors.muted, marginTop: 8 }]}>Brak zdjęć</Text>
            </View>
          ) : (
            <View style={styles.photoGrid}>
              {photos.map((photo) => (
                <View key={photo.id} style={[styles.photoGridItem, { backgroundColor: colors.card }]}>
                  <Image
                    source={{ uri: getFullImageUrl(photo.url) }}
                    style={styles.photoGridImage}
                  />
                  {isOwner && (
                    <TouchableOpacity
                      style={styles.deletePhotoButton}
                      onPress={() => deletePhotoHandler(photo.id)}
                    >
                      <Ionicons name="close-circle" size={24} color="#d32f2f" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}

          <View style={styles.divider} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Opinie</Text>
          {reviewsLoading ? (
            <View style={{ gap: 12, marginTop: 8 }}>
              <SkeletonLoader width="100%" height={60} />
              <SkeletonLoader width="100%" height={60} />
            </View>
          ) : reviewsError ? (
            <View style={{ marginTop: 8, padding: 16, backgroundColor: colors.screenBackground, borderRadius: 12 }}>
              <Text style={[styles.description, { color: colors.muted, textAlign: 'center', marginBottom: 12 }]}>
                {reviewsError}
              </Text>
              <TouchableOpacity 
                style={[styles.smallButton, { backgroundColor: colors.cardText, alignSelf: 'center' }]}
                onPress={() => {
                  setReviewsRetrying(true);
                  setReviewsLoading(true);
                  loadReviews();
                }}
                disabled={reviewsRetrying}
              >
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                  {reviewsRetrying ? 'Ładowanie...' : 'Ponów'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : reviews.length === 0 ? (
            <View style={{ marginTop: 8, padding: 24, backgroundColor: colors.screenBackground, borderRadius: 12, alignItems: 'center' }}>
              <Ionicons name="chatbubbles-outline" size={32} color={colors.muted} />
              <Text style={[styles.description, { color: colors.muted, textAlign: 'center', marginTop: 8 }]}>
                Brak opinii. Bądź pierwszy!
              </Text>
            </View>
          ) : (
            <View>
              {reviews.map((rev, idx) => {
                const generalStars = rev?.general_stars || 0;
                const sizeToPriceStars = rev?.size_to_price_stars || 0;
                return (
                  <View key={idx} style={[styles.reviewItem, { backgroundColor: colors.cardText + '08' }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <View style={{ flexDirection: 'row' }}>
                        <Ionicons name={generalStars >= 1 ? 'star' : 'star-outline'} size={14} color={colors.rating} />
                        <Ionicons name={generalStars >= 2 ? 'star' : 'star-outline'} size={14} color={colors.rating} />
                        <Ionicons name={generalStars >= 3 ? 'star' : 'star-outline'} size={14} color={colors.rating} />
                        <Ionicons name={generalStars >= 4 ? 'star' : 'star-outline'} size={14} color={colors.rating} />
                        <Ionicons name={generalStars >= 5 ? 'star' : 'star-outline'} size={14} color={colors.rating} />
                      </View>
                      {sizeToPriceStars > 0 && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Ionicons name="scale" size={12} color={colors.muted} />
                          <View style={{ flexDirection: 'row', marginLeft: 4 }}>
                            <Ionicons name={sizeToPriceStars >= 1 ? 'star' : 'star-outline'} size={12} color={colors.rating} />
                            <Ionicons name={sizeToPriceStars >= 2 ? 'star' : 'star-outline'} size={12} color={colors.rating} />
                            <Ionicons name={sizeToPriceStars >= 3 ? 'star' : 'star-outline'} size={12} color={colors.rating} />
                            <Ionicons name={sizeToPriceStars >= 4 ? 'star' : 'star-outline'} size={12} color={colors.rating} />
                            <Ionicons name={sizeToPriceStars >= 5 ? 'star' : 'star-outline'} size={12} color={colors.rating} />
                          </View>
                        </View>
                      )}
                    </View>
                    {rev?.description ? (
                      <Text style={[styles.reviewText, { color: colors.text }]}>{rev.description}</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}

          {state?.userToken ? (
            <TouchableOpacity style={[styles.addReviewButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={openAddReview}>
              <Text style={[styles.addReviewText, { color: colors.cardText }]}>Dodaj opinię</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ marginTop: 12 }} />
          )}
        </View>

        <Modal
          visible={modalVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }] }>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Dodaj opinię</Text>

              <Text style={[styles.modalLabel, { color: colors.text }]}>Ocena ogólna</Text>
              <AnimatedStarRating 
                rating={rating} 
                onRatingChange={setRating} 
                color={colors.rating}
                size={32}
              />

              <Text style={[styles.modalLabel, { color: colors.text }]}>Stosunek rozmiaru do ceny (opcjonalnie)</Text>
              <AnimatedStarRating 
                rating={sizeToPrice} 
                onRatingChange={setSizeToPrice} 
                color={colors.rating}
                size={28}
              />

              <Text style={[styles.modalLabel, { color: colors.text }]}>Komentarz (opcjonalnie)</Text>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Napisz coś o jedzeniu, obsłudze..."
                placeholderTextColor={colors.muted}
                style={[styles.commentInput, { backgroundColor: colors.screenBackground, color: colors.text, borderColor: '#333' }]}
                multiline
              />

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity style={[styles.modalButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={() => setModalVisible(false)}>
                  <Text style={[styles.modalButtonText, { color: colors.cardText }]}>Anuluj</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={submitReview}>
                  <Text style={[styles.modalButtonText, { color: colors.cardText }]}>Wyślij</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
      <Toast {...toast} onDismiss={hideToast} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  image: { width: '100%', height: 280, backgroundColor: '#e0e0e0' },
  photoGalleryContainer: { position: 'relative', width: '100%', height: 280 },
  photoIndicators: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  photoOverlayTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 60, backgroundColor: 'rgba(0,0,0,0.18)' },
  photoOverlayBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80, backgroundColor: 'rgba(0,0,0,0.18)' },
  favoriteButton: { position: 'absolute', top: 12, right: 12, width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  contentContainer: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32, marginTop: -32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 28, fontWeight: '700', flex: 1, letterSpacing: -0.5, lineHeight: 34 },
  ratingBox: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2, gap: 4 },
  ratingText: { fontWeight: '700', fontSize: 14 },
  reviewCountText: { fontSize: 12, fontWeight: '600', marginLeft: 4 },
  address: { marginTop: 8, fontSize: 14, fontWeight: '500', lineHeight: 20 },
  divider: { height: 1, marginVertical: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, letterSpacing: -0.3 },
  description: { fontSize: 15, lineHeight: 24, fontWeight: '500' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20, paddingBottom: 16, borderBottomWidth: 1 },
  infoIcon: { marginRight: 14, marginTop: 2 },
  brandLogo: { width: 44, height: 44, borderRadius: 10, marginRight: 14 },
  brandLogoDummy: { width: 44, height: 44, borderRadius: 10, marginRight: 14 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4, letterSpacing: 0.2 },
  infoValue: { fontSize: 16, fontWeight: '700' },
  menuCategory: { marginBottom: 15 },
  categoryHeader: { fontSize: 17, fontWeight: 'bold', marginBottom: 5, marginTop: 5 },
  hoursText: { fontSize: 13, marginTop: 4, fontWeight: '500', lineHeight: 18 },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, alignItems: 'center' },
  menuName: { fontSize: 15, flex: 1, fontWeight: '500' },
  menuPrice: { fontSize: 15, fontWeight: '700', marginLeft: 12 },
  addReviewButton: { marginTop: 20, paddingVertical: 14, borderRadius: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  addReviewText: { fontWeight: '700', fontSize: 16, letterSpacing: 0.5 },
  smallButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  photoGridItem: { flex: 0.5, aspectRatio: 1, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  photoGridImage: { width: '100%', height: '100%' },
  deletePhotoButton: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12, padding: 2 },
  reviewItem: { padding: 12, borderRadius: 8, marginBottom: 12 },
  reviewText: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  modalLabel: { fontSize: 14, marginBottom: 6, color: '#333' },
  commentInput: { minHeight: 80, borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 8, textAlignVertical: 'top', marginBottom: 12 },
  modalButtonsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  modalButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', marginLeft: 8 },
  modalButtonPrimary: { backgroundColor: '#d32f2f', borderColor: '#d32f2f' },
  modalButtonText: { color: '#333', fontWeight: '600' },
});

export default RestaurantDetailsScreen;