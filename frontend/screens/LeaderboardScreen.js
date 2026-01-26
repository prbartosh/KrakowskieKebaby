import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, RefreshControl, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useApi } from '../hooks/useApi';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const LeaderboardScreen = () => {
    const [category, setCategory] = useState('overall');
    const [refreshing, setRefreshing] = useState(false);
    const { colors } = useTheme();
    const { state } = useAuth();
    const navigation = useNavigation();
    const { toast, showToast, hideToast } = useToast();

    const categories = [
        { id: 'overall', label: 'Ogólnie', emoji: '🏆' },
        { id: 'value', label: 'Cena/Jakość', emoji: '💰' },
        { id: 'late', label: 'Nocne', emoji: '🌙' },
    ];

    // Use the custom hook for API calls
    const { data, loading, error, refetch } = useApi(
      () => restaurantAPI.getAll(state?.userToken),
      [state?.userToken]
    );

    useFocusEffect(
        useCallback(() => {
            refetch();
        }, [])
    );

    useEffect(() => {
        if (data) {
            console.log("LEADERBOARD DATA FETCHED:", JSON.stringify(data, null, 2));
        }
    }, [data]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const getMedalEmoji = (rank) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return `#${rank}`;
    };

    // Top 10 ranked by category
    const topTen = useMemo(() => {
        let items = [...(data || [])];
        
        // Helper to get rating safely (backend might send 'average_rating' or 'rating')
        const getRating = (item) => item.average_rating ?? item.rating ?? 0;

        // Sort by category logic (simplified)
        if (category === 'overall') {
            items.sort((a, b) => getRating(b) - getRating(a));
        } else if (category === 'value') {
            // Simulate value score (would need price data)
            items.sort((a, b) => getRating(b) - getRating(a));
        } else if (category === 'late') {
            // Simulate late-night filtering
            items.sort((a, b) => getRating(b) - getRating(a));
        }
        
        return items.slice(0, 10);
    }, [data, category]);

    // Remove old filteredData - no longer needed

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            {loading ? (
                <View style={styles.listContent}>
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                </View>
            ) : error ? (
                <EmptyState
                    icon="alert-circle-outline"
                    title="Wystąpił błąd"
                    message={error}
                    actionLabel="Spróbuj ponownie"
                    onAction={handleRefresh}
                />
            ) : (
                <>
                    <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                        <Text style={[styles.headerTitle, { color: colors.text }]}>🏆 Top 10 Kebabów</Text>
                        <Text style={[styles.subTitle, { color: colors.muted }]}>Najlepsze lokale w Krakowie</Text>
                        
                        {/* Category Tabs */}
                        <View style={styles.categoryTabs}>
                            {categories.map(cat => (
                                <TouchableOpacity
                                    key={cat.id}
                                    style={[
                                        styles.categoryTab,
                                        { backgroundColor: colors.card, borderColor: colors.border },
                                        category === cat.id && { backgroundColor: colors.primary, borderColor: colors.primary }
                                    ]}
                                    onPress={() => setCategory(cat.id)}
                                >
                                    <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                                    <Text style={[
                                        styles.categoryLabel,
                                        { color: colors.text },
                                        category === cat.id && { color: '#fff' }
                                    ]}>{cat.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <FlatList
                        data={topTen}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={({ item, index }) => (
                            <TouchableOpacity
                                style={[styles.leaderboardRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
                                onPress={() => navigation.navigate('Details', { item })}
                                activeOpacity={0.7}
                            >
                                <View style={styles.rankBadge}>
                                    <Text style={styles.rankText}>{getMedalEmoji(index + 1)}</Text>
                                </View>
                                <Image
                                    source={{ uri: item.photos?.[0]?.url || 'https://via.placeholder.com/60' }}
                                    style={styles.rowImage}
                                />
                                <View style={styles.rowContent}>
                                    <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
                                    <Text style={[styles.rowAddress, { color: colors.muted }]} numberOfLines={1}>
                                        {item.address?.street || 'Kraków'}
                                    </Text>
                                </View>
                                <View style={styles.rowRating}>
                                    <Text style={styles.ratingValue}>⭐ {(item.average_rating ?? item.rating ?? 0).toFixed(1)}</Text>
                                    {item.reviewsCount > 0 && (
                                        <Text style={[styles.reviewCount, { color: colors.muted }]}>
                                            {item.reviewsCount} opinii
                                        </Text>
                                    )}
                                </View>
                            </TouchableOpacity>
                        )}
                        ListEmptyComponent={() => (
                            <EmptyState
                                icon="trophy-outline"
                                title="Brak wyników"
                                message="Nie znaleziono kebabów dla tej kategorii"
                            />
                        )}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                                colors={[colors.primary]}
                                tintColor={colors.text}
                            />
                        }
                    />
                </>
            )}
            <Toast {...toast} onDismiss={hideToast} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerContainer: {
        paddingHorizontal: 24,
        paddingVertical: 20,
        paddingTop: 12,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        letterSpacing: -0.5,
        textAlign: 'center',
    },
    subTitle: {
        fontSize: 14,
        fontWeight: '500',
        marginTop: 4,
        marginBottom: 16,
        textAlign: 'center',
    },
    categoryTabs: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 8,
    },
    categoryTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        gap: 6,
    },
    categoryEmoji: {
        fontSize: 16,
    },
    categoryLabel: {
        fontSize: 13,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    listContent: {
        padding: 0,
    },
    leaderboardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        gap: 12,
    },
    rankBadge: {
        width: 40,
        alignItems: 'center',
    },
    rankText: {
        fontSize: 22,
        fontWeight: '800',
    },
    rowImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
        backgroundColor: '#f0f0f0',
    },
    rowContent: {
        flex: 1,
        gap: 4,
    },
    rowName: {
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    rowAddress: {
        fontSize: 13,
        fontWeight: '500',
    },
    rowRating: {
        alignItems: 'flex-end',
        gap: 2,
    },
    ratingValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFD700',
    },
    reviewCount: {
        fontSize: 11,
        fontWeight: '500',
    },
});

export default LeaderboardScreen;