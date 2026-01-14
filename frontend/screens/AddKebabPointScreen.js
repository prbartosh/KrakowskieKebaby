import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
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
    
    const [loading, setLoading] = useState(false);

    const handleAddPoint = async () => {
        if (!name.trim() || !street.trim() || !city.trim()) {
            Alert.alert("Błąd", "Wypełnij wymagane pola (Nazwa, Miasto, Ulica).");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                name: name,
                brand_id: brandId,
                phone_number: phone || null,
                address: {
                    city: city,
                    street: street,
                    postal_code: postalCode || "00-000", // Fallback if backend requires it strictly
                    latitude: 0.0,
                    longitude: 0.0
                },
                opening_hours: null // TODO: Add complex hour picker later
            };

            const response = await restaurantAPI.create(payload, state.userToken);
            console.log("Kebab Point created:", response);
            
            // TODO: If photo selected, upload it here using restaurantAPI.uploadLogo(response.id, ...)

            Alert.alert(
                "Sukces", 
                `Lokal "${name}" został dodany do marki ${brandName}!`,
                [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]
            );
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

                <View style={[styles.card, { backgroundColor: colors.card }]}>
                    
                    {/* Basic Info */}
                    <Text style={[styles.sectionTitle, { color: colors.primary }]}>Podstawowe Dane</Text>
                    
                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Lokalu *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="np. Dworzec Główny"
                        placeholderTextColor={colors.muted}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Telefon</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="np. 123 456 789"
                        placeholderTextColor={colors.muted}
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                    />

                    {/* Address Info */}
                    <Text style={[styles.sectionTitle, { color: colors.primary, marginTop: 20 }]}>Adres</Text>

                    <Text style={[styles.label, { color: colors.text }]}>Miasto *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        value={city}
                        onChangeText={setCity}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Ulica i numer *</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="np. Pawia 5"
                        placeholderTextColor={colors.muted}
                        value={street}
                        onChangeText={setStreet}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Kod pocztowy</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="np. 31-154"
                        placeholderTextColor={colors.muted}
                        value={postalCode}
                        onChangeText={setPostalCode}
                    />

                    {/* Photo Placeholder */}
                    <Text style={[styles.label, { color: colors.text, marginTop: 20 }]}>Zdjęcie Lokalu</Text>
                    <TouchableOpacity style={[styles.logoPicker, { borderColor: colors.muted, borderStyle: 'dashed' }]}>
                        <Ionicons name="camera-outline" size={32} color={colors.muted} />
                        <Text style={{ color: colors.muted }}>Dodaj zdjęcie (wkrótce)</Text>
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
        height: 100,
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
});

export default AddKebabPointScreen;
