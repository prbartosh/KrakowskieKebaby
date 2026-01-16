import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const EditKebabPointScreen = ({ route, navigation }) => {
    const { kebabPoint } = route.params;
    const { colors } = useTheme();
    const { state } = useAuth();
    
    // Initial state from passed params
    const [name, setName] = useState(kebabPoint.name);
    const [phone, setPhone] = useState(kebabPoint.phone_number || '');
    
    // Address might be nested or flat depending on how it was fetched. 
    // Usually backend returns nested address object.
    const initialAddress = kebabPoint.address || {};
    const [city, setCity] = useState(initialAddress.city || 'Kraków');
    const [street, setStreet] = useState(initialAddress.street || '');
    const [postalCode, setPostalCode] = useState(initialAddress.postal_code || '');

    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [errors, setErrors] = useState({});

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
            const payload = {
                name: name,
                brand_id: kebabPoint.brand_id, // Ensure this exists!
                phone_number: phone || null,
                address: {
                    city: city,
                    street: street,
                    postal_code: postalCode,
                    latitude: initialAddress.latitude || 0.0,
                    longitude: initialAddress.longitude || 0.0
                },
                opening_hours: kebabPoint.opening_hours // Keep existing hours or null
            };

            console.log("Updating Kebab Point with payload:", JSON.stringify(payload, null, 2));
            console.log("Original Kebab Point:", JSON.stringify(kebabPoint, null, 2));

            await restaurantAPI.update(kebabPoint.id, payload, state.userToken);
            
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

                    {/* Buttons */}
                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleUpdate}
                        disabled={loading || deleteLoading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Zapisz Zmiany</Text>}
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
});

export default EditKebabPointScreen;
