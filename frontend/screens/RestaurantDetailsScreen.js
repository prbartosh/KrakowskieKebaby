import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI } from '../services/api';

const RestaurantDetailsScreen = ({ route }) => {
  const { item } = route.params;
  const { state } = useAuth();
  const { colors } = useTheme();

  const [details, setDetails] = useState(item || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Local-only state for the add-review modal
  const [modalVisible, setModalVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [sizeToPrice, setSizeToPrice] = useState(0);
  const [comment, setComment] = useState('');

  const openAddReview = () => {
    setRating(0);
    setSizeToPrice(0);
    setComment('');
    setModalVisible(true);
  };

  const submitReview = () => {
    if (rating <= 0) {
      Alert.alert('Uwaga', 'Wybierz ocenę (1-5 gwiazdek)');
      return;
    }
    // Local-only: do not persist. Log and show confirmation.
    console.log('Local review:', { rating, sizeToPrice, comment, kebab_point: details?.name });
    Alert.alert('Dziękujemy!', 'Twoja opinia została utworzona (lokalnie).');
    setModalVisible(false);
  };

  useEffect(() => {
    const fetchDetails = async () => {
      if (!item?.id) {
        setLoading(false);
        return;
      }
      try {
        const data = await restaurantAPI.getById(item.id);
        setDetails(data || item);
      } catch (err) {
        setError(err?.message || 'Nie udało się pobrać szczegółów');
        setDetails(item);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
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

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.background }]}>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }}>
        <Image source={{ uri: imageUri }} style={styles.image} />

        <View style={[styles.contentContainer, { backgroundColor: colors.card }] }>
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

          {/* Add Review button - visible only when logged in */}
          {state?.userToken ? (
            <TouchableOpacity style={[styles.addReviewButton, { backgroundColor: colors.screenBackground, borderColor: colors.cardText, borderWidth: 1 }]} onPress={openAddReview}>
              <Text style={[styles.addReviewText, { color: colors.cardText }]}>Dodaj opinię</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ marginTop: 12 }} />
          )}
        </View>

        {/* Modal (local only) */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }] }>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Dodaj opinię</Text>

              <Text style={[styles.modalLabel, { color: colors.text }]}>Ocena ogólna</Text>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <TouchableOpacity key={s} onPress={() => setRating(s)} style={{ marginRight: 8 }}>
                    <Ionicons name={s <= rating ? 'star' : 'star-outline'} size={28} color={colors.rating} />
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
    </SafeAreaView>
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  brandLogo: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  brandLogoDummy: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  hoursText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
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
  },
  addReviewButton: {
    marginTop: 16,
    backgroundColor: '#d32f2f',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  addReviewText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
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