import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KEBAB_SHOPS } from '../data/dummyData'; // Import data
import RestaurantCard from '../components/RestaurantCard'; // Import component
import { useTheme } from '../context/ThemeContext';

const MainScreen = () => {
    const { colors } = useTheme();
    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            <View style={[styles.headerContainer, { backgroundColor: colors.card }] }>
                {/* Polish Header */}
                <Text style={[styles.headerTitle, { color: colors.text }]}>Polecane w Krakowie 🥙</Text>
            </View>

            <FlatList
                data={KEBAB_SHOPS}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <RestaurantCard item={item} />}
                contentContainerStyle={styles.listContent}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f8f8', // Light gray background to make white cards pop
    },
    headerContainer: {
        padding: 20,
        backgroundColor: '#fff',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    listContent: {
        padding: 20,
    },
});

export default MainScreen;