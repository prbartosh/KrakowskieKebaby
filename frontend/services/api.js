// API Service for backend communication
// This file will handle all HTTP requests to the KebabFinder API

// Allow overriding the backend URL via Expo env; default to local dev
// NOTE: For Android Emulator use 'http://10.0.2.2:8000'
// NOTE: For Physical Device use your LAN IP 'http://192.168.x.x:8000'
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

const buildAuthHeaders = (token) => {
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
};

const parseJsonSafely = async (response) => {
  try {
    const text = await response.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch (error) {
    console.error("JSON parse error:", error);
    return null;
  }
};

const handleResponse = async (response) => {
  const data = await parseJsonSafely(response);
  
  if (!response.ok) {
    console.log('Error response:', {
      status: response.status,
      statusText: response.statusText,
      data: data
    });
    
    // Try to extract error message from the response
    let errorMessage = `Request failed (${response.status})`;
    
    if (data) {
      if (data.detail) {
        errorMessage = data.detail;
      } else if (data.message) {
        errorMessage = data.message;
      } else if (typeof data === 'object') {
        // If it's an object but no detail/message, try to stringify it
        errorMessage = JSON.stringify(data);
      }
    } else if (response.status >= 500) {
      // Server error with no response body
      errorMessage = `Server error (${response.status}). Spróbuj ponownie lub skontaktuj się z administratorem.`;
    }
    
    throw new Error(errorMessage);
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

  // Get user's favorites
  getFavorites: async (token) => {
    const response = await fetch(`${BASE_URL}/users/me/favorites`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  // Get user's reviews count
  getReviewsCount: async (token) => {
    const response = await fetch(`${BASE_URL}/users/me/reviews-count`, {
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

  // Get a single brand by ID
  get: async (brandId, token) => {
    const response = await fetch(`${BASE_URL}/brands/${brandId}`, {
      headers: {
        ...buildAuthHeaders(token),
      },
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
    const response = await fetch(`${BASE_URL}/kebab_points/me/list`, {
      headers: {
        ...buildAuthHeaders(token),
      },
    });

    return handleResponse(response);
  },

  // Create a new kebab point
  create: async (data, token) => {
    // Clone data to avoid mutating original
    const payload = JSON.parse(JSON.stringify(data));
    
    // Cleanup phone_number if null/empty
    if (!payload.phone_number) {
        delete payload.phone_number;
    }
    
    // Ensure address structure
    if (payload.address) {
        // Pydantic might complain if lat/lon are explicitly null instead of missing/None?
        // Let's keep them as null if that's what we tested, but typically undefined is safer.
        // Actually, previous fix set them to null.
    }

    const response = await fetch(`${BASE_URL}/kebab_points/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify(payload),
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

  // Delete photo from kebab point
  deletePhoto: async (kebabPointId, photoId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}/photos/${photoId}`, {
        method: 'DELETE',
        headers: {
          ...buildAuthHeaders(token),
        },
      });

      if (response.status === 204) return true; // No content
      if (!response.ok) throw new Error('Failed to delete photo');
      return true;
    } catch (error) {
      throw error;
    }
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

  linkMenuToKebabPoint: async (kebabPointId, menuId, token) => {
    const response = await fetch(`${BASE_URL}/kebab_points/${kebabPointId}/${menuId}/add`, {
      method: 'POST',
      headers: {
        ...buildAuthHeaders(token),
      },
    });
    return handleResponse(response);
  },

  // Get Menu (Not available on backend yet)
  // getMenu: async (kebabPointId, token) => { ... },

  // Ensure Menu exists (Not available on backend yet)
  // ensureMenu: async (kebabPointId, token) => { ... }
};

export const menuAPI = {
    // Create a new menu for a brand
    createMenu: async (brandId, name, token) => {
        const response = await fetch(`${BASE_URL}/menu/add/${brandId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildAuthHeaders(token)
            },
            body: JSON.stringify({ name })
        });
        return handleResponse(response);
    },

    // Get menus for a brand
    getMenusByBrand: async (brandId, token) => {
        const response = await fetch(`${BASE_URL}/menu/brand/${brandId}/list`, {
            headers: {
                ...buildAuthHeaders(token)
            }
        });
        return handleResponse(response);
    },

    // Create a category in a menu
    createCategory: async (menuId, name, token) => {
        const response = await fetch(`${BASE_URL}/menu/${menuId}/categories`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildAuthHeaders(token)
            },
            body: JSON.stringify({ name })
        });
        return handleResponse(response);
    },

    // Delete a category
    deleteCategory: async (categoryId, token) => {
        const response = await fetch(`${BASE_URL}/menu/categories/${categoryId}`, {
            method: 'DELETE',
            headers: {
                ...buildAuthHeaders(token)
            },
        });
        if (response.status === 204) return true;
        return handleResponse(response);
    },
    
    // Add item (create MenuItem)
    addMenuItem: async (categoryId, productId, price, tags, token) => {
         const response = await fetch(`${BASE_URL}/menu-item/${categoryId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildAuthHeaders(token)
            },
            body: JSON.stringify({ 
                product_id: productId,
                price: price,
                is_available: true,
                tags: tags || []
            })
        });
        return handleResponse(response);
    },

    // Create Product (generic)
    createProduct: async (brandId, name, description, price, token) => {
         // brand_id is required as query param by the backend dependency
         const response = await fetch(`${BASE_URL}/products/add?brand_id=${brandId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...buildAuthHeaders(token)
            },
            body: JSON.stringify({ 
                name, 
                description: description || '',
                base_price: price, // Initial price
                is_active: true
            })
        });
        return handleResponse(response);
    },
    
    // Get Products for Brand
    getBrandProducts: async (brandId, token) => {
         const response = await fetch(`${BASE_URL}/products/all?brand_id=${brandId}`, {
             headers: { ...buildAuthHeaders(token) }
         });
         return handleResponse(response);
    },
    
    deleteMenuItem: async (menuItemId, token) => {
        const response = await fetch(`${BASE_URL}/menu-item/${menuItemId}`, {
             method: 'DELETE',
             headers: { ...buildAuthHeaders(token) }
        });
        if (response.status === 204) return true;
        return handleResponse(response);
    }
};

// Review Endpoints
export const reviewAPI = {
  // Get reviews for a restaurant
  getByRestaurant: async (restaurantId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points/${restaurantId}/reviews`, {
        headers: {
          ...buildAuthHeaders(token),
        },
      });
      if (!response.ok) throw new Error('Failed to fetch reviews');
      return await response.json() || [];
    } catch (error) {
      throw error;
    }
  },

  // Create a new review
  create: async (kebabPointId, generalStars, sizeToPriceStars, description, token) => {
    const response = await fetch(`${BASE_URL}/reviews/${kebabPointId}/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(token),
      },
      body: JSON.stringify({
        general_stars: generalStars,
        size_to_price_stars: sizeToPriceStars,
        description: description || null,
      }),
    });

    return handleResponse(response);
  },
};

// Favorites Endpoints
export const favoriteAPI = {
  // Get user's favorites
  getAll: async (token) => {
    try {
      const response = await fetch(`${BASE_URL}/users/me/favorites`, {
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

  // Add to favorites - uses backend endpoint
  add: async (restaurantId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points/${restaurantId}/favorite/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to add favorite');
      return await response.json();
    } catch (error) {
      throw error;
    }
  },

  // Remove from favorites - uses backend endpoint
  remove: async (restaurantId, token) => {
    try {
      const response = await fetch(`${BASE_URL}/kebab_points/${restaurantId}/favorite/remove`, {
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

// Admin API Endpoints
export const adminAPI = {
  // Get all users (admin only)
  getUsers: async (token) => {
    const response = await fetch(`${BASE_URL}/admin/users`, {
      headers: buildAuthHeaders(token),
    });
    return handleResponse(response);
  },

  // Delete user (admin only)
  deleteUser: async (userId, token) => {
    const response = await fetch(`${BASE_URL}/admin/delete-user/${userId}`, {
      method: 'DELETE',
      headers: buildAuthHeaders(token),
    });
    return handleResponse(response);
  },

  // Grant owner role (admin only)
  grantOwner: async (userId, token) => {
    const response = await fetch(`${BASE_URL}/admin/grant-owner/${userId}`, {
      method: 'PATCH',
      headers: buildAuthHeaders(token),
    });
    return handleResponse(response);
  },

  // Grant admin role (admin only)
  grantAdmin: async (userId, token) => {
    const response = await fetch(`${BASE_URL}/admin/grant-admin/${userId}`, {
      method: 'PATCH',
      headers: buildAuthHeaders(token),
    });
    return handleResponse(response);
  },

  // Set user role to any role (admin only)
  setRole: async (userId, roleName, token) => {
    const response = await fetch(`${BASE_URL}/admin/set-role/${userId}/${roleName}`, {
      method: 'PATCH',
      headers: buildAuthHeaders(token),
    });
    return handleResponse(response);
  },
};

// Helper: Check if restaurant is currently open
export const isRestaurantOpen = (openingHours) => {
  console.log('isRestaurantOpen called with:', openingHours, 'type:', typeof openingHours);
  if (!openingHours || typeof openingHours !== 'object') return null; // Unknown
  
  const now = new Date();
  const dayIndex = now.getDay(); // 0=Niedziela, 1=Poniedziałek, ... 6=Sobota
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  console.log('Current time:', now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0'), 'Day index:', dayIndex);
  
  // Mapowanie skrótów polskich
  const dayShortcuts = {
    'nd': 0, // Niedziela
    'pon': 1, // Poniedziałek
    'wt': 2, // Wtorek
    'śr': 3, // Środa
    'czw': 4, // Czwartek
    'pt': 5, // Piątek
    'sob': 6 // Sobota
  };
  
  // Sprawdzenie "codziennie"
  if (openingHours['codziennie']) {
    const hours = openingHours['codziennie'];
    console.log('Found "codziennie":', hours);
    return parseAndCheckHours(hours, currentMinutes);
  }
  
  // Sprawdzenie "24h"
  if (openingHours['24h']) {
    console.log('Found "24h" - restaurant is always open');
    return true;
  }
  
  // Szukanie zakresu dni (np. "pon-pt")
  for (const key in openingHours) {
    if (key.includes('-')) {
      const [start, end] = key.split('-').map(s => s.trim());
      const startDay = dayShortcuts[start];
      const endDay = dayShortcuts[end];
      
      if (startDay !== undefined && endDay !== undefined) {
        let dayMatches = false;
        
        if (startDay <= endDay) {
          // Normalny zakres (np. pon-pt: 1-5)
          dayMatches = dayIndex >= startDay && dayIndex <= endDay;
        } else {
          // Zakres przechodzący przez niedzielę (np. pt-sob to 5-6, ale może być nd-pt)
          dayMatches = dayIndex >= startDay || dayIndex <= endDay;
        }
        
        if (dayMatches) {
          const hours = openingHours[key];
          console.log(`Day "${key}" matches (${start}-${end}), hours:`, hours);
          return parseAndCheckHours(hours, currentMinutes);
        }
      }
    }
  }
  
  // Szukanie konkretnego dnia (np. "pon", "sob")
  for (const shortcut in dayShortcuts) {
    if (dayShortcuts[shortcut] === dayIndex && openingHours[shortcut]) {
      const hours = openingHours[shortcut];
      console.log(`Found shortcut "${shortcut}" for today:`, hours);
      return parseAndCheckHours(hours, currentMinutes);
    }
  }
  
  // Jeśli nic nie znaleziono, zwróć null
  console.log('No matching hours found for today');
  return null;
};

// Helper function to parse and check hours
const parseAndCheckHours = (hoursStr, currentMinutes) => {
  if (!hoursStr || hoursStr.toLowerCase() === 'zamknięte' || hoursStr.toLowerCase() === 'closed') {
    console.log('Restaurant is closed:', hoursStr);
    return false;
  }
  
  // "Otwarte całą dobę" lub podobne
  if (hoursStr.toLowerCase().includes('otwarte całą dobę') || hoursStr.toLowerCase().includes('24')) {
    console.log('Restaurant is open 24h');
    return true;
  }
  
  // Parse hours like "10:00-22:00" or "10:00 - 22:00"
  const match = hoursStr.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/);
  console.log('Parsed hours match for "' + hoursStr + '":', match);
  if (!match) return null; // Can't parse
  
  const [, openHour, openMin, closeHour, closeMin] = match.map(Number);
  const openMinutes = openHour * 60 + openMin;
  let closeMinutes = closeHour * 60 + closeMin;
  
  console.log('Open:', `${openHour}:${String(openMin).padStart(2,'0')}`, 'Close:', `${closeHour}:${String(closeMin).padStart(2,'0')}`);
  console.log('Current minutes:', currentMinutes, 'Open minutes:', openMinutes, 'Close minutes:', closeMinutes);
  
  // Handle overnight hours (e.g., 22:00-02:00)
  if (closeMinutes < openMinutes) {
    closeMinutes += 24 * 60;
    if (currentMinutes < openMinutes) {
      const isOpen = currentMinutes + 24 * 60 >= openMinutes && currentMinutes + 24 * 60 < closeMinutes;
      console.log('Overnight hours case, isOpen:', isOpen);
      return isOpen;
    }
  }
  
  const isOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  console.log('Regular hours, isOpen:', isOpen);
  return isOpen;
};
