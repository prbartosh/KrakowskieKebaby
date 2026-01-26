import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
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
    const [uploadingAvatar, setUploadingAvatar] = React.useState(false);

    const { sign_out, state, refreshUser } = useAuth();
    const user = state?.user;
    
    // Check if user has OWNER role based on data from AuthContext
    // user.roleDetails comes from fetchUserAndRole in AuthContext
    const isOwner = user?.roleDetails?.OWNER === 3 || user?.role === 3;
    const isAdmin = user?.roleDetails?.ADMIN === 2 || user?.role === 2;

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

    const handleAvatarPress = () => {
        Alert.alert(
            "Zdjęcie profilowe",
            "Co chcesz zrobić?",
            [
                { text: "Anuluj", style: "cancel" },
                { text: "Wybierz z galerii", onPress: pickImage },
                ...(user?.avatar_URL ? [{ text: "Usuń zdjęcie", style: "destructive", onPress: deleteAvatar }] : []),
            ]
        );
    };

    const pickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Brak uprawnień", "Potrzebujemy dostępu do galerii, aby zmienić zdjęcie.");
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]) {
                await uploadAvatar(result.assets[0]);
            }
        } catch (error) {
            Alert.alert("Błąd", "Nie udało się wybrać zdjęcia");
        }
    };

    const uploadAvatar = async (imageAsset) => {
        if (!state?.userToken) return;
        
        setUploadingAvatar(true);
        try {
            const file = {
                uri: imageAsset.uri,
                fileName: imageAsset.fileName || 'avatar.jpg',
                mimeType: imageAsset.mimeType || 'image/jpeg',
            };
            
            await authAPI.uploadAvatar(file, state.userToken);
            await refreshUser();
            Alert.alert("Sukces", "Zdjęcie profilowe zostało zaktualizowane");
        } catch (error) {
            Alert.alert("Błąd", error?.message || "Nie udało się przesłać zdjęcia");
        } finally {
            setUploadingAvatar(false);
        }
    };

    const deleteAvatar = async () => {
        if (!state?.userToken) return;
        
        setUploadingAvatar(true);
        try {
            await authAPI.deleteAvatar(state.userToken);
            await refreshUser();
            Alert.alert("Sukces", "Zdjęcie profilowe zostało usunięte");
        } catch (error) {
            Alert.alert("Błąd", error?.message || "Nie udało się usunąć zdjęcia");
        } finally {
            setUploadingAvatar(false);
        }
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
                <TouchableOpacity onPress={handleAvatarPress} disabled={uploadingAvatar}>
                    <View style={styles.avatarContainer}>
                        <Image 
                            source={{ uri: user?.avatar_URL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.username || 'Użytkownik')}&background=random&size=200` }} 
                            style={styles.avatar} 
                        />
                        {uploadingAvatar ? (
                            <View style={styles.avatarOverlay}>
                                <ActivityIndicator color="#fff" size="large" />
                            </View>
                        ) : (
                            <View style={styles.editBadge}>
                                <Ionicons name="camera" size={14} color="#fff" />
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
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
                    
                    {isAdmin && (
                        <MenuItem 
                            icon="shield-checkmark-outline" 
                            text="Panel Admina" 
                            onPress={() => navigation.navigate('AdminPanel')} 
                        />
                    )}
                    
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 16,
    },
    avatarOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 55,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#e63946',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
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