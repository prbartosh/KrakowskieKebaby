// API Service for backend communication
// This file will handle all HTTP requests to the KebabFinder API

// Allow overriding the backend URL via Expo env; default to local dev
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const buildAuthHeaders = (token) => {
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
};

const parseJsonSafely = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const handleResponse = async (response) => {
  const data = await parseJsonSafely(response);
  if (!response.ok) {
    const detail = data?.detail || data?.message;
    const fallback = `Request failed (${response.status})`;
    throw new Error(detail || fallback);
  }
  return data;
};

// Auth Endpoints
export const authAPI = {
  // Register a new user
  // POST /users/create
  register: async (username, email, password) => {
    const response = await fetch(`${BASE_URL}/users/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        email,
        hashed_password: password,
      }),
    });

    return handleResponse(response);
  },

  // Login user
  // POST /token
  login: async (username, password) => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(`${BASE_URL}/token`, {
      method: 'POST',
      body: formData,
    });

    return handleResponse(response);
  },

  getMe: async (token) => {
    const response = await fetch(`${BASE_URL}/users/me`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  getRole: async (token) => {
    const response = await fetch(`${BASE_URL}/users/me/role`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  uploadAvatar: async (file, token) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${BASE_URL}/users/me/avatar/upload`, {
      method: 'PATCH',
      headers: {
        ...buildAuthHeaders(token),
      },
      body: formData,
    });

    return handleResponse(response);
  },

  deleteAvatar: async (token) => {
    const response = await fetch(`${BASE_URL}/users/me/avatar/delete`, {
      method: 'DELETE',
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },
};

// Brand Endpoints
export const brandAPI = {
  // Create a new brand
  create: async (name, description, token) => {
    const response = await fetch(`${BASE_URL}/brands/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify({
        name,
        description,
      }),
    });

    return handleResponse(response);
  },

  // Upload logo for a brand
  uploadLogo: async (brandId, file, token) => {
    const formData = new FormData();
    // Assuming file is an object with uri, name, type (from ImagePicker)
    // On web, it might be a Blob/File object.
    
    // Check if we are on web or native to handle FormData correctly if needed
    // But usually appending the file object works if structured correctly
    
    // If it's a native image picker result:
    if (file.uri) {
        formData.append('file', {
            uri: file.uri,
            name: file.fileName || 'logo.jpg',
            type: file.mimeType || 'image/jpeg',
        });
    } else {
        // Web file object
        formData.append('file', file);
    }

    const response = await fetch(`${BASE_URL}/brands/${brandId}/logo`, {
      method: 'PATCH',
      headers: {
        ...buildAuthHeaders(token),
        // Don't set Content-Type for FormData, fetch does it automatically with boundary
      },
      body: formData,
    });

    // Logo endpoint returns string, not JSON, so handle accordingly if needed
    // checking backend: returns "Logo updated" string.
    if (!response.ok) {
         const text = await response.text();
         throw new Error(text || `Request failed (${response.status})`);
    }
    return await response.text();
  },

  // Get brands owned by current user
  getMyList: async (token) => {
    const response = await fetch(`${BASE_URL}/brands/me/list`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  // Update brand details
  update: async (brandId, name, description, token) => {
    const response = await fetch(`${BASE_URL}/brands/${brandId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify({
        name,
        description,
      }),
    });

    return handleResponse(response);
  },

  // Delete a brand
  delete: async (brandId, token) => {
    const response = await fetch(`${BASE_URL}/brands/${brandId}`, {
      method: 'DELETE',
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  // Get kebab points for a brand
  getKebabPoints: async (brandId, token) => {
    const response = await fetch(`${BASE_URL}/brands/${brandId}/kebab_points`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },
};

// KebabPoint/Restaurant Endpoints
export const restaurantAPI = {
  // Get all restaurants (requires token per router dependency)
  getAll: async (token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points`, {
        headers: {
          ...buildAuthHeaders(token),
        },
      });
      if (!response.ok) throw new Error('Failed to fetch restaurants');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Get single restaurant by ID (use public details endpoint)
  getById: async (id, token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points/${id}/details`, {
        headers: {
          ...buildAuthHeaders(token),
        },
      });
      if (!response.ok) throw new Error('Failed to fetch restaurant');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Get all kebab points belonging to the current owner
  getMyKebabPoints: async (token) => {
    const response = await fetch(`${BASE_URL}/kebab_points/me/0`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  // Create a new kebab point
  create: async (data, token) => {
    const response = await fetch(`${BASE_URL}/kebab_points/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify(data),
    });

    return handleResponse(response);
  },

  // Add photo for a kebab point
  addPhoto: async (kebabPointId, file, token) => {
    const formData = new FormData();
    if (file.uri) {
        formData.append('file', {
            uri: file.uri,
            name: file.fileName || 'photo.jpg',
            type: file.mimeType || 'image/jpeg',
        });
    } else {
        formData.append('file', file);
    }

    const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}/photos`, {
      method: 'POST',
      headers: {
        ...buildAuthHeaders(token),
      },
      body: formData,
    });
    
    return handleResponse(response);
  },

  // Upload logo for a kebab point
  uploadLogo: async (kebabPointId, file, token) => {
    const formData = new FormData();
    if (file.uri) {
        formData.append('file', {
            uri: file.uri,
            name: file.fileName || 'photo.jpg',
            type: file.mimeType || 'image/jpeg',
        });
    } else {
        formData.append('file', file);
    }

    const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}/logo`, {
      method: 'PATCH',
      headers: {
        ...buildAuthHeaders(token),
      },
      body: formData,
    });
    
    if (!response.ok) {
         const text = await response.text();
         throw new Error(text || `Request failed (${response.status})`);
    }
    return await response.text();
  },

  // Update kebab point
  update: async (kebabPointId, data, token) => {
    const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify(data),
    });

    return handleResponse(response);
  },

  // Delete kebab point
  delete: async (kebabPointId, token) => {
    const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}`, {
      method: 'DELETE',
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    // 204 No Content handling or empty JSON
    if (response.status === 204) return true;
    return handleResponse(response);
  },
};

// Review Endpoints
export const reviewAPI = {
  // Get reviews for a restaurant
  getByRestaurant: async (restaurantId) => {
    try {
      const response = await fetch(
        `${BASE_URL}/reviews?restaurant_id=${restaurantId}`
      );
      if (!response.ok) throw new Error('Failed to fetch reviews');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Create a new review
  create: async (restaurantId, rating, text, token) => {
    try {
      const response = await fetch(`${BASE_URL}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kebab_point_id: restaurantId,
          rating,
          text,
        }),
      });

      if (!response.ok) throw new Error('Failed to create review');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },
};

// Favorites Endpoints
export const favoriteAPI = {
  // Get user's favorites
  getAll: async (token) => {
    try {
      const response = await fetch(`${BASE_URL}/favorites`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch favorites');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Add to favorites
  add: async (restaurantId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/favorites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kebab_point_id: restaurantId,
        }),
      });

      if (!response.ok) throw new Error('Failed to add favorite');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Remove from favorites
  remove: async (restaurantId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/favorites/${restaurantId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to remove favorite');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },
};

// Rating/Filter Endpoints (for ranking/filtering)
export const filterAPI = {
  // Get popular kebabs
  getPopular: async () => {
    try {
      const response = await fetch(`${BASE_URL}/kebab-points?sort=rating`);
      if (!response.ok) throw new Error('Failed to fetch popular');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Get by tag/category
  getByTag: async (tagId) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab-points?tag_id=${tagId}`);
      if (!response.ok) throw new Error('Failed to fetch by tag');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },
};
