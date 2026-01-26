import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useApi } from '../hooks/useApi';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI, isRestaurantOpen } from '../services/api';
import { selectionChanged, mediumImpact } from '../utils/haptics';

// Predefined tag emojis for display
const TAG_EMOJIS = {
    'halal': '🕋',
    'vegan': '🥬',
    'vege': '🥬',
    'vegetarian': '🥬',
    'spicy': '🌶️',
    'ostre': '🌶️',
    'xxl': '🍖',
    'duży': '🍖',
    'nocne': '🌙',
    'late': '🌙',
    'tanie': '💰',
    'budget': '💰',
    'premium': '⭐',
    'dostawa': '🚚',
    'delivery': '🚚',
    'kebab': '🥙',
    'falafel': '🧆',
    'kurczak': '🍗',
    'wołowina': '🥩',
    'baranina': '🐑',
};

const getTagEmoji = (tagName) => {
    const lower = (tagName || '').toLowerCase();
    return TAG_EMOJIS[lower] || '🏷️';
};

const MainScreen = () => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const navigation = useNavigation();
    const { toast, showToast, hideToast } = useToast();
    const [refreshing, setRefreshing] = useState(false);
    const [query, setQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [minRating, setMinRating] = useState(0);
    const [sortOption, setSortOption] = useState('rating-desc'); // rating-desc, rating-asc, name-asc, name-desc, reviews-desc
    const [selectedTags, setSelectedTags] = useState([]);
    const [showFilters, setShowFilters] = useState(false);
    const [openNowFilter, setOpenNowFilter] = useState(false);

    // Debounce search query for better performance
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(query);
        }, 300);
        return () => clearTimeout(timer);
    }, [query]);

    const { data, loading, error, refetch } = useApi(
      () => restaurantAPI.getAll(state?.userToken),
      [state?.userToken]
    );

    // Collect all unique tags from backend data
    const availableTags = useMemo(() => {
        if (!data || data.length === 0) return [];
        const tagSet = new Set();
        data.forEach(restaurant => {
            if (Array.isArray(restaurant.tags)) {
                restaurant.tags.forEach(tag => tagSet.add(tag));
            }
        });
        return Array.from(tagSet).map(tag => ({
            id: tag.toLowerCase(),
            label: tag,
            emoji: getTagEmoji(tag),
        })).sort((a, b) => a.label.localeCompare(b.label));
    }, [data]);

    useFocusEffect(
        useCallback(() => {
            refetch();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const rollTheDice = () => {
        if (!data || data.length === 0) return;
        mediumImpact();
        const randomItem = data[Math.floor(Math.random() * data.length)];
        navigation.navigate('Details', { item: randomItem });
        showToast('Wylosowano losowy kebab! 🎲');
    };

    // Helper: get tags from backend OR generate from name/description as fallback
    const getRestaurantTags = (restaurant) => {
        // If backend provides tags, use them
        if (Array.isArray(restaurant.tags) && restaurant.tags.length > 0) {
            return restaurant.tags.map(t => t.toLowerCase());
        }
        // Fallback: generate from name/description
        const tags = [];
        const name = (restaurant.name || '').toLowerCase();
        const desc = (restaurant.description || '').toLowerCase();
        const combined = name + ' ' + desc;
        if (combined.includes('halal')) tags.push('halal');
        if (combined.includes('vege') || combined.includes('vegan')) tags.push('vegan');
        if (combined.includes('ostre') || combined.includes('spicy')) tags.push('spicy');
        if (combined.includes('xxl') || combined.includes('duży')) tags.push('xxl');
        if (combined.includes('nocne') || combined.includes('late')) tags.push('nocne');
        return tags;
    };

    // Get rating - prefer average_rating from backend, fallback to rating
    const getRestaurantRating = (restaurant) => {
        if (restaurant.average_rating !== undefined && restaurant.average_rating !== null) {
            return parseFloat(restaurant.average_rating);
        }
        if (restaurant.rating !== undefined && restaurant.rating !== null) {
            return parseFloat(restaurant.rating);
        }
        return 0;
    };

    const toggleTag = (tagId) => {
        selectionChanged();
        setSelectedTags(prev => prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]);
    };

    const todaysPick = useMemo(() => {
        if (!data || data.length === 0) return null;
        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        return data[dayOfYear % data.length];
    }, [data]);

    const newAndTrending = useMemo(() => {
        if (!data || data.length === 0) return [];
        return [...data].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 5);
    }, [data]);

    const filteredData = useMemo(() => {
        let items = [...(data || [])].map(item => ({ 
            ...item, 
            _tags: getRestaurantTags(item),
            _rating: getRestaurantRating(item),
            _isOpen: isRestaurantOpen(item.opening_hours),
            _reviewCount: item.review_count || 0
        }));
        
        // Filter by search query (search in name AND address)
        if (debouncedQuery.trim()) {
            const q = debouncedQuery.trim().toLowerCase();
            items = items.filter(d => {
                const name = (d.name || '').toLowerCase();
                const street = (d.address?.street || '').toLowerCase();
                const city = (d.address?.city || '').toLowerCase();
                return name.includes(q) || street.includes(q) || city.includes(q);
            });
        }
        
        // Filter by minimum rating
        if (minRating > 0) {
            items = items.filter(d => d._rating >= minRating);
        }
        
        // Filter by selected tags (must have ALL selected tags)
        if (selectedTags.length > 0) {
            items = items.filter(item => 
                selectedTags.every(tag => item._tags.includes(tag))
            );
        }
        
        // Filter by open now
        if (openNowFilter) {
            items = items.filter(item => item._isOpen === true);
        }
        
        // Sort based on selected option
        items.sort((a, b) => {
            switch (sortOption) {
                case 'rating-desc':
                    return b._rating - a._rating || a.id - b.id;
                case 'rating-asc':
                    return a._rating - b._rating || a.id - b.id;
                case 'name-asc':
                    return (a.name || '').localeCompare(b.name || '');
                case 'name-desc':
                    return (b.name || '').localeCompare(a.name || '');
                case 'reviews-desc':
                    return b._reviewCount - a._reviewCount || b._rating - a._rating;
                default:
                    return b._rating - a._rating || a.id - b.id;
            }
        });
        
        return items;
    }, [data, debouncedQuery, minRating, selectedTags, sortOption, openNowFilter]);

    // Count active filters
    const activeFilterCount = (minRating > 0 ? 1 : 0) + selectedTags.length + (openNowFilter ? 1 : 0);

    const clearFilters = () => {
        selectionChanged();
        setMinRating(0);
        setSelectedTags([]);
        setQuery('');
        setOpenNowFilter(false);
        setSortOption('rating-desc');
    };

    const header = (
        <View style={{ paddingBottom: 16 }}>
            <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }] }>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Odkrywaj kebaby 🥙</Text>
                
                {!loading && todaysPick && (
                    <TouchableOpacity
                        style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => navigation.navigate('Details', { item: todaysPick })}
                    >
                        <ImageBackground source={{ uri: todaysPick.photos?.[0]?.url || 'https://via.placeholder.com/400x200' }} style={styles.heroImage} imageStyle={styles.heroImageStyle}>
                            <View style={styles.heroOverlay}>
                                <View style={styles.heroBadge}><Text style={styles.heroBadgeText}>⭐ Dziś polecamy</Text></View>
                                <Text style={styles.heroTitle}>{todaysPick.name}</Text>
                                <Text style={styles.heroSubtitle}>{todaysPick.address?.street || 'Kraków'}</Text>
                            </View>
                        </ImageBackground>
                    </TouchableOpacity>
                )}
                
                {!loading && newAndTrending.length > 0 && (
                    <View style={styles.carouselSection}>
                        <Text style={[styles.carouselTitle, { color: colors.text }]}>🔥 Nowe & Na topie</Text>
                        <FlatList
                            horizontal
                            data={newAndTrending}
                            keyExtractor={(item) => `trending-${item.id}`}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={[styles.carouselCard, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => navigation.navigate('Details', { item })}>
                                    <ImageBackground source={{ uri: item.photos?.[0]?.url || 'https://via.placeholder.com/150' }} style={styles.carouselImage} imageStyle={styles.carouselImageStyle}>
                                        <View style={styles.carouselOverlay}>
                                            <Text style={styles.carouselCardTitle}>{item.name}</Text>
                                        </View>
                                    </ImageBackground>
                                </TouchableOpacity>
                            )}
                            showsHorizontalScrollIndicator={false}
                        />
                    </View>
                )}

                {/* Search & Filter Bar */}
                <View style={styles.searchRow}>
                    <View style={[styles.searchInputContainer, { backgroundColor: colors.screenBackground, borderColor: colors.border }]}>
                        <Ionicons name="search" size={18} color={colors.muted} style={{ marginRight: 8 }} />
                        <TextInput
                            placeholder="Szukaj po nazwie lub adresie..."
                            placeholderTextColor={colors.muted}
                            value={query}
                            onChangeText={setQuery}
                            style={[styles.searchInputText, { color: colors.text }]}
                            autoCorrect={false}
                            returnKeyType="search"
                        />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => setQuery('')}>
                                <Ionicons name="close-circle" size={18} color={colors.muted} />
                            </TouchableOpacity>
                        )}
                    </View>
                    <TouchableOpacity 
                        style={[styles.filterButton, { backgroundColor: activeFilterCount > 0 ? colors.primary : colors.screenBackground, borderColor: colors.border }]}
                        onPress={() => { selectionChanged(); setShowFilters(!showFilters); }}
                    >
                        <Ionicons name="options" size={20} color={activeFilterCount > 0 ? '#fff' : colors.text} />
                        {activeFilterCount > 0 && (
                            <View style={styles.filterBadge}>
                                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Expandable Filters Section */}
                {showFilters && !loading && (
                    <View style={[styles.filtersContainer, { backgroundColor: colors.screenBackground, borderColor: colors.border }]}>
                        {/* Open Now Filter */}
                        <View style={styles.filterSection}>
                            <TouchableOpacity
                                style={[
                                    styles.openNowButton,
                                    { backgroundColor: colors.card, borderColor: colors.border },
                                    openNowFilter && { backgroundColor: '#22c55e', borderColor: '#22c55e' }
                                ]}
                                onPress={() => { selectionChanged(); setOpenNowFilter(!openNowFilter); }}
                            >
                                <Ionicons 
                                    name={openNowFilter ? "checkmark-circle" : "time-outline"} 
                                    size={20} 
                                    color={openNowFilter ? '#fff' : '#22c55e'} 
                                />
                                <Text style={[
                                    styles.openNowText,
                                    { color: openNowFilter ? '#fff' : colors.text }
                                ]}>
                                    Otwarte teraz
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Rating Filter */}
                        <View style={styles.filterSection}>
                            <Text style={[styles.filterSectionTitle, { color: colors.text }]}>
                                <Ionicons name="star" size={14} color={colors.rating} /> Minimalna ocena
                            </Text>
                            <View style={styles.ratingButtons}>
                                {[0, 3, 3.5, 4, 4.5].map((rating) => (
                                    <TouchableOpacity
                                        key={rating}
                                        style={[
                                            styles.ratingButton,
                                            { backgroundColor: colors.card, borderColor: colors.border },
                                            minRating === rating && { backgroundColor: colors.primary, borderColor: colors.primary }
                                        ]}
                                        onPress={() => { selectionChanged(); setMinRating(rating); }}
                                    >
                                        <Text style={[
                                            styles.ratingButtonText,
                                            { color: minRating === rating ? '#fff' : colors.text }
                                        ]}>
                                            {rating === 0 ? 'Wszystkie' : `${rating}+`}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Tags Filter */}
                        {availableTags.length > 0 && (
                            <View style={styles.filterSection}>
                                <Text style={[styles.filterSectionTitle, { color: colors.text }]}>
                                    🏷️ Tagi ({selectedTags.length} wybrano)
                                </Text>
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
                                            <Text style={[styles.tagLabel, { color: selectedTags.includes(tag.id) ? '#fff' : colors.text }]}>
                                                {tag.emoji} {tag.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* Sort Options */}
                        <View style={styles.filterSection}>
                            <Text style={[styles.filterSectionTitle, { color: colors.text }]}>📊 Sortowanie</Text>
                            <View style={styles.sortOptions}>
                                {[
                                    { id: 'rating-desc', label: 'Ocena ↓', icon: 'star' },
                                    { id: 'rating-asc', label: 'Ocena ↑', icon: 'star-outline' },
                                    { id: 'name-asc', label: 'Nazwa A-Z', icon: 'text' },
                                    { id: 'name-desc', label: 'Nazwa Z-A', icon: 'text' },
                                    { id: 'reviews-desc', label: 'Opinie', icon: 'chatbubbles' },
                                ].map((option) => (
                                    <TouchableOpacity
                                        key={option.id}
                                        style={[
                                            styles.sortOptionButton,
                                            { backgroundColor: colors.card, borderColor: colors.border },
                                            sortOption === option.id && { backgroundColor: colors.primary, borderColor: colors.primary }
                                        ]}
                                        onPress={() => { selectionChanged(); setSortOption(option.id); }}
                                    >
                                        <Ionicons 
                                            name={option.icon} 
                                            size={14} 
                                            color={sortOption === option.id ? '#fff' : colors.text} 
                                        />
                                        <Text style={[
                                            styles.sortOptionText,
                                            { color: sortOption === option.id ? '#fff' : colors.text }
                                        ]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Clear Filters Button */}
                        {activeFilterCount > 0 && (
                            <TouchableOpacity 
                                style={[styles.clearFiltersButton, { borderColor: colors.primary }]}
                                onPress={clearFilters}
                            >
                                <Ionicons name="trash-outline" size={16} color={colors.primary} />
                                <Text style={[styles.clearFiltersText, { color: colors.primary }]}>Wyczyść filtry</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {!loading && data && data.length > 0 && (
                    <TouchableOpacity style={[styles.diceButton, { backgroundColor: colors.primary }]} onPress={rollTheDice}>
                        <Text style={styles.diceText}>🎲 Losuj kebab!</Text>
                    </TouchableOpacity>
                )}
            </View>
            <View style={{ paddingHorizontal: 24, marginTop: 20 }}>
                <Text style={[styles.allRestaurantsTitle, { color: colors.text }]}>Wszystkie lokale ({filteredData.length})</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            {loading && !refreshing ? (
                <View style={styles.listContent}>
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                    <RestaurantCardSkeleton />
                </View>
            ) : (
                <FlatList
                    data={filteredData}
                    ListHeaderComponent={header}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item, index }) => (
                        <RestaurantCard 
                            item={item} 
                            index={index} 
                            onFavoriteToggle={showToast} 
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
                    ListEmptyComponent={<EmptyState icon="search-outline" title="Nie znaleziono lokali" />}
                    removeClippedSubviews={true}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                />
            )}
            <Toast {...toast} onDismiss={hideToast} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerContainer: { paddingHorizontal: 24, paddingVertical: 20 },
    headerTitle: { fontSize: 28, fontWeight: '700' },
    heroCard: { marginTop: 16, borderRadius: 20, overflow: 'hidden' },
    heroImage: { width: '100%', height: 180, justifyContent: 'flex-end' },
    heroImageStyle: { borderRadius: 20 },
    heroOverlay: { backgroundColor: 'rgba(0, 0, 0, 0.4)', padding: 12 },
    heroBadge: { alignSelf: 'flex-start', backgroundColor: '#FFD700', paddingHorizontal: 8, borderRadius: 10, marginBottom: 4 },
    heroBadgeText: { fontSize: 10, fontWeight: '700' },
    heroTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
    heroSubtitle: { fontSize: 12, color: '#fff' },
    carouselSection: { marginTop: 16 },
    carouselTitle: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
    carouselCard: { width: 140, height: 100, borderRadius: 12, marginRight: 12, overflow: 'hidden' },
    carouselImage: { width: '100%', height: '100%', justifyContent: 'flex-end' },
    carouselImageStyle: { borderRadius: 12 },
    carouselOverlay: { backgroundColor: 'rgba(0, 0, 0, 0.5)', padding: 8 },
    carouselCardTitle: { fontSize: 12, fontWeight: '700', color: '#fff' },
    
    // Search & Filter Bar
    searchRow: { marginTop: 16, flexDirection: 'row', gap: 10 },
    searchInputContainer: { 
        flex: 1, 
        flexDirection: 'row', 
        alignItems: 'center', 
        borderRadius: 12, 
        height: 45, 
        paddingHorizontal: 12, 
        borderWidth: 1 
    },
    searchInputText: { flex: 1, fontSize: 14, height: '100%' },
    filterButton: { 
        width: 45, 
        height: 45, 
        borderRadius: 12, 
        justifyContent: 'center', 
        alignItems: 'center',
        borderWidth: 1,
    },
    filterBadge: {
        position: 'absolute',
        top: -4,
        right: -4,
        backgroundColor: '#e63946',
        width: 18,
        height: 18,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
    },
    filterBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    
    // Filters Container
    filtersContainer: {
        marginTop: 12,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    filterSection: { marginBottom: 16 },
    filterSectionTitle: { fontSize: 14, fontWeight: '600', marginBottom: 10 },
    
    // Open Now Button
    openNowButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1.5,
    },
    openNowText: { fontSize: 15, fontWeight: '600' },
    
    // Rating Buttons
    ratingButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    ratingButton: { 
        paddingHorizontal: 14, 
        paddingVertical: 8, 
        borderRadius: 10, 
        borderWidth: 1,
    },
    ratingButtonText: { fontSize: 13, fontWeight: '600' },
    
    // Tags
    tagChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tagChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, borderWidth: 1 },
    tagLabel: { fontSize: 12, fontWeight: '600' },
    
    // Sort Options
    sortOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sortOptionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
    },
    sortOptionText: { fontSize: 12, fontWeight: '600' },
    
    // Clear Filters
    clearFiltersButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        marginTop: 4,
    },
    clearFiltersText: { fontSize: 14, fontWeight: '600' },
    
    diceButton: { marginTop: 16, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
    diceText: { fontSize: 16, fontWeight: '700', color: '#fff' },
    allRestaurantsTitle: { fontSize: 20, fontWeight: '700' },
    listContent: { paddingBottom: 20 },
});

export default MainScreen;