import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const UserProfileScreen = () => {
    return (
        <ScrollView style={styles.container}>
            {/* Header Section */}
            <View style={styles.header}>
                <Image 
                    source={{ uri: 'https://ui-avatars.com/api/?name=Jan+Kowalski&background=random&size=200' }} 
                    style={styles.avatar} 
                />
                <Text style={styles.name}>Jan Kowalski</Text>
                <Text style={styles.location}>Kraków, Polska</Text>
            </View>

            {/* Stats Row */}
            <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                    <Text style={styles.statNumber}>12</Text>
                    <Text style={styles.statLabel}>Opinii</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={styles.statNumber}>5</Text>
                    <Text style={styles.statLabel}>Ulubione</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={styles.statNumber}>Lv. 3</Text>
                    <Text style={styles.statLabel}>Kebab Master</Text>
                </View>
            </View>

            {/* Menu Options */}
            <View style={styles.menuWrapper}>
                <MenuItem icon="heart-outline" text="Ulubione Kebaby" />
                <MenuItem icon="settings-outline" text="Ustawienia" />
                <MenuItem icon="notifications-outline" text="Powiadomienia" />
                <MenuItem icon="log-out-outline" text="Wyloguj się" isLast />
            </View>
        </ScrollView>
    );
};

// A helper component for the menu list items to keep code clean
const MenuItem = ({ icon, text, isLast }) => (
    <TouchableOpacity style={[styles.menuItem, isLast && styles.lastMenuItem]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={icon} size={24} color="#333" />
            <Text style={styles.menuText}>{text}</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#ccc" />
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f8f8',
    },
    header: {
        backgroundColor: '#fff',
        alignItems: 'center',
        padding: 30,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        marginBottom: 15,
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    location: {
        fontSize: 16,
        color: '#666',
        marginTop: 5,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: '#fff',
        padding: 20,
        marginTop: 20,
        marginHorizontal: 20,
        borderRadius: 15,
        elevation: 2, // Shadow
    },
    statBox: {
        alignItems: 'center',
    },
    statNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#d32f2f',
    },
    statLabel: {
        fontSize: 12,
        color: '#666',
    },
    divider: {
        width: 1,
        backgroundColor: '#eee',
    },
    menuWrapper: {
        marginTop: 20,
        paddingHorizontal: 20,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    lastMenuItem: {
        borderBottomWidth: 0,
    },
    menuText: {
        fontSize: 16,
        marginLeft: 15,
        color: '#333',
    },
});

export default UserProfileScreen;