import React, { useCallback, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, Animated } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { brandAPI, restaurantAPI } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const BrandItem = ({ item, navigation, token, colors, onPointAdded }) => {
    const [expanded, setExpanded] = useState(false);
    const [loadingPoints, setLoadingPoints] = useState(false);
    const [kebabPoints, setKebabPoints] = useState([]);
    const [pointsLoaded, setPointsLoaded] = useState(false);

    // Refresh points if needed (e.g. after adding new one)
    const fetchPoints = async () => {
        setLoadingPoints(true);
        try {
            const allPoints = await restaurantAPI.getMyKebabPoints(token);
            // Log raw data to inspect structure and content
            console.log("OWNER PANEL POINTS RAW:", JSON.stringify(allPoints, null, 2)); 
            
            // Ensure we have an array
            const pointsArray = Array.isArray(allPoints) ? allPoints : [];

            const filteredPoints = pointsArray.filter(p => p.brand_id === item.id);
            // Sort by ID to keep order stable
            filteredPoints.sort((a, b) => a.id - b.id);
            setKebabPoints(filteredPoints);
            setPointsLoaded(true);
        } catch (error) {
            console.error("Failed to load points:", error);
            setKebabPoints([]);
        } finally {
            setLoadingPoints(false);
        }
    };

    const toggleExpand = async () => {
        if (!expanded) {
             // Always fetch fresh data on expand to see new points
             await fetchPoints();
        }
        setExpanded(!expanded);
    };

    const handlePointAction = (msg) => {
        if (onPointAdded) onPointAdded(msg); // Notify parent to show toast
        fetchPoints(); // Refresh local list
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
                        onPress={() => navigation.navigate('EditBrand', { 
                            brand: item,
                            onGoBack: handlePointAction // Reuse handler to show toast and refresh
                        })}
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
                            <TouchableOpacity 
                                key={point.id} 
                                style={styles.pointItem}
                                onPress={() => navigation.navigate('EditKebabPoint', {
                                    kebabPoint: point,
                                    onGoBack: handlePointAction // Use local handler to refresh list
                                })}
                            >
                                <Ionicons name="location-outline" size={16} color={colors.muted} />
                                <Text style={[styles.pointName, { color: colors.text }]}>
                                    {point.address?.street || point.address?.city || point.name}
                                </Text>
                                <Ionicons name="chevron-forward" size={16} color={colors.muted} style={{ marginLeft: 'auto' }} />
                            </TouchableOpacity>
                        ))
                    )}
                    
                    {/* Add Point Button */}
                    <TouchableOpacity 
                        style={styles.addPointButton}
                        onPress={() => navigation.navigate('AddKebabPoint', { 
                            brandId: item.id, 
                            brandName: item.name,
                            onGoBack: handlePointAction // Use local handler
                        })}
                    >
                         <Text style={{ color: colors.primary, fontSize: 14, fontWeight: 'bold' }}>+ Dodaj Lokal</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

const OwnerPanel = ({ navigation, route }) => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(true);
    const [successMsg, setSuccessMsg] = useState('');

    // Animation value (starts off-screen upwards)
    const slideAnim = useRef(new Animated.Value(-100)).current;

    const handleSuccess = (msg) => {
        setSuccessMsg(msg);
        fetchMyBrands();
    };

    useEffect(() => {
        if (successMsg) {
            // Slide Down
            Animated.timing(slideAnim, {
                toValue: 20, // Final position (top margin)
                duration: 300,
                useNativeDriver: true,
            }).start();

            // Wait 3 seconds then Slide Up
            const timer = setTimeout(() => {
                Animated.timing(slideAnim, {
                    toValue: -100, // Hide off-screen
                    duration: 300,
                    useNativeDriver: true,
                }).start(() => {
                    setSuccessMsg(''); // Clear message after animation
                });
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [successMsg]);

    const fetchMyBrands = async () => {
        setLoading(true);
        try {
            const data = await brandAPI.getMyList(state.userToken);
            // Sort by ID to keep order stable after updates
            data.sort((a, b) => a.id - b.id);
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
            {/* Animated Success Banner */}
            {successMsg ? (
                <Animated.View 
                    style={[
                        styles.successBanner, 
                        { transform: [{ translateY: slideAnim }] }
                    ]}
                >
                    <Ionicons name="checkmark-circle" size={24} color="#2e7d32" />
                    <Text style={styles.successText}>{successMsg}</Text>
                </Animated.View>
            ) : null}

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
                            onPointAdded={handleSuccess} 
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
                onPress={() => navigation.navigate('AddBrand', { onGoBack: handleSuccess })}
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
    successBanner: {
        position: 'absolute', // Float over content
        top: 0, // Initial top (will be animated via translateY)
        left: 20,
        right: 20,
        zIndex: 100, // Ensure it's on top
        backgroundColor: '#e8f5e9',
        borderColor: '#4caf50',
        borderWidth: 1,
        padding: 15,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 10,
        elevation: 6, // Higher shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    successText: {
        color: '#2e7d32', // Darker green text
        fontWeight: 'bold',
        marginLeft: 10,
        fontSize: 16,
        flex: 1,
    },
});

export default OwnerPanel;
