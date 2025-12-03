import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KEBAB_SHOPS } from '../data/dummyData';
import RestaurantCard from '../components/RestaurantCard';
import { useTheme } from '../context/ThemeContext';

const LeaderboardScreen = () => {
    // Local UI state for filters
    const [minRating, setMinRating] = useState(0); // 0 = all, else 3,4 etc.
    const [menuQuery, setMenuQuery] = useState('');
    const [sortDescending, setSortDescending] = useState(true);
    const { colors } = useTheme();

    // Derived data: apply filter by rating and by menu item name, then sort
    const filteredData = useMemo(() => {
        let data = [...KEBAB_SHOPS];
        if (minRating > 0) {
            data = data.filter(d => Number(d.rating) >= minRating);
        }
        if (menuQuery && menuQuery.trim().length > 0) {
            const q = menuQuery.trim().toLowerCase();
            data = data.filter(d => (
                d.menu && d.menu.some(mi => mi.name.toLowerCase().includes(q))
            ));
        }
        data.sort((a, b) => sortDescending ? (b.rating - a.rating) : (a.rating - b.rating));
        return data;
    }, [minRating, menuQuery, sortDescending]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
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
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f8f8',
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