import AsyncStorage from '@react-native-async-storage/async-storage';
import { favoriteAPI } from './api';

const PREFIX = 'favorites:';
const storageKey = (token) => `${PREFIX}${token || 'guest'}`;

// Normalize minimal fields we need to render cards
const toFavoriteEntry = (item) => ({
  id: item?.id,
  name: item?.name || 'Kebab',
  rating: item?.rating ?? null,
  address: item?.address || null,
  photos: item?.photos || [],
  image: item?.image,
  photo_url: item?.photo_url,
  is_favorite: true,
});

// Sync local cache with backend
const syncFromBackend = async (token) => {
  if (!token) return [];
  try {
    const backendFavorites = await favoriteAPI.getAll(token);
    const key = storageKey(token);
    const entries = Array.isArray(backendFavorites) 
      ? backendFavorites.map(toFavoriteEntry) 
      : [];
    await AsyncStorage.setItem(key, JSON.stringify(entries));
    return entries;
  } catch {
    // If backend fails, return cached data
    const key = storageKey(token);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
};

export const localFavorites = {
  // Fetch from backend and cache locally
  async getAll(token) {
    return await syncFromBackend(token);
  },

  // Check from local cache first, then backend if needed
  async isFavorite(id, token) {
    if (id == null) return false;
    const key = storageKey(token);
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.some((fav) => String(fav?.id) === String(id));
      } catch {}
    }
    // Fallback to fresh backend fetch
    const all = await syncFromBackend(token);
    return all.some((fav) => String(fav?.id) === String(id));
  },

  // Add to backend and update local cache
  async add(item, token) {
    const entry = toFavoriteEntry(item);
    if (entry.id == null) throw new Error('Invalid item ID');
    
    // Call backend first
    await favoriteAPI.add(entry.id, token);
    
    // Update local cache
    const key = storageKey(token);
    const list = await this.getCached(token);
    const exists = list.some((fav) => String(fav?.id) === String(entry.id));
    if (!exists) {
      const updated = [entry, ...list];
      await AsyncStorage.setItem(key, JSON.stringify(updated));
      return updated;
    }
    return list;
  },

  // Remove from backend and update local cache
  async remove(id, token) {
    if (id == null) throw new Error('Invalid item ID');
    
    // Call backend first
    await favoriteAPI.remove(id, token);
    
    // Update local cache
    const key = storageKey(token);
    const list = await this.getCached(token);
    const updated = list.filter((fav) => String(fav?.id) !== String(id));
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
  },

  // Get cached data without backend call (for quick checks)
  async getCached(token) {
    const key = storageKey(token);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  // Force refresh from backend
  async refresh(token) {
    return await syncFromBackend(token);
  },
};
