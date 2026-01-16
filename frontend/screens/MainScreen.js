import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useApi } from '../hooks/useApi';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI } from '../services/api';

const MainScreen = () => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const navigation = useNavigation();
    const { toast, showToast, hideToast } = useToast();
    const [refreshing, setRefreshing] = useState(false);
    const [query, setQuery] = useState('');
    const [minRating, setMinRating] = useState(0);
    const [sortDescending, setSortDescending] = useState(true);
    const [selectedTags, setSelectedTags] = useState([]);

    const availableTags = [
        { id: 'halal', emoji: '🕋', label: 'Halal' },
        { id: 'vegan', emoji: '🥬', label: 'Vege' },
        { id: 'spicy', emoji: '🌶️', label: 'Ostre' },
        { id: 'xxl', emoji: '🍖', label: 'XXL' },
        { id: 'late', emoji: '🌙', label: 'Nocne' },
        { id: 'budget', emoji: '💰', label: 'Tanie' },
        { id: 'premium', emoji: '⭐', label: 'Premium' },
        { id: 'delivery', emoji: '🚚', label: 'Dostawa' },
    ];

    // Use the custom hook for API calls
    const { data, loading, error, refetch } = useApi(
      () => restaurantAPI.getAll(state?.userToken),
      [state?.userToken]
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const rollTheDice = () => {
        if (!data || data.length === 0) return;
        const randomItem = data[Math.floor(Math.random() * data.length)];
        navigation.navigate('Details', { item: randomItem });
        showToast('Wylosowano losowy kebab! 🎲');
    };

    // Auto-assign tags based on name/description (would ideally come from backend)
    const getRestaurantTags = (restaurant) => {
        const tags = [];
        const name = (restaurant.name || '').toLowerCase();
        const desc = (restaurant.description || '').toLowerCase();
        const combined = name + ' ' + desc;
        
        if (combined.includes('halal')) tags.push('halal');
        if (combined.includes('vege') || combined.includes('vegan')) tags.push('vegan');
        if (combined.includes('ostre') || combined.includes('spicy') || combined.includes('hot')) tags.push('spicy');
        if (combined.includes('xxl') || combined.includes('duży')) tags.push('xxl');
        if (combined.includes('24') || combined.includes('nocne') || combined.includes('late')) tags.push('late');
        if ((restaurant.rating ?? 0) >= 4.5) tags.push('premium');
        if ((restaurant.rating ?? 0) >= 3.5 && (restaurant.rating ?? 0) < 4.5) tags.push('budget');
        tags.push('delivery'); // Assume all have delivery
        
        return tags;
    };

    const toggleTag = (tagId) => {
        setSelectedTags(prev => 
            prev.includes(tagId) 
                ? prev.filter(t => t !== tagId)
                : [...prev, tagId]
        );
    };

    // Select today's pick - deterministic based on day of year
    const todaysPick = useMemo(() => {
        if (!data || data.length === 0) return null;
        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        return data[dayOfYear % data.length];
    }, [data]);

    // New & Trending - highest rated from last 30 days (simulated as top rated)
    const newAndTrending = useMemo(() => {
        if (!data || data.length === 0) return [];
        return [...data]
            .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
            .slice(0, 5);
    }, [data]);

    // Group by neighborhoods (using address.street as proxy)
    const neighborhoods = useMemo(() => {
        if (!data || data.length === 0) return [];
        const grouped = {};
        data.forEach(item => {
            const area = item.address?.street?.split(' ')[0] || 'Centrum';
            if (!grouped[area]) grouped[area] = [];
            grouped[area].push(item);
        });
        return Object.entries(grouped).map(([name, items]) => ({ name, items }));
    }, [data]);

    // Derived filtered data
    const filteredData = useMemo(() => {
        let items = [...(data || [])].map(item => ({
            ...item,
            tags: getRestaurantTags(item)
        }));
        
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            items = items.filter(d => (d.name || '').toLowerCase().includes(q));
        }
        if (minRating > 0) {
            items = items.filter(d => (d.rating ?? 0) >= minRating);
        }
        // Filter by selected tags (item must have ALL selected tags)
        if (selectedTags.length > 0) {
            items = items.filter(item => 
                selectedTags.every(tag => item.tags.includes(tag))
            );
        }
        items.sort((a, b) => {
            const ra = a.rating ?? 0;
            const rb = b.rating ?? 0;
            return sortDescending ? (rb - ra) : (ra - rb);
        });
        return items;
    }, [data, query, minRating, sortDescending, selectedTags]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }] }>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Odkrywaj kebaby 🥙</Text>
                
                {/* Today's Pick Hero Card */}
                {!loading && todaysPick && (
                    <TouchableOpacity
                        style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => navigation.navigate('Details', { item: todaysPick })}
                        activeOpacity={0.9}
                    >
                        <ImageBackground
                            source={{ uri: todaysPick.photos?.[0]?.url || 'https://via.placeholder.com/400x200' }}
                            style={styles.heroImage}
                            imageStyle={styles.heroImageStyle}
                        >
                            <View style={styles.heroOverlay}>
                                <View style={styles.heroBadge}>
                                    <Text style={styles.heroBadgeText}>⭐ Dziś polecamy</Text>
                                </View>
                                <View style={styles.heroContent}>
                                    <Text style={styles.heroTitle} numberOfLines={1}>{todaysPick.name}</Text>
                                    <Text style={styles.heroSubtitle} numberOfLines={1}>{todaysPick.address?.street || 'Kraków'}</Text>
                                    <View style={styles.heroStats}>
                                        <Text style={styles.heroRating}>⭐ {todaysPick.rating?.toFixed(1) || 'N/A'}</Text>
                                        {todaysPick.reviewsCount > 0 && (
                                            <Text style={styles.heroReviews}>• {todaysPick.reviewsCount} opinii</Text>
                                        )}
                                    </View>
                                </View>
                            </View>
                        </ImageBackground>
                    </TouchableOpacity>
                )}
                
                {/* New & Trending Carousel */}
                {!loading && newAndTrending.length > 0 && (
                    <View style={styles.carouselSection}>
                        <Text style={[styles.carouselTitle, { color: colors.text }]}>🔥 Nowe & Na topie</Text>
                        <FlatList
                            horizontal
                            data={newAndTrending}
                            keyExtractor={(item) => `trending-${item.id}`}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.carouselCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                                    onPress={() => navigation.navigate('Details', { item })}
                                >
                                    <ImageBackground
                                        source={{ uri: item.photos?.[0]?.url || 'https://via.placeholder.com/150' }}
                                        style={styles.carouselImage}
                                        imageStyle={styles.carouselImageStyle}
                                    >
                                        <View style={styles.carouselOverlay}>
                                            <Text style={styles.carouselCardTitle} numberOfLines={1}>{item.name}</Text>
                                            <Text style={styles.carouselRating}>⭐ {item.rating?.toFixed(1) || 'N/A'}</Text>
                                        </View>
                                    </ImageBackground>
                                </TouchableOpacity>
                            )}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.carouselContent}
                        />
                    </View>
                )}
                
                {/* Tag Filters */}
                {!loading && (
                    <View style={styles.tagSection}>
                        <View style={styles.tagHeader}>
                            <Text style={[styles.tagTitle, { color: colors.text }]}>Filtruj po tagach</Text>
                            {selectedTags.length > 0 && (
                                <TouchableOpacity onPress={() => setSelectedTags([])}>
                                    <Text style={[styles.clearTags, { color: colors.primary }]}>
                                        Wyczyść ({selectedTags.length})
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        <View style={styles.tagChips}>
                            {availableTags.map(tag => (
                                <TouchableOpacity
                                    key={tag.id}
                                    style={[
                                        styles.tagChip,
                                        { backgroundColor: colors.card, borderColor: colors.border },
                                        selectedTags.includes(tag.id) && { backgroundColor: colors.primary, borderColor: colors.primary }
                                    ]}
                                    onPress={() => toggleTag(tag.id)}
                                >
                                    <Text style={styles.tagEmoji}>{tag.emoji}</Text>
                                    <Text style={[
                                        styles.tagLabel,
                                        { color: colors.text },
                                        selectedTags.includes(tag.id) && { color: '#fff' }
                                    ]}>{tag.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* Roll the Dice */}
                {!loading && data && data.length > 0 && (
                    <TouchableOpacity
                        style={[styles.diceButton, { backgroundColor: colors.primary }]}
                        onPress={rollTheDice}
                    >
                        <Text style={styles.diceEmoji}>🎲</Text>
                        <Text style={styles.diceText}>Losuj kebab!</Text>
                    </TouchableOpacity>
                )}
                
                <View style={styles.searchRow}>
                    <TextInput
                        placeholder="Szukaj lokalu po nazwie"
                        placeholderTextColor={colors.muted}
                        value={query}
                        onChangeText={setQuery}
                        style={[styles.searchInput, { backgroundColor: colors.screenBackground, color: colors.text, borderColor: colors.border }]}
                    />
                </View>
                <View style={styles.filtersRow}>
                    <View style={styles.ratingFilters}>
                        <TouchableOpacity
                            style={[styles.filterButton, { backgroundColor: colors.card, borderColor: colors.border }, minRating === 0 && { borderWidth: 2 }]}
                            onPress={() => setMinRating(0)}
                        >
                            <Text style={[styles.filterText, { color: colors.text }]}>Wszystkie</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.filterButton, { backgroundColor: colors.card, borderColor: colors.border }, minRating === 4 && { borderWidth: 2 }]}
                            onPress={() => setMinRating(4)}
                        >
                            <Text style={[styles.filterText, { color: colors.text }]}>Ocena ≥ 4</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.filterButton, { backgroundColor: colors.card, borderColor: colors.border }, minRating === 3 && { borderWidth: 2 }]}
                            onPress={() => setMinRating(3)}
                        >
                            <Text style={[styles.filterText, { color: colors.text }]}>Ocena ≥ 3</Text>
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                        style={[styles.sortButton, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => setSortDescending(s => !s)}
                    >
                        <Text style={[styles.sortText, { color: colors.text }]}>{sortDescending ? 'Sort: ↓' : 'Sort: ↑'}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* All Restaurants Section */}
            {!loading && !error && filteredData.length > 0 && (
                <View style={styles.allRestaurantsHeader}>
                    <Text style={[styles.allRestaurantsTitle, { color: colors.text }]}>
                        Wszystkie lokale ({filteredData.length})
                    </Text>
                </View>
            )}

            {loading ? (
                <View style={styles.listContent}>
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                </View>
            ) : error ? (
                <View style={styles.errorContainer}>
                    <EmptyState
                        icon="alert-circle-outline"
                        title="Wystąpił błąd"
                        message={error}
                        actionLabel="Spróbuj ponownie"
                        onAction={refetch}
                    />
                </View>
            ) : (
                <FlatList
                    data={filteredData}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                        <RestaurantCard item={item} onFavoriteToggle={showToast} />
                    )}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                    }
                    ListEmptyComponent={
                        <View style={styles.listContainer}>
                            <EmptyState
                                icon="search-outline"
                                title="Nie znaleziono lokali"
                                message="Spróbuj zmienić filtry lub wyszukaj inną nazwę"
                            />
                        </View>
                    }
                />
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
        fontWeight: '700',
        letterSpacing: -0.5,
        lineHeight: 34,
    },
    heroCard: {
        marginTop: 16,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    heroImage: {
        width: '100%',
        height: 200,
        justifyContent: 'flex-end',
    },
    heroImageStyle: {
        borderRadius: 20,
    },
    heroOverlay: {
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        padding: 16,
    },
    heroBadge: {
        alignSelf: 'flex-start',
        backgroundColor: '#FFD700',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 8,
    },
    heroBadgeText: {
        color: '#000',
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    heroContent: {
        gap: 4,
    },
    heroTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: -0.3,
    },
    heroSubtitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#fff',
        opacity: 0.9,
    },
    heroStats: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 4,
    },
    heroRating: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFD700',
    },
    heroReviews: {
        fontSize: 12,
        fontWeight: '500',
        color: '#fff',
        opacity: 0.8,
    },
    carouselSection: {
        marginTop: 16,
    },
    carouselTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 12,
        letterSpacing: -0.3,
    },
    carouselContent: {
        gap: 12,
        paddingRight: 24,
    },
    carouselCard: {
        width: 150,
        height: 120,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    carouselImage: {
        width: '100%',
        height: '100%',
        justifyContent: 'flex-end',
    },
    carouselImageStyle: {
        borderRadius: 16,
    },
    carouselOverlay: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        padding: 10,
    },
    carouselCardTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 2,
    },
    carouselRating: {
        fontSize: 12,
        fontWeight: '600',
        color: '#FFD700',
    },
    tagSection: {
        marginTop: 16,
    },
    tagHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    tagTitle: {
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    clearTags: {
        fontSize: 14,
        fontWeight: '600',
    },
    tagChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tagChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1.5,
        gap: 6,
    },
    tagEmoji: {
        fontSize: 14,
    },
    tagLabel: {
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    diceButton: {
        marginTop: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 16,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    diceEmoji: {
        fontSize: 20,
    },
    diceText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
        letterSpacing: 0.3,
    },
    allRestaurantsHeader: {
        paddingHorizontal: 24,
        paddingVertical: 16,
        paddingTop: 24,
    },
    allRestaurantsTitle: {
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    listContent: {
        padding: 16,
        gap: 12,
    },
    searchRow: {
        width: '100%',
        marginTop: 12,
    },
    searchInput: {
        borderRadius: 12,
        height: 48,
        paddingHorizontal: 14,
        borderWidth: 1.5,
        fontSize: 14,
        fontWeight: '500',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    filtersRow: {
        width: '100%',
        marginTop: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    ratingFilters: {
        flexDirection: 'row',
        gap: 8,
        flex: 1,
    },
    filterButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1.5,
    },
    filterText: {
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
        letterSpacing: 0.2,
    },
    sortButton: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 10,
        borderWidth: 1.5,
    },
    sortText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    listContainer: {
        minHeight: 300,
        justifyContent: 'center',
    },
    errorContainer: {
        flex: 1,
    },
});

export default MainScreen;