import React from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView } from 'react-native';
import { KEBAB_SHOPS } from '../data/dummyData';
import RestaurantCard from '../components/RestaurantCard';

const LeaderboardScreen = () => {
    // 1. Create a copy of data and sort it by rating (Highest to Lowest)
    const sortedData = [...KEBAB_SHOPS].sort((a, b) => b.rating - a.rating);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.headerContainer}>
                <Text style={styles.headerTitle}>🏆 Top Kebabów w Krakowie</Text>
                <Text style={styles.subTitle}>Według opinii użytkowników</Text>
            </View>

            <FlatList
                data={sortedData}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => (
                    <View>
                        {/* Add a little ranking number above the card */}
                        <Text style={styles.rankNumber}>#{index + 1}</Text>
                        <RestaurantCard item={item} />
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
});

export default LeaderboardScreen;