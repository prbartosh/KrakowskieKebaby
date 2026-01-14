import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI, restaurantAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const BrandItem = ({ item, navigation, token, colors }) => {
    const [expanded, setExpanded] = useState(false);
    const [loadingPoints, setLoadingPoints] = useState(false);
    const [kebabPoints, setKebabPoints] = useState([]);
    const [pointsLoaded, setPointsLoaded] = useState(false);

    const toggleExpand = async () => {
        if (!expanded && !pointsLoaded) {
            setLoadingPoints(true);
            try {
                // Fetch all user's points and filter them by brand ID on client side
                const allPoints = await restaurantAPI.getMyKebabPoints(token);
                const filteredPoints = allPoints.filter(p => p.brand_id === item.id);
                setKebabPoints(filteredPoints);
                setPointsLoaded(true);
            } catch (error) {
                console.error("Failed to load points:", error);
            } finally {
                setLoadingPoints(false);
            }
        }
        setExpanded(!expanded);
    };

    return (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
            {/* Main Header Row */}
            <View style={styles.cardHeader}>
                <View style={styles.imageContainer}>
                    <Ionicons name="restaurant" size={24} color={colors.primary} />
                </View>
                
                <View style={styles.textContainer}>
                    <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                    {item.description ? (
                        <Text numberOfLines={1} style={[styles.description, { color: colors.muted }]}>
                            {item.description}
                        </Text>
                    ) : null}
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                    <TouchableOpacity 
                        style={styles.iconButton}
                        onPress={() => navigation.navigate('EditBrand', { brand: item })}
                    >
                        <Ionicons name="pencil" size={20} color={colors.primary} />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconButton, { marginLeft: 10 }]}
                        onPress={toggleExpand}
                    >
                        <Ionicons 
                            name={expanded ? "chevron-up" : "chevron-down"} 
                            size={24} 
                            color={colors.muted} 
                        />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Expanded Content (Kebab Points List) */}
            {expanded && (
                <View style={[styles.pointsList, { borderTopColor: colors.border || '#eee' }]}>
                    {loadingPoints ? (
                        <ActivityIndicator size="small" color={colors.primary} style={{ margin: 10 }} />
                    ) : kebabPoints.length === 0 ? (
                        <Text style={[styles.noPointsText, { color: colors.muted }]}>
                            Brak lokali dla tej marki.
                        </Text>
                    ) : (
                        kebabPoints.map((point) => (
                            <View key={point.id} style={styles.pointItem}>
                                <Ionicons name="location-outline" size={16} color={colors.muted} />
                                <Text style={[styles.pointName, { color: colors.text }]}>
                                    {point.address || `Lokal #${point.id}`}
                                </Text>
                            </View>
                        ))
                    )}
                    
                    {/* Add Point Button */}
                    <TouchableOpacity 
                        style={styles.addPointButton}
                        onPress={() => navigation.navigate('AddKebabPoint', { 
                            brandId: item.id, 
                            brandName: item.name 
                        })}
                    >
                         <Text style={{ color: colors.primary, fontSize: 14, fontWeight: 'bold' }}>+ Dodaj Lokal</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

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
                    renderItem={({ item }) => (
                        <BrandItem 
                            item={item} 
                            navigation={navigation} 
                            token={state.userToken} 
                            colors={colors} 
                        />
                    )}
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
        overflow: 'hidden', // Ensure border radius clips content
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
    },
    imageContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    description: {
        fontSize: 12,
        marginTop: 2,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconButton: {
        padding: 8,
    },
    pointsList: {
        backgroundColor: '#fafafa', // Slightly different bg for expanded area
        padding: 15,
        borderTopWidth: 1,
    },
    pointItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    pointName: {
        marginLeft: 10,
        fontSize: 14,
    },
    noPointsText: {
        fontStyle: 'italic',
        textAlign: 'center',
        padding: 10,
    },
    addPointButton: {
        alignItems: 'center',
        marginTop: 10,
        padding: 5,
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
