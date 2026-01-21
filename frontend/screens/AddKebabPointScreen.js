import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const AddKebabPointScreen = ({ route, navigation }) => {
    const { brandId, brandName } = route.params;
    const { colors } = useTheme();
    const { state } = useAuth();
    
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [city, setCity] = useState('Kraków');
    const [street, setStreet] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [image, setImage] = useState(null);
    
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');

    const validate = () => {
        let valid = true;
        let newErrors = {};
        setFormError('');

        // Required fields
        if (!name.trim()) { newErrors.name = true; valid = false; } 
        if (!city.trim()) { newErrors.city = true; valid = false; } 
        if (!street.trim()) { newErrors.street = true; valid = false; } 
        
        // Phone validation (optional, but if provided must be exactly 9 digits)
        if (phone.trim()) {
            const phoneDigits = phone.replace(/\D/g, ''); // Remove non-digits
            if (phoneDigits.length !== 9) {
                 newErrors.phone = true; 
                 setFormError('Numer telefonu musi składać się z 9 cyfr.');
                 valid = false;
            }
        }

        // Postal code validation (XX-XXX) - Required
        const postalRegex = /^[0-9]{2}-[0-9]{3}$/;
        if (!postalCode.trim()) {
            newErrors.postalCode = true; valid = false;
        } else if (!postalRegex.test(postalCode)) {
            newErrors.postalCode = true;
            setFormError(prev => prev ? prev + '\nKod pocztowy musi być w formacie XX-XXX.' : 'Kod pocztowy musi być w formacie XX-XXX.');
            valid = false;
        }

        if (!valid && !formError && !newErrors.phone && !newErrors.postalCode) {
            setFormError('Proszę wypełnić wszystkie wymagane pola.');
        }

        setErrors(newErrors);
        return valid;
    };

    const pickImage = async () => {
        // No permissions request is necessary for launching the image library
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });

        if (!result.canceled) {
            setImage(result.assets[0]);
        }
    };

    const handleAddPoint = async () => {
        if (!validate()) {
            return;
        }

        setLoading(true);
        try {
            const payload = {
                name: name.trim(),
                brand_id: parseInt(brandId),
                phone_number: phone.trim() || null,
                address: {
                    city: city.trim(),
                    street: street.trim(),
                    postal_code: postalCode.trim(),
                    latitude: null,
                    longitude: null
                },
                opening_hours: null
            };

            console.log("Sending payload to create kebab point:", JSON.stringify(payload, null, 2));
            const response = await restaurantAPI.create(payload, state.userToken);
            console.log("Kebab Point created successfully:", response);
            
            // Upload photo if selected
            if (image) {
                try {
                     await restaurantAPI.addPhoto(response.id, image, state.userToken);
                } catch (photoError) {
                    console.error("Failed to upload photo:", photoError);
                    Alert.alert("Uwaga", "Lokal dodany, ale nie udało się wgrać zdjęcia.");
                }
            }
            
            // Call the callback from previous screen to show success message
            if (route.params?.onGoBack) {
                route.params.onGoBack(`Lokal "${name}" został dodany pomyślnie!`);
            }
            
            // Go back to the previous screen (OwnerPanel) directly
            navigation.goBack();

        } catch (error) {
            console.error("Failed to add kebab point:", error);
            Alert.alert("Błąd", "Nie udało się dodać lokalu: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <Text style={[styles.headerText, { color: colors.text }]}>
                    Dodajesz lokal do: <Text style={{fontWeight: 'bold', color: colors.primary}}>{brandName}</Text>
                </Text>

                {/* Error Message Banner */}
                {formError ? (
                    <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle" size={20} color="#fff" />
                        <Text style={styles.errorText}>{formError}</Text>
                    </View>
                ) : null}

                <View style={[styles.card, { backgroundColor: colors.card }]}>
                    
                    {/* Basic Info */}
                    <Text style={[styles.sectionTitle, { color: colors.primary }]}>Podstawowe Dane</Text>
                    
                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Lokalu *</Text>
                    <TextInput
                        style={[
                            styles.input, 
                            { borderColor: errors.name ? '#d32f2f' : colors.muted, color: colors.text }
                        ]}
                        placeholder="np. Dworzec Główny"
                        placeholderTextColor={colors.muted}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Telefon *</Text>
                    <TextInput
                        style={[
                            styles.input, 
                            { borderColor: errors.phone ? '#d32f2f' : colors.muted, color: colors.text }
                        ]}
                        placeholder="np. 123456789"
                        placeholderTextColor={colors.muted}
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                        maxLength={9}
                    />

                    {/* Address Info */}
                    <Text style={[styles.sectionTitle, { color: colors.primary, marginTop: 20 }]}>Adres</Text>

                    <Text style={[styles.label, { color: colors.text }]}>Miasto *</Text>
                    <TextInput
                        style={[
                            styles.input, 
                            { borderColor: errors.city ? '#d32f2f' : colors.muted, color: colors.text }
                        ]}
                        value={city}
                        onChangeText={setCity}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Ulica i numer *</Text>
                    <TextInput
                        style={[
                            styles.input, 
                            { borderColor: errors.street ? '#d32f2f' : colors.muted, color: colors.text }
                        ]}
                        placeholder="np. Pawia 5"
                        placeholderTextColor={colors.muted}
                        value={street}
                        onChangeText={setStreet}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Kod pocztowy (XX-XXX) *</Text>
                    <TextInput
                        style={[
                            styles.input, 
                            { borderColor: errors.postalCode ? '#d32f2f' : colors.muted, color: colors.text }
                        ]}
                        placeholder="np. 31-154"
                        placeholderTextColor={colors.muted}
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />

                    {/* Photo Picker */}
                    <Text style={[styles.label, { color: colors.text, marginTop: 20 }]}>Zdjęcie Lokalu</Text>
                    <TouchableOpacity 
                        style={[styles.logoPicker, { borderColor: colors.muted, borderStyle: 'dashed' }]}
                        onPress={pickImage}
                    >
                         {image ? (
                            <Image source={{ uri: image.uri }} style={{ width: '100%', height: '100%', borderRadius: 8 }} />
                        ) : (
                            <>
                                <Ionicons name="camera-outline" size={32} color={colors.muted} />
                                <Text style={{ color: colors.muted }}>Dodaj zdjęcie</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleAddPoint}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Potwierdź i Dodaj</Text>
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
    headerText: {
        fontSize: 16,
        marginBottom: 20,
    },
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
        marginBottom: 10,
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
        marginTop: 20,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    errorBanner: {
        backgroundColor: '#d32f2f',
        padding: 10,
        borderRadius: 8,
        marginBottom: 15,
        flexDirection: 'row',
        alignItems: 'center',
    },
    errorText: {
        color: '#fff',
        marginLeft: 10,
        flex: 1,
        fontSize: 14,
    },
});

export default AddKebabPointScreen;