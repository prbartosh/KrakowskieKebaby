import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { restaurantAPI } from '../services/api';

const MainScreen = () => {
    const { colors } = useTheme();
    const { state } = useAuth();
    const { toast, showToast, hideToast } = useToast();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [query, setQuery] = useState('');
    const [minRating, setMinRating] = useState(0);
    const [sortDescending, setSortDescending] = useState(true);

    const loadData = async () => {
        setError('');
        try {
            const points = await restaurantAPI.getAll(state?.userToken);
            setData(points || []);
        } catch (err) {
            setError(err?.message || 'Nie udało się pobrać lokali');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    // Derived filtered data
    const filteredData = useMemo(() => {
        let items = [...data];
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            items = items.filter(d => (d.name || '').toLowerCase().includes(q));
        }
        if (minRating > 0) {
            items = items.filter(d => (d.rating ?? 0) >= minRating);
        }
        items.sort((a, b) => {
            const ra = a.rating ?? 0;
            const rb = b.rating ?? 0;
            return sortDescending ? (rb - ra) : (ra - rb);
        });
        return items;
    }, [data, query, minRating, sortDescending]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }] }>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Polecane w Krakowie 🥙</Text>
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
                        onAction={loadData}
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