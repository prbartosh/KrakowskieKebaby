import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const EditBrandScreen = ({ route, navigation }) => {
    const { brand } = route.params; // Get brand data passed from navigation
    const { colors } = useTheme();
    const { state } = useAuth();
    
    const [name, setName] = useState(brand.name);
    const [description, setDescription] = useState(brand.description || '');
    const [loading, setLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const handleUpdate = async () => {
        if (!name.trim()) {
            Alert.alert("Błąd", "Nazwa marki jest wymagana.");
            return;
        }

        setLoading(true);
        try {
            await brandAPI.update(brand.id, name, description, state.userToken);
            Alert.alert(
                "Sukces", 
                "Dane marki zostały zaktualizowane.",
                [{ text: "OK", onPress: () => navigation.goBack() }]
            );
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się zaktualizować: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = () => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm(`Czy na pewno chcesz usunąć markę "${brand.name}"? Tej operacji nie można cofnąć.`);
            if (confirmed) {
                handleDelete();
            }
        } else {
            Alert.alert(
                "Usuń Markę",
                `Czy na pewno chcesz usunąć markę "${brand.name}"? Tej operacji nie można cofnąć.`,
                [
                    { text: "Anuluj", style: "cancel" },
                    { 
                        text: "Usuń", 
                        style: "destructive", 
                        onPress: handleDelete 
                    }
                ]
            );
        }
    };

    const handleDelete = async () => {
        setDeleteLoading(true);
        try {
            await brandAPI.delete(brand.id, state.userToken);
            Alert.alert(
                "Usunięto", 
                "Marka została usunięta pomyślnie.",
                [{ text: "OK", onPress: () => navigation.goBack() }]
            );
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się usunąć: " + error.message);
            setDeleteLoading(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                
                <View style={[styles.card, { backgroundColor: colors.card }]}>
                    <Text style={[styles.label, { color: colors.text }]}>Nazwa Marki</Text>
                    <TextInput
                        style={[styles.input, { borderColor: colors.muted, color: colors.text }]}
                        value={name}
                        onChangeText={setName}
                        placeholder="Nazwa marki"
                        placeholderTextColor={colors.muted}
                    />

                    <Text style={[styles.label, { color: colors.text }]}>Opis</Text>
                    <TextInput
                        style={[styles.input, styles.textArea, { borderColor: colors.muted, color: colors.text }]}
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Opis..."
                        placeholderTextColor={colors.muted}
                        multiline
                        numberOfLines={4}
                    />

                    {/* Update Button */}
                    <TouchableOpacity 
                        style={[styles.button, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
                        onPress={handleUpdate}
                        disabled={loading || deleteLoading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Zapisz Zmiany</Text>
                        )}
                    </TouchableOpacity>

                    {/* Delete Button */}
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
                                <Text style={[styles.deleteText, { color: '#d32f2f' }]}> Usuń Markę</Text>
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
    },
});

export default EditBrandScreen;
