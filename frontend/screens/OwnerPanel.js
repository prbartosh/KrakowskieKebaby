import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const OwnerPanel = ({ navigation }) => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchMyBrands = async () => {
        setLoading(true);
        try {
            const data = await brandAPI.getMyList(state.userToken);
            setBrands(data);
        } catch (error) {
            console.error("Failed to fetch my brands:", error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchMyBrands();
        }, [])
    );

    const renderItem = ({ item }) => (
        <TouchableOpacity 
            style={[styles.card, { backgroundColor: colors.card }]}
            onPress={() => navigation.navigate('EditBrand', { brand: item })}
        >
            <View style={styles.cardContent}>
                <View style={styles.imageContainer}>
                    {/* Placeholder for logo if needed */}
                    <Ionicons name="restaurant" size={30} color={colors.primary} />
                </View>
                <View style={styles.textContainer}>
                    <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                    <Text numberOfLines={1} style={[styles.description, { color: colors.muted }]}>
                        {item.description || "Brak opisu"}
                    </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={brands}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="fast-food-outline" size={64} color={colors.muted} />
                            <Text style={[styles.emptyText, { color: colors.muted }]}>
                                Nie masz jeszcze żadnych marek.
                            </Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity 
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('AddBrand')}
            >
                <Ionicons name="add" size={24} color="#fff" />
                <Text style={styles.fabText}>Dodaj Markę</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 20,
        paddingBottom: 100, // Space for FAB
    },
    card: {
        borderRadius: 12,
        marginBottom: 15,
        elevation: 2,
        padding: 15,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    imageContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    description: {
        fontSize: 14,
        marginTop: 2,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        marginTop: 10,
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 30,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 30,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    fabText: {
        color: '#fff',
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
});

export default OwnerPanel;
