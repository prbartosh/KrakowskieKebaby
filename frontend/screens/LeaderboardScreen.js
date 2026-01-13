import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RestaurantCard from '../components/RestaurantCard';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI } from '../services/api';

const LeaderboardScreen = () => {
    // Backend data state
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    // Local UI state for filters
    const [minRating, setMinRating] = useState(0); // 0 = all, else 3,4 etc.
    const [menuQuery, setMenuQuery] = useState('');
    const [sortDescending, setSortDescending] = useState(true);
    const { colors } = useTheme();

    const fetchData = async () => {
        try {
            const points = await restaurantAPI.getAll();
            setData(points || []);
            setError('');
        } catch (err) {
            setError(err?.message || 'Nie udało się pobrać danych');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchData();
    };

    // Derived data: apply filter by rating and by menu item name, then sort
    const filteredData = useMemo(() => {
        let filtered = [...data];
        if (minRating > 0) {
            filtered = filtered.filter(d => (d.rating ?? 0) >= minRating);
        }
        if (menuQuery && menuQuery.trim().length > 0) {
            const q = menuQuery.trim().toLowerCase();
            filtered = filtered.filter(d => (
                d.menu && d.menu.some(mi => mi.name.toLowerCase().includes(q))
            ));
        }
        filtered.sort((a, b) => {
            const ratingA = a.rating ?? 0;
            const ratingB = b.rating ?? 0;
            return sortDescending ? (ratingB - ratingA) : (ratingA - ratingB);
        });
        return filtered;
    }, [data, minRating, menuQuery, sortDescending]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={colors.text} />
                    <Text style={[styles.loadingText, { color: colors.muted }]}>Ładowanie kebabów...</Text>
                </View>
            ) : error ? (
                <View style={styles.centerContainer}>
                    <Text style={[styles.errorText, { color: colors.text }]}>❌ {error}</Text>
                    <TouchableOpacity style={[styles.retryButton, { backgroundColor: colors.selected }]} onPress={handleRefresh}>
                        <Text style={{ color: colors.cardText }}>Spróbuj ponownie</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <>
                    <View style={[styles.headerContainer, { backgroundColor: colors.card }] }>
                        <Text style={[styles.headerTitle, { color: colors.text }]}>🏆 Top Kebabów w Krakowie</Text>
                        <Text style={[styles.subTitle, { color: colors.muted }]}>Według opinii użytkowników</Text>
                        <View style={styles.filtersRow}>
                            <View style={styles.ratingFilters}>
                                <TouchableOpacity
                                    style={[styles.filterButton, { backgroundColor: colors.card, borderColor: '#eee' }, minRating === 0 && { backgroundColor: colors.selected, borderColor: colors.cardText, borderWidth: 1 }]}
                                    onPress={() => setMinRating(0)}
                                >
                                    <Text style={[styles.filterText, minRating === 0 ? { color: colors.cardText } : { color: colors.text }]}>Wszystkie</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterButton, { backgroundColor: colors.card, borderColor: '#eee' }, minRating === 4 && { backgroundColor: colors.selected, borderColor: colors.cardText, borderWidth: 1 }]}
                                    onPress={() => setMinRating(4)}
                                >
                                    <Text style={[styles.filterText, minRating === 4 ? { color: colors.cardText } : { color: colors.text }]}>Ocena ≥ 4</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.filterButton, { backgroundColor: colors.card, borderColor: '#eee' }, minRating === 3 && { backgroundColor: colors.selected, borderColor: colors.cardText, borderWidth: 1 }]}
                                    onPress={() => setMinRating(3)}
                                >
                                    <Text style={[styles.filterText, minRating === 3 ? { color: colors.cardText } : { color: colors.text }]}>Ocena ≥ 3</Text>
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                style={[
                                    styles.sortButton,
                                    sortDescending
                                        ? { backgroundColor: colors.selected, borderColor: colors.cardText, borderWidth: 1 }
                                        : { backgroundColor: colors.card, borderColor: '#eee' }
                                ]}
                                onPress={() => setSortDescending(sd => !sd)}
                            >
                                <Text style={[styles.sortText, sortDescending ? { color: colors.cardText } : { color: colors.text }]}>{sortDescending ? 'Sort: ↓' : 'Sort: ↑'}</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.searchRow}>
                            <TextInput
                                placeholder="Szukaj po pozycji w menu (np. kebab, frytki)"
                                placeholderTextColor={colors.muted}
                                value={menuQuery}
                                onChangeText={setMenuQuery}
                                style={[styles.searchInput, { backgroundColor: colors.card, color: colors.text, borderColor: '#333' }]} 
                            />
                        </View>
                    </View>

                    <FlatList
                        data={filteredData}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item, index }) => (
                            <View>
                                <Text style={[styles.rankNumber, { color: colors.text }]}>#{index + 1}</Text>
                                <RestaurantCard item={item} />
                            </View>
                        )}
                        ListEmptyComponent={() => (
                            <View style={{ padding: 20 }}>
                                <Text style={{ color: colors.muted }}>Brak wyników dla wybranych filtrów.</Text>
                            </View>
                        )}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                                colors={[colors.selected]}
                                tintColor={colors.text}
                            />
                        }
                    />
                </>
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f8f8',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#666',
    },
    errorText: {
        marginBottom: 20,
        fontSize: 16,
        color: '#d32f2f',
        textAlign: 'center',
    },
    retryButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        backgroundColor: '#d32f2f',
    },
    headerContainer: {
        padding: 20,
        backgroundColor: '#fff',
        alignItems: 'center',
        marginBottom: 10,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
    },
    subTitle: {
        color: '#666',
        marginTop: 5,
    },
    listContent: {
        padding: 20,
    },
    rankNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#d32f2f', // Match theme color
        marginBottom: 5,
        marginLeft: 10,
    }
    ,
    filtersRow: {
        width: '100%',
        marginTop: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    ratingFilters: {
        flexDirection: 'row',
        gap: 8,
    },
    filterButton: {
        paddingVertical: 6,
        paddingHorizontal: 10,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#eee',
    },
    filterButtonActive: {
        backgroundColor: '#d32f2f',
        borderColor: '#d32f2f',
    },
    filterText: {
        color: '#333',
    },
    sortButton: {
        paddingVertical: 6,
        paddingHorizontal: 10,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#eee',
    },
    sortText: {
        color: '#333',
        fontWeight: '600',
    },
    searchRow: {
        width: '100%',
        marginTop: 10,
    },
    searchInput: {
        backgroundColor: '#fff',
        borderRadius: 10,
        height: 44,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#eee',
        color: '#333',
    }
});

export default LeaderboardScreen;