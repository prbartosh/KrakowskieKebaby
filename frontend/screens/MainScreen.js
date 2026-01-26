import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useApi } from '../hooks/useApi';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI } from '../services/api';
import { selectionChanged, mediumImpact } from '../utils/haptics';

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

    const { data, loading, error, refetch } = useApi(
      () => restaurantAPI.getAll(state?.userToken),
      [state?.userToken]
    );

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

    const getRestaurantTags = (restaurant) => {
        const tags = [];
        const name = (restaurant.name || '').toLowerCase();
        const desc = (restaurant.description || '').toLowerCase();
        const combined = name + ' ' + desc;
        if (combined.includes('halal')) tags.push('halal');
        if (combined.includes('vege') || combined.includes('vegan')) tags.push('vegan');
        if (combined.includes('ostre') || combined.includes('spicy')) tags.push('spicy');
        if (combined.includes('xxl') || combined.includes('duży')) tags.push('xxl');
        if (combined.includes('nocne') || combined.includes('late')) tags.push('late');
        if ((restaurant.rating ?? 0) >= 4.5) tags.push('premium');
        return tags;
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
        let items = [...(data || [])].map(item => ({ ...item, tags: getRestaurantTags(item) }));
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            items = items.filter(d => (d.name || '').toLowerCase().includes(q));
        }
        if (minRating > 0) items = items.filter(d => (d.rating ?? 0) >= minRating);
        if (selectedTags.length > 0) {
            items = items.filter(item => selectedTags.every(tag => item.tags.includes(tag)));
        }
        // SORT BY ID ASCENDING
        items.sort((a, b) => a.id - b.id);
        return items;
    }, [data, query, minRating, selectedTags]);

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
                
                {!loading && (
                    <View style={styles.tagSection}>
                        <Text style={[styles.tagTitle, { color: colors.text }]}>Filtruj po tagach</Text>
                        <View style={styles.tagChips}>
                            {availableTags.map(tag => (
                                <TouchableOpacity key={tag.id} style={[styles.tagChip, { backgroundColor: colors.card, borderColor: colors.border }, selectedTags.includes(tag.id) && { backgroundColor: colors.primary }]} onPress={() => toggleTag(tag.id)}>
                                    <Text style={[styles.tagLabel, { color: selectedTags.includes(tag.id) ? '#fff' : colors.text }]}>{tag.emoji} {tag.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {!loading && data && data.length > 0 && (
                    <TouchableOpacity style={[styles.diceButton, { backgroundColor: colors.primary }]} onPress={rollTheDice}>
                        <Text style={styles.diceText}>🎲 Losuj kebab!</Text>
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
            </View>
            <View style={{ paddingHorizontal: 24, marginTop: 20 }}>
                <Text style={[styles.allRestaurantsTitle, { color: colors.text }]}>Wszystkie lokale ({filteredData.length})</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            {loading && !refreshing ? (
                <View style={styles.listContent}><RestaurantCardSkeleton /><RestaurantCardSkeleton /></View>
            ) : (
                <FlatList
                    data={filteredData}
                    ListHeaderComponent={header}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => <RestaurantCard item={item} onFavoriteToggle={showToast} />}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
                    ListEmptyComponent={<EmptyState icon="search-outline" title="Nie znaleziono lokali" />}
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
    tagSection: { marginTop: 16 },
    tagTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
    tagChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tagChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, borderWidth: 1 },
    tagLabel: { fontSize: 12, fontWeight: '600' },
    diceButton: { marginTop: 16, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
    diceText: { fontSize: 16, fontWeight: '700', color: '#fff' },
    allRestaurantsTitle: { fontSize: 20, fontWeight: '700' },
    listContent: { paddingBottom: 20 },
    searchRow: { marginTop: 16 },
    searchInput: { borderRadius: 10, height: 45, paddingHorizontal: 12, borderWidth: 1, fontSize: 14 },
});

export default MainScreen;