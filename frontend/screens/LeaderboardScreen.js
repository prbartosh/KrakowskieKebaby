import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, RefreshControl, Image, Animated, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton, LeaderboardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { useApi } from '../hooks/useApi';
import { useTheme } from '../context/ThemeContext';
import { restaurantAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { lightImpact } from '../utils/haptics';

// Animated leaderboard row
const AnimatedLeaderboardRow = ({ item, index, navigation, colors, getMedalEmoji }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 80,
        useNativeDriver: true,
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        delay: index * 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    lightImpact();
    navigation.navigate('Details', { item });
  };

  return (
    <Animated.View style={{
      opacity: opacityAnim,
      transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
    }}>
      <Pressable
        style={[styles.leaderboardRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>{getMedalEmoji(index + 1)}</Text>
        </View>
        <Image
          source={{ uri: item.photos?.[0]?.url || 'https://via.placeholder.com/60' }}
          style={styles.rowImage}
        />
        <View style={styles.rowContent}>
          <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.rowAddress, { color: colors.muted }]} numberOfLines={1}>
            {item.address?.street || 'Kraków'}
          </Text>
        </View>
        <View style={styles.rowRating}>
          <Text style={styles.ratingValue}>⭐ {item.average_rating?.toFixed(1) || 'N/A'}</Text>
          {(item.review_count || 0) > 0 && (
            <Text style={[styles.reviewCount, { color: colors.muted }]}>
              {item.review_count} opinii
            </Text>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const LeaderboardScreen = () => {
    const [category, setCategory] = useState('overall');
    const [minReviews, setMinReviews] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const { colors } = useTheme();
    const { state } = useAuth();
    const navigation = useNavigation();
    const { toast, showToast, hideToast } = useToast();

    const categories = [
        { id: 'overall', label: 'Ogólnie', emoji: '🏆' },
        { id: 'popular', label: 'Popularne', emoji: '🔥' },
        { id: 'top-rated', label: 'Najlepsze', emoji: '⭐' },
    ];

    const reviewFilters = [
        { id: 0, label: 'Wszystkie' },
        { id: 3, label: '3+ opinii' },
        { id: 5, label: '5+ opinii' },
        { id: 10, label: '10+ opinii' },
    ];

    // Use the custom hook for API calls
    const { data, loading, error, refetch } = useApi(
      () => restaurantAPI.getAll(state?.userToken),
      [state?.userToken]
    );

    useFocusEffect(
        useCallback(() => {
            refetch();
        }, [])
    );

    useEffect(() => {
        if (data) {
            // Debug log removed for production
        }
    }, [data]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const getMedalEmoji = (rank) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return `#${rank}`;
    };

    // Top 10 ranked by category with review filtering
    const topTen = useMemo(() => {
        let items = [...(data || [])];
        
        // Filter by minimum reviews first
        if (minReviews > 0) {
            items = items.filter(item => (item.review_count || 0) >= minReviews);
        }
        
        // Sort by category logic
        if (category === 'overall') {
            // Weighted score: rating * log(review_count + 1) for balanced ranking
            items.sort((a, b) => {
                const scoreA = (a.average_rating ?? 0) * Math.log10((a.review_count || 0) + 2);
                const scoreB = (b.average_rating ?? 0) * Math.log10((b.review_count || 0) + 2);
                return scoreB - scoreA;
            });
        } else if (category === 'popular') {
            // Sort by review count (most reviewed)
            items.sort((a, b) => (b.review_count || 0) - (a.review_count || 0));
        } else if (category === 'top-rated') {
            // Sort strictly by rating (require min 3 reviews for fairness)
            items = items.filter(item => (item.review_count || 0) >= 3);
            items.sort((a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0));
        }
        
        return items.slice(0, 10);
    }, [data, category, minReviews]);

    // Remove old filteredData - no longer needed

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
            {loading ? (
                <View style={styles.listContent}>
                    <LeaderboardSkeleton />
                    <LeaderboardSkeleton />
                    <LeaderboardSkeleton />
                    <LeaderboardSkeleton />
                    <LeaderboardSkeleton />
                    <LeaderboardSkeleton />
                </View>
            ) : error ? (
                <EmptyState
                    icon="alert-circle-outline"
                    title="Wystąpił błąd"
                    message={error}
                    actionLabel="Spróbuj ponownie"
                    onAction={handleRefresh}
                />
            ) : (
                <>
                    <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
                        <Text style={[styles.headerTitle, { color: colors.text }]}>🏆 Top 10 Kebabów</Text>
                        <Text style={[styles.subTitle, { color: colors.muted }]}>Najlepsze lokale w Krakowie</Text>
                        
                        {/* Category Tabs */}
                        <View style={styles.categoryTabs}>
                            {categories.map(cat => (
                                <TouchableOpacity
                                    key={cat.id}
                                    style={[
                                        styles.categoryTab,
                                        { backgroundColor: colors.card, borderColor: colors.border },
                                        category === cat.id && { backgroundColor: colors.primary, borderColor: colors.primary }
                                    ]}
                                    onPress={() => setCategory(cat.id)}
                                >
                                    <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                                    <Text style={[
                                        styles.categoryLabel,
                                        { color: colors.text },
                                        category === cat.id && { color: '#fff' }
                                    ]}>{cat.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Minimum Reviews Filter */}
                        <View style={styles.reviewFilterContainer}>
                            <Ionicons name="chatbubbles-outline" size={16} color={colors.muted} />
                            <Text style={[styles.reviewFilterLabel, { color: colors.muted }]}>Min. opinii:</Text>
                            <View style={styles.reviewFilterTabs}>
                                {reviewFilters.map(filter => (
                                    <TouchableOpacity
                                        key={filter.id}
                                        style={[
                                            styles.reviewFilterTab,
                                            { backgroundColor: colors.background },
                                            minReviews === filter.id && { backgroundColor: colors.primary }
                                        ]}
                                        onPress={() => setMinReviews(filter.id)}
                                    >
                                        <Text style={[
                                            styles.reviewFilterText,
                                            { color: colors.text },
                                            minReviews === filter.id && { color: '#fff' }
                                        ]}>{filter.label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>

                    <FlatList
                        data={topTen}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={({ item, index }) => (
                            <AnimatedLeaderboardRow 
                              item={item} 
                              index={index} 
                              navigation={navigation} 
                              colors={colors} 
                              getMedalEmoji={getMedalEmoji} 
                            />
                        )}
                        ListEmptyComponent={() => (
                            <EmptyState
                                icon="trophy-outline"
                                title="Brak wyników"
                                message="Nie znaleziono kebabów dla tej kategorii"
                            />
                        )}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                                colors={[colors.primary]}
                                tintColor={colors.text}
                            />
                        }
                    />
                </>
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
        fontWeight: '800',
        letterSpacing: -0.5,
        textAlign: 'center',
    },
    subTitle: {
        fontSize: 14,
        fontWeight: '500',
        marginTop: 4,
        marginBottom: 16,
        textAlign: 'center',
    },
    categoryTabs: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 8,
    },
    categoryTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        gap: 6,
    },
    categoryEmoji: {
        fontSize: 16,
    },
    categoryLabel: {
        fontSize: 13,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    reviewFilterContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        gap: 8,
    },
    reviewFilterLabel: {
        fontSize: 12,
        fontWeight: '500',
    },
    reviewFilterTabs: {
        flexDirection: 'row',
        flex: 1,
        gap: 6,
    },
    reviewFilterTab: {
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
    },
    reviewFilterText: {
        fontSize: 11,
        fontWeight: '600',
    },
    listContent: {
        padding: 0,
    },
    leaderboardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        gap: 12,
    },
    rankBadge: {
        width: 40,
        alignItems: 'center',
    },
    rankText: {
        fontSize: 22,
        fontWeight: '800',
    },
    rowImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
        backgroundColor: '#f0f0f0',
    },
    rowContent: {
        flex: 1,
        gap: 4,
    },
    rowName: {
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    rowAddress: {
        fontSize: 13,
        fontWeight: '500',
    },
    rowRating: {
        alignItems: 'flex-end',
        gap: 2,
    },
    ratingValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#FFD700',
    },
    reviewCount: {
        fontSize: 11,
        fontWeight: '500',
    },
});

export default LeaderboardScreen;