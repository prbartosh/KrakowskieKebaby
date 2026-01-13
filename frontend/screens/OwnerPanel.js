import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const OwnerPanel = () => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAddRestaurant = async () => {
        if (!name.trim()) {
            Alert.alert("Błąd", "Nazwa restauracji jest wymagana.");
            return;
        }

        setLoading(true);
        try {
            const response = await brandAPI.create(name, description, state.userToken);
            console.log("Restaurant created:", response);
            
            Alert.alert("Sukces", `Restauracja "${name}" została dodana do bazy danych!`);
            
            // Clear form
            setName('');
            setDescription('');
        } catch (error) {
            console.error("Failed to add restaurant:", error);
            Alert.alert("Błąd", "Nie udało się dodać restauracji: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <Text style={[styles.title, { color: colors.text }]}>Dodaj Nową Restaurację</Text>
                
                {/* Form Section */}
                <View style={[styles.card, { backgroundColor: colors.card }]}>
                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Restauracji</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="np. Kebab u Ali"
                        placeholderTextColor={colors.muted}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Opis</Text>
                    <TextInput
                        style={[styles.input, styles.textArea, { borderColor: colors.muted, color: colors.text }]}
                        placeholder="Opisz swój lokal..."
                        placeholderTextColor={colors.muted}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Logo</Text>
                    <TouchableOpacity style={[styles.logoPicker, { borderColor: colors.muted, borderStyle: 'dashed' }]}>
                        <Ionicons name="image-outline" size={32} color={colors.muted} />
                        <Text style={{ color: colors.muted }}>Wybierz logo</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleAddRestaurant}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Dodaj Restaurację</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Info Section */}
                <View style={[styles.infoCard, { backgroundColor: '#e3f2fd' }]}>
                    <Ionicons name="information-circle-outline" size={24} color="#1976d2" />
                    <Text style={styles.infoText}>
                        Po dodaniu restauracji będziesz mógł zarządzać jej menu i lokalizacjami.
                    </Text>
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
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
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 15,
    },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    logoPicker: {
        height: 120,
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
        marginTop: 10,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    infoCard: {
        flexDirection: 'row',
        padding: 15,
        borderRadius: 10,
        marginTop: 25,
        alignItems: 'center',
    },
    infoText: {
        color: '#1976d2',
        marginLeft: 10,
        flex: 1,
        fontSize: 14,
    },
});

export default OwnerPanel;
