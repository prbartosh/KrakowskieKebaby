import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform, Image, FlatList, Dimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI, authAPI, brandAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const getFullImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${BASE_URL}${cleanPath}`;
};

const EditKebabPointScreen = ({ route, navigation }) => {
    const { kebabPoint } = route.params;
    const { colors } = useTheme();
    const { state } = useAuth();
    const { toast, showToast, hideToast, success, error: showError } = useToast();
    
    // Initial state from passed params
    const [name, setName] = useState(kebabPoint.name);
    const [phone, setPhone] = useState(kebabPoint.phone_number || '');
    
    // Address might be nested or flat depending on how it was fetched. 
    const initialAddress = kebabPoint.address || {};
    const [city, setCity] = useState(initialAddress.city || 'Kraków');
    const [street, setStreet] = useState(initialAddress.street || '');
    const [postalCode, setPostalCode] = useState(initialAddress.postal_code || '');

    // Get the LAST photo URL if exists (most recent)
    const lastPhotoUrl = kebabPoint.photos && kebabPoint.photos.length > 0 
        ? kebabPoint.photos[kebabPoint.photos.length - 1].url 
        : null;
        
    const [photo, setPhoto] = useState(getFullImageUrl(lastPhotoUrl));
    const [newPhotoFile, setNewPhotoFile] = useState(null); // File object to upload

    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [isOwner, setIsOwner] = useState(false);
    const [photos, setPhotos] = useState(kebabPoint.photos || []);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    // Check if current user owns this kebab point
    useEffect(() => {
        const checkOwnership = async () => {
            if (!state?.userToken || !kebabPoint?.brand_id) {
                setIsOwner(false);
                return;
            }

            try {
                const currentUser = await authAPI.getMe(state.userToken);
                if (!currentUser) {
                    setIsOwner(false);
                    return;
                }

                const brand = await brandAPI.get(kebabPoint.brand_id, state.userToken);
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

        checkOwnership();
    }, [kebabPoint?.brand_id, state?.userToken]);

    const deletePhotoHandler = async (photoId) => {
        if (!state?.userToken) {
            showError('Zaloguj się, aby usunąć zdjęcie');
            return;
        }
        try {
            await restaurantAPI.deletePhoto(kebabPoint.id, photoId, state.userToken);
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

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.8,
        });

        if (!result.canceled) {
            setUploadingPhoto(true);
            try {
                let fileToUpload = result.assets[0];
                if (Platform.OS === 'web') {
                    const res = await fetch(result.assets[0].uri);
                    const blob = await res.blob();
                    fileToUpload = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
                }

                const uploadedPhoto = await restaurantAPI.addPhoto(kebabPoint.id, fileToUpload, state.userToken);
                setPhotos(prev => [...prev, uploadedPhoto]);
                success('Zdjęcie dodane');
            } catch (e) {
                showError(e?.message || 'Nie udało się dodać zdjęcia');
            } finally {
                setUploadingPhoto(false);
            }
        }
    };

    const pickImage = async () => {
        // Request permissions first
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            showError('Potrzebujemy dostępu do galerii, aby dodać zdjęcie.');
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled) {
            setPhoto(result.assets[0].uri);
            setNewPhotoFile(result.assets[0]); // Store for upload
        }
    };

    const validate = () => {
        let valid = true;
        let newErrors = {};

        if (!name.trim()) { newErrors.name = true; valid = false; }
        if (!city.trim()) { newErrors.city = true; valid = false; }
        if (!street.trim()) { newErrors.street = true; valid = false; }
        
        if (phone) {
             const phoneDigits = phone.replace(/\D/g, '');
             if (phoneDigits.length !== 9) { newErrors.phone = true; valid = false; }
        }

        const postalRegex = /^[0-9]{2}-[0-9]{3}$/;
        if (postalCode && !postalRegex.test(postalCode)) {
             newErrors.postalCode = true; valid = false;
        }

        setErrors(newErrors);
        return valid;
    };

    const handleUpdate = async () => {
        if (!validate()) {
            Alert.alert("Błąd", "Popraw błędy w formularzu.");
            return;
        }

        setLoading(true);
        try {
            // 1. Update text data
            const payload = {
                name: name,
                brand_id: kebabPoint.brand_id,
                phone_number: phone || null,
                address: {
                    city: city,
                    street: street,
                    postal_code: postalCode,
                    latitude: initialAddress.latitude || 0.0,
                    longitude: initialAddress.longitude || 0.0
                },
                opening_hours: kebabPoint.opening_hours
            };

            await restaurantAPI.update(kebabPoint.id, payload, state.userToken);

            // 2. Upload photo if selected
            if (newPhotoFile) {
                // Prepare file object for web vs native
                let fileToUpload = newPhotoFile;
                if (Platform.OS === 'web') {
                    // On web, fetching blob might be needed or ImagePicker handles it
                    // Usually uri is enough for fetch, but if we need a File object:
                    const res = await fetch(newPhotoFile.uri);
                    const blob = await res.blob();
                    fileToUpload = new File([blob], "photo.jpg", { type: "image/jpeg" });
                }

                await restaurantAPI.addPhoto(kebabPoint.id, fileToUpload, state.userToken);
            }
            
            // Success callback
            if (route.params?.onGoBack) {
                route.params.onGoBack(`Lokal "${name}" zaktualizowany!`);
            }
            navigation.goBack();

        } catch (error) {
            console.error("Failed to update:", error);
            Alert.alert("Błąd", "Nie udało się zapisać zmian: " + error.message);
        } finally {
            setLoading(false);
        }
    };


    const confirmDelete = () => {
        if (Platform.OS === 'web') {
            if (window.confirm(`Czy na pewno chcesz usunąć lokal "${name}"?`)) {
                handleDelete();
            }
        } else {
            Alert.alert(
                "Usuń Lokal",
                `Czy na pewno chcesz usunąć lokal "${name}"?`,
                [
                    { text: "Anuluj", style: "cancel" },
                    { text: "Usuń", style: "destructive", onPress: handleDelete }
                ]
            );
        }
    };

    const handleDelete = async () => {
        setDeleteLoading(true);
        try {
            await restaurantAPI.delete(kebabPoint.id, state.userToken);
             if (route.params?.onGoBack) {
                route.params.onGoBack(`Lokal "${name}" został usunięty.`);
            }
            navigation.goBack();
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się usunąć: " + error.message);
            setDeleteLoading(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            {toast && <Toast {...toast} onHide={hideToast} />}
            <View style={styles.content}>
                
                <View style={[styles.card, { backgroundColor: colors.card }]}>
                    <Text style={[styles.sectionTitle, { color: colors.primary }]}>Edycja Lokalu</Text>

                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Lokalu *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: errors.name ? 'red' : colors.muted, color: colors.text }]}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Telefon</Text>
                    <TextInput
                        style={[styles.input, { borderColor: errors.phone ? 'red' : colors.muted, color: colors.text }]}
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                        maxLength={9}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Miasto *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: errors.city ? 'red' : colors.muted, color: colors.text }]}
                        value={city}
                        onChangeText={setCity}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Ulica *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: errors.street ? 'red' : colors.muted, color: colors.text }]}
                        value={street}
                        onChangeText={setStreet}
                    />

                     <Text style={[styles.label, { color: colors.text }]}>Kod Pocztowy</Text>
                    <TextInput
                        style={[styles.input, { borderColor: errors.postalCode ? 'red' : colors.muted, color: colors.text }]}
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />

                    {/* Image Picker */}
                    <Text style={[styles.label, { color: colors.text, marginTop: 20 }]}>Zdjęcie Lokalu</Text>
                    <TouchableOpacity 
                        style={[styles.logoPicker, { borderColor: colors.muted, borderStyle: 'dashed', overflow: 'hidden' }]}
                        onPress={pickImage}
                    >
                        {photo ? (
                            <Image 
                                source={{ uri: photo }} 
                                style={{ width: '100%', height: '100%' }} 
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={{ alignItems: 'center' }}>
                                <Ionicons name="camera-outline" size={32} color={colors.muted} />
                                <Text style={{ color: colors.muted, marginTop: 5 }}>Dodaj/Zmień zdjęcie</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Photo Gallery */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 25 }}>
                        <Text style={[styles.label, { color: colors.text, marginTop: 0, marginBottom: 0 }]}>Galeria Zdjęć ({photos.length})</Text>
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

                    {/* Buttons */}
                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleUpdate}
                        disabled={loading || deleteLoading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Zapisz Zmiany</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.cardText, marginTop: 15 }]}
                        onPress={() => navigation.navigate('ManageMenu', { kebabPoint })}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="restaurant-outline" size={20} color="#fff" />
                            <Text style={[styles.buttonText, { marginLeft: 10 }]}>Zarządzaj Menu</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.deleteButton, { borderColor: '#d32f2f' }]}
                        onPress={confirmDelete}
                        disabled={loading || deleteLoading}
                    >
                         {deleteLoading ? (
                            <ActivityIndicator color="#d32f2f" />
                        ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="trash-outline" size={20} color="#d32f2f" />
                                <Text style={[styles.deleteText, { color: '#d32f2f' }]}> Usuń Lokal</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20 },
    card: {
        padding: 20,
        borderRadius: 15,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 5,
        marginTop: 10,
    },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
    },
    logoPicker: {
        height: 150,
        borderWidth: 2,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    button: {
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 25,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    deleteButton: {
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 15,
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    deleteText: {
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    photoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 20,
        gap: 12,
    },
    photoGridItem: {
        width: (Dimensions.get('window').width - 64) / 2,
        aspectRatio: 1,
        borderRadius: 8,
        overflow: 'hidden',
        position: 'relative',
    },
    photoGridImage: {
        width: '100%',
        height: '100%',
    },
    deletePhotoButton: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 12,
        padding: 2,
    },
    smallButton: {
        padding: 8,
        borderRadius: 8,
    },
    description: {
        fontSize: 14,
    },
});

export default EditKebabPointScreen;
