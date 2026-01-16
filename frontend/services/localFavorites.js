import AsyncStorage from '@react-native-async-storage/async-storage';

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
});

export const localFavorites = {
  async getAll(token) {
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

  async isFavorite(id, token) {
    if (id == null) return false;
    const all = await this.getAll(token);
    return all.some((fav) => String(fav?.id) === String(id));
  },

  async add(item, token) {
    const key = storageKey(token);
    const list = await this.getAll(token);
    const entry = toFavoriteEntry(item);
    if (entry.id == null) return list;
    const exists = list.some((fav) => String(fav?.id) === String(entry.id));
    if (exists) return list;
    const updated = [entry, ...list];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
  },

  async remove(id, token) {
    if (id == null) return [];
    const key = storageKey(token);
    const list = await this.getAll(token);
    const updated = list.filter((fav) => String(fav?.id) !== String(id));
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
  },
};
