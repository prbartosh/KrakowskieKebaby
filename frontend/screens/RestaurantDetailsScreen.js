import React, { useEffect, useState, useRef } from 'react';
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
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI, reviewAPI } from '../services/api';

const RestaurantDetailsScreen = ({ route }) => {
  const { item } = route.params;
  const { state } = useAuth();
  const { colors } = useTheme();

  const [details, setDetails] = useState(item || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');

  // Local-only state for the add-review modal
  const [modalVisible, setModalVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [sizeToPrice, setSizeToPrice] = useState(0);
  const [comment, setComment] = useState('');

  // Animation refs
  const scrollY = useRef(new Animated.Value(0)).current;
  const modalSlideAnim = useRef(new Animated.Value(0)).current;
  const modalBackdropAnim = useRef(new Animated.Value(0)).current;
  const starAnimations = useRef([...Array(5)].map(() => new Animated.Value(1))).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const fabScaleAnim = useRef(new Animated.Value(0)).current;

  const openAddReview = () => {
    setRating(0);
    setSizeToPrice(0);
    setComment('');
    setModalVisible(true);
    
    // Animate modal entrance
    Animated.parallel([
      Animated.spring(modalSlideAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(modalBackdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(modalSlideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(modalBackdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      modalSlideAnim.setValue(0);
      modalBackdropAnim.setValue(0);
    });
  };

  const animateStarPress = (index) => {
    Animated.sequence([
      Animated.spring(starAnimations[index], {
        toValue: 1.5,
        friction: 3,
        useNativeDriver: true,
      }),
      Animated.spring(starAnimations[index], {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const submitReview = async () => {
    if (rating <= 0) {
      Alert.alert('Uwaga', 'Wybierz ocenę (1-5 gwiazdek)');
      return;
    }
    try {
      if (!state?.userToken) {
        Alert.alert('Wymagane logowanie', 'Zaloguj się, aby dodać opinię.');
        return;
      }
      const created = await reviewAPI.create(item.id, rating, comment, state.userToken);
      setReviews((prev) => [created, ...prev]);
      Alert.alert('Dziękujemy!', 'Twoja opinia została dodana.');
      closeModal();
    } catch (e) {
      Alert.alert('Błąd', e?.message || 'Nie udało się dodać opinii');
    }
  };

  useEffect(() => {
    const fetchDetails = async () => {
      if (!item?.id) {
        setLoading(false);
        return;
      }
      try {
        const data = await restaurantAPI.getById(item.id, state?.userToken);
        setDetails(data || item);
      } catch (err) {
        setError(err?.message || 'Nie udało się pobrać szczegółów');
        setDetails(item);
      } finally {
        setLoading(false);
        // Animate content entrance
        Animated.parallel([
          Animated.timing(contentFadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.spring(fabScaleAnim, {
            toValue: 1,
            delay: 400,
            friction: 6,
            useNativeDriver: true,
          }),
        ]).start();
      }
    };

    fetchDetails();
  }, [item?.id]);

  // Fetch reviews for this restaurant
  useEffect(() => {
    const loadReviews = async () => {
      if (!item?.id) {
        setReviewsLoading(false);
        return;
      }
      try {
        const list = await reviewAPI.getByRestaurant(item.id);
        setReviews(list || []);
        setReviewsError('');
      } catch (err) {
        setReviewsError(err?.message || 'Nie udało się pobrać opinii');
      } finally {
        setReviewsLoading(false);
      }
    };
    loadReviews();
  }, [item?.id]);

  const imageUri = details?.image || details?.photo_url || 'https://via.placeholder.com/800x400?text=Kebab';
  const ratingValue = details?.rating ?? '—';
  const brandName = details?.brand?.name;
  const brandLogo = details?.brand?.logo_url;
  const phone = details?.phone_number;
  const openingHours = details?.opening_hours || {};
  
  const addressString = details?.address
    ? [details.address.street, details.address.city, details.address.postal_code].filter(Boolean).join(', ')
    : 'Adres nieznany';
  
  const menu = details?.menu || [];

  // Parallax effect for header image
  const imageScale = scrollY.interpolate({
    inputRange: [-100, 0],
    outputRange: [1.5, 1],
    extrapolateRight: 'clamp',
  });

  const imageOpacity = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [1, 0.3],
    extrapolate: 'clamp',
  });

  const headerTranslate = scrollY.interpolate({
    inputRange: [0, 280],
    outputRange: [0, -50],
    extrapolate: 'clamp',
  });

  const modalTranslateY = modalSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  const backdropOpacity = modalBackdropAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
      <Animated.ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]} 
        contentContainerStyle={{ paddingBottom: 40 }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
      >
        <Animated.Image 
          source={{ uri: imageUri }} 
          style={[
            styles.image,
            {
              transform: [{ scale: imageScale }, { translateY: headerTranslate }],
              opacity: imageOpacity,
            },
          ]} 
        />

        <Animated.View style={[
          styles.contentContainer, 
          { backgroundColor: colors.card, opacity: contentFadeAnim }
        ]}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>{details?.name || 'Kebab Point'}</Text>
            <View style={[styles.ratingBox, { backgroundColor: colors.background }]}>
              <Ionicons name="star" size={16} color={colors.rating} />
              <Text style={[styles.ratingText, { color: colors.rating }]}>{ratingValue}</Text>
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
          {menu.length === 0 ? (
            <Text style={[styles.description, { color: colors.muted }]}>Brak pozycji menu.</Text>
          ) : (
            menu.map((menuItem, index) => (
              <View key={index} style={styles.menuItem}>
                <Text style={[styles.menuName, { color: colors.text }]}>{menuItem.name}</Text>
                <Text style={[styles.menuPrice, { color: colors.cardText }]}>{menuItem.price}</Text>
              </View>
            ))
          )}

          <View style={styles.divider} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Opinie</Text>
          {reviewsLoading ? (
            <Text style={[styles.description, { color: colors.muted }]}>Ładowanie opinii...</Text>
          ) : reviewsError ? (
            <Text style={[styles.description, { color: colors.muted }]}>Nie udało się pobrać opinii</Text>
          ) : reviews.length === 0 ? (
            <Text style={[styles.description, { color: colors.muted }]}>Brak opinii. Bądź pierwszy!</Text>
          ) : (
            reviews.map((rev, idx) => (
              <View key={idx} style={styles.menuItem}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {[...Array(rev?.rating || 0)].map((_, i) => (
                    <Ionicons key={i} name="star" size={16} color={colors.rating} />
                  ))}
                </View>
                <Text style={[styles.menuName, { color: colors.text }]}>{rev?.text || ''}</Text>
              </View>
            ))
          )}

          {/* Add Review button - visible only when logged in */}
          {state?.userToken ? (
            <Animated.View style={{ transform: [{ scale: fabScaleAnim }] }}>
              <TouchableOpacity style={[styles.addReviewButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={openAddReview}>
                <Text style={[styles.addReviewText, { color: colors.cardText }]}>Dodaj opinię</Text>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <Animated.View style={{ marginTop: 12 }} />
          )}
        </Animated.View>

        {/* Modal (local only) */}
        <Modal
          visible={modalVisible}
          animationType="none"
          transparent={true}
          onRequestClose={closeModal}
        >
          <Animated.View style={[styles.modalOverlay, { opacity: backdropOpacity }]}>
            <TouchableOpacity 
              style={StyleSheet.absoluteFill} 
              activeOpacity={1} 
              onPress={closeModal}
            />
            <Animated.View style={[
              styles.modalContent, 
              { 
                backgroundColor: colors.card,
                transform: [{ translateY: modalTranslateY }],
              }
            ]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Dodaj opinię</Text>

              <Text style={[styles.modalLabel, { color: colors.text }]}>Ocena ogólna</Text>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((s, index) => (
                  <TouchableOpacity 
                    key={s} 
                    onPress={() => {
                      setRating(s);
                      animateStarPress(index);
                    }} 
                    style={{ marginRight: 8 }}
                  >
                    <Animated.View style={{ transform: [{ scale: starAnimations[index] }] }}>
                      <Ionicons name={s <= rating ? 'star' : 'star-outline'} size={28} color={colors.rating} />
                    </Animated.View>
                  </TouchableOpacity>
                ))}
              </View>

              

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
                <TouchableOpacity style={[styles.modalButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={closeModal}>
                  <Text style={[styles.modalButtonText, { color: colors.cardText }]}>Anuluj</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={submitReview}>
                  <Text style={[styles.modalButtonText, { color: colors.cardText }]}>Wyślij</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        </Modal>
      </Animated.ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: 280,
    backgroundColor: '#e0e0e0',
  },
  contentContainer: {
    padding: 24,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    flex: 1,
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  ratingBox: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    gap: 4,
  },
  ratingText: {
    fontWeight: '700',
    fontSize: 14,
  },
  address: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  infoIcon: {
    marginRight: 14,
    marginTop: 2,
  },
  brandLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    marginRight: 14,
  },
  brandLogoDummy: {
    width: 44,
    height: 44,
    borderRadius: 10,
    marginRight: 14,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  hoursText: {
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
    lineHeight: 18,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  menuName: {
    fontSize: 15,
    flex: 1,
    fontWeight: '500',
  },
  menuPrice: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 12,
  },
  addReviewButton: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  addReviewText: {
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 14,
    marginBottom: 6,
    color: '#333',
  },
  commentInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    padding: 8,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    marginLeft: 8,
  },
  modalButtonPrimary: {
    backgroundColor: '#d32f2f',
    borderColor: '#d32f2f',
  },
  modalButtonText: {
    color: '#333',
    fontWeight: '600',
  },
});

export default RestaurantDetailsScreen;