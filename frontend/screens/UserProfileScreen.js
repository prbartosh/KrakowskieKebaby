import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { useFocusEffect } from '@react-navigation/native';

const UserProfileScreen = ({ navigation }) => {
    const { colors } = useTheme();
    const [refreshing, setRefreshing] = React.useState(false);
    const [userRole, setUserRole] = useState(null);

    const { sign_out, state, refreshUser } = useAuth();
    const user = state?.user;
    
    // Check if user has OWNER role based on the fetched format {"OWNER": 3}
    const isOwner = userRole?.OWNER === 3;

    const fetchRole = async () => {
        if (state.userToken) {
            try {
                const roleData = await authAPI.getRole(state.userToken);
                console.log("Fetched Role Data:", roleData);
                setUserRole(roleData);
            } catch (error) {
                console.error("Failed to fetch role:", error);
            }
        }
    };

    const handleLogout = async () => {
        await sign_out();
    };

    const handleGetOwner = () => {
        Alert.alert("Status zgłoszenia", "Request pending");
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await refreshUser();
        await fetchRole();
        setRefreshing(false);
    };

    // Refresh user data and role when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            refreshUser();
            fetchRole();
        }, [])
    );

    const MenuItem = ({ icon, text, isLast, onPress }) => (
        <TouchableOpacity onPress={onPress} style={[styles.menuItem, { backgroundColor: colors.card, borderBottomColor: '#f0f0f0' }, isLast && styles.lastMenuItem]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={icon} size={24} color={colors.text} />
                <Text style={[styles.menuText, { color: colors.text }]}>{text}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={colors.muted} />
        </TouchableOpacity>
    );

    return (
        <ScrollView 
            style={[styles.container, { backgroundColor: colors.background }]}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
            }
        >
            {/* Header Section */}
            <View style={[styles.header, { backgroundColor: colors.card }] }>
                <Image 
                    source={{ uri: user?.avatar_URL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.username || 'Użytkownik')}&background=random&size=200` }} 
                    style={styles.avatar} 
                />
                <Text style={[styles.name, { color: colors.text }]}>{user?.username || 'Użytkownik'}</Text>
                <Text style={[styles.location, { color: colors.muted }]}>{user?.email || 'Brak email'}</Text>
            </View>

            {/* Stats Row */}
            <View style={[styles.statsContainer, { backgroundColor: colors.card }] }>
                <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>12</Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Opinii</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>5</Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Ulubione</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>Lv. 3</Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Kebab Master</Text>
                </View>
            </View>

            {/* Menu Options */}
            <View style={styles.menuWrapper}>
                    <MenuItem icon="heart-outline" text="Ulubione Kebaby" onPress={() => navigation.navigate('HomeTabs', { screen: 'Profil' })} />
                    <MenuItem icon="settings-outline" text="Ustawienia" onPress={() => navigation.navigate('Settings')} />
                    <MenuItem icon="notifications-outline" text="Powiadomienia" />
                    <MenuItem icon="log-out-outline" text="Wyloguj się" onPress={handleLogout} />
                    
                    {isOwner ? (
                        <MenuItem 
                            icon="business-outline" 
                            text="Panel Właściciela" 
                            isLast 
                            onPress={() => navigation.navigate('OwnerPanel')} 
                        />
                    ) : (
                        <MenuItem 
                            icon="briefcase-outline" 
                            text="Zostań Właścicielem" 
                            isLast 
                            onPress={handleGetOwner} 
                        />
                    )}
            </View>
        </ScrollView>
    );
};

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