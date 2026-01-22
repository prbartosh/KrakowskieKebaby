import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { authAPI, reviewAPI } from '../services/api';
import { useFocusEffect } from '@react-navigation/native';

const UserProfileScreen = ({ navigation }) => {
    const { colors } = useTheme();
    const [refreshing, setRefreshing] = React.useState(false);
    const [favoritesCount, setFavoritesCount] = React.useState(0);
    const [reviewsCount, setReviewsCount] = React.useState(0);
    const [statsLoading, setStatsLoading] = React.useState(true);

    const { sign_out, state, refreshUser } = useAuth();
    const user = state?.user;
    
    // Check if user has OWNER role based on data from AuthContext
    // user.roleDetails comes from fetchUserAndRole in AuthContext
    const isOwner = user?.roleDetails?.OWNER === 3 || user?.role === 3;

    const loadUserStats = async () => {
        if (!state?.userToken) {
            setStatsLoading(false);
            return;
        }
        
        try {
            setStatsLoading(true);
            
            // Fetch favorites
            const favorites = await authAPI.getFavorites(state.userToken);
            setFavoritesCount(favorites?.length || 0);
            
            // Fetch all restaurants and count current user's reviews
            const allRestaurants = await fetch(`${process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000'}/kebab_points`, {
                headers: { Authorization: `Bearer ${state.userToken}` },
            }).then(r => r.json());
            
            let totalReviews = 0;
            if (Array.isArray(allRestaurants)) {
                for (const restaurant of allRestaurants) {
                    if (Array.isArray(restaurant.reviews)) {
                        // Filter reviews by matching author_id with current user id
                        const userReviews = restaurant.reviews.filter(r => {
                            return r.author_id === user?.id;
                        });
                        totalReviews += userReviews.length;
                    }
                }
            }
            
            setReviewsCount(Math.max(0, totalReviews));
        } catch (err) {
            console.error('Failed to load user stats:', err);
            // Set defaults on error
            setFavoritesCount(0);
            setReviewsCount(0);
        } finally {
            setStatsLoading(false);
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
        // refreshUser in AuthContext will re-fetch both user and role
        await refreshUser();
        await loadUserStats();
        setRefreshing(false);
    };

    // Load user stats on screen focus
    useFocusEffect(
        React.useCallback(() => {
            loadUserStats();
        }, [state?.userToken, user?.id])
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
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                        {statsLoading ? '...' : String(reviewsCount)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Opinii</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                        {statsLoading ? '...' : String(favoritesCount)}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Ulubione</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statBox}>
                    <Text style={[styles.statNumber, { color: colors.text }]}>
                        {`Lv. ${Math.max(1, Math.floor(reviewsCount / 5) + 1)}`}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.text }]}>Kebab Master</Text>
                </View>
            </View>

            {/* Menu Options */}
            <View style={styles.menuWrapper}>
                    <MenuItem icon="heart-outline" text="Ulubione Kebaby" onPress={() => navigation.navigate('Favorites')} />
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
    },
    header: {
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 32,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 3,
    },
    avatar: {
        width: 110,
        height: 110,
        borderRadius: 55,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    name: {
        fontSize: 26,
        fontWeight: '700',
        letterSpacing: -0.5,
        marginBottom: 4,
    },
    location: {
        fontSize: 14,
        fontWeight: '500',
        marginTop: 2,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 20,
        paddingVertical: 20,
        marginTop: 24,
        marginHorizontal: 20,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
    },
    statBox: {
        alignItems: 'center',
        flex: 1,
    },
    statNumber: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    divider: {
        width: 1,
        height: 40,
    },
    menuWrapper: {
        marginTop: 24,
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 12,
        marginBottom: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
    },
    lastMenuItem: {
        marginBottom: 0,
    },
    menuText: {
        fontSize: 16,
        marginLeft: 14,
        fontWeight: '500',
    },
});

export default UserProfileScreen;