// API Service for backend communication
// This file will handle all HTTP requests to the KebabFinder API

const BASE_URL = 'http://localhost:8000'; // Update this with your backend URL

// Auth Endpoints
export const authAPI = {
  // Register a new user
  // POST /users/create
  register: async (username, email, password) => {
    try {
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

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Registration failed');
      }

      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Login user
  // POST /token
  login: async (username, password) => {
    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);

      const response = await fetch(`${BASE_URL}/token`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Login failed');
      }

      return await response.json();
    } catch (error) {
      throw error;
    }
  },
};

// KebabPoint/Restaurant Endpoints
export const restaurantAPI = {
  // Get all restaurants
  getAll: async () => {
    try {
      const response = await fetch(`${BASE_URL}/kebab-points`);
      if (!response.ok) throw new Error('Failed to fetch restaurants');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Get single restaurant by ID
  getById: async (id) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab-points/${id}`);
      if (!response.ok) throw new Error('Failed to fetch restaurant');
      return await response.json();
    } catch (error) {
      throw error;
    }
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
