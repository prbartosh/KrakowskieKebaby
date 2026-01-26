import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import RestaurantCard from '../components/RestaurantCard';
import { RestaurantCardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';
import { localFavorites } from '../services/localFavorites';

const FavoritesScreen = () => {
  const { colors } = useTheme();
  const { state } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFavorites = async () => {
    if (!state?.userToken) {
      setError('Zaloguj się, aby zobaczyć ulubione');
      setData([]);
      setLoading(false);
      return;
    }
    setError('');
    try {
      const list = await localFavorites.getAll(state.userToken);
      setData(list || []);
    } catch (e) {
      setError(e?.message || 'Nie udało się pobrać ulubionych');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadFavorites();
  }, [state?.userToken]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }] }>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Ulubione</Text>
      </View>

      {loading ? (
        <View style={styles.listContent}>
          <RestaurantCardSkeleton />
          <RestaurantCardSkeleton />
          <RestaurantCardSkeleton />
        </View>
      ) : error ? (
        <EmptyState
          icon={!state?.userToken ? "log-in-outline" : "alert-circle-outline"}
          title={!state?.userToken ? "Wymagane logowanie" : "Wystąpił błąd"}
          message={error}
          actionLabel={!state?.userToken ? null : "Spróbuj ponownie"}
          onAction={!state?.userToken ? null : loadFavorites}
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <RestaurantCard 
              item={{...item, is_favorite: true}} 
              index={index}
              onFavoriteToggle={(msg, type) => {
                showToast(msg, type);
                loadFavorites();
              }} 
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="heart-outline"
              title="Brak ulubionych"
              message="Dodaj lokale do ulubionych klikając ikonę serca"
            />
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
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  listContainer: {
    minHeight: 300,
    justifyContent: 'center',
  },
  errorContainer: {
    flex: 1,
  },
});

export default FavoritesScreen;
