import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import RestaurantCard from '../RestaurantCard';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { localFavorites } from '../services/localFavorites';
import { isRestaurantOpen } from '../services/api';

// --- Mocks ---

// Mock Navigation
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

// Mock Theme Context
jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      text: '#000000',
      card: '#FFFFFF',
      primary: '#FF0000',
      rating: '#FFD700',
      muted: '#888888',
      border: '#E0E0E0',
      screenBackground: '#F0F0F0',
    },
  }),
}));

// Mock Auth Context
jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

// Mock Services
jest.mock('../services/localFavorites', () => ({
  localFavorites: {
    isFavorite: jest.fn(),
    add: jest.fn(),
    remove: jest.fn(),
  },
}));

jest.mock('../services/api', () => ({
  isRestaurantOpen: jest.fn(),
}));

// Mock Haptics
jest.mock('../utils/haptics', () => ({
  lightImpact: jest.fn(),
  successNotification: jest.fn(),
  errorNotification: jest.fn(),
}));

// --- Test Data ---

const mockItem = {
  id: '1',
  name: 'Test Kebab',
  address: { street: 'Kebabowa 1', city: 'Kraków' },
  rating: 4.5,
  photos: [{ url: '/test-image.jpg' }],
  tags: ['kebab', 'spicy'],
  menu: {
    categories: [
      {
        menu_items: [
          { price: '20' },
          { price: '30' }
        ]
      }
    ]
  },
  opening_hours: {},
  is_favorite: false,
};

// --- Tests ---

describe('RestaurantCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mock implementations
    useAuth.mockReturnValue({ state: { userToken: 'valid-token' } });
    localFavorites.isFavorite.mockResolvedValue(false);
    isRestaurantOpen.mockReturnValue(true);
  });

  it('renders correctly with basic information', async () => {
    const { getByText, getByLabelText } = render(<RestaurantCard item={mockItem} />);

    // Check name
    expect(getByText('Test Kebab')).toBeTruthy();
    
    // Check address
    expect(getByText('Kebabowa 1, Kraków')).toBeTruthy();
    
    // Check rating (formatted)
    expect(getByText('4.5')).toBeTruthy();

    // Check tags rendering
    expect(getByText('🥙')).toBeTruthy(); // kebab emoji
    expect(getByText('kebab')).toBeTruthy();
    expect(getByText('🌶️')).toBeTruthy(); // spicy emoji
    expect(getByText('spicy')).toBeTruthy();

    // Check open status badge
    expect(getByText('Otwarte')).toBeTruthy();
  });

  it('navigates to Details screen on press', () => {
    const { getByText } = render(<RestaurantCard item={mockItem} />);
    
    const card = getByText('Test Kebab');
    fireEvent.press(card);
    
    expect(mockNavigate).toHaveBeenCalledWith('Details', { item: mockItem });
  });

  it('displays correct menu summary', () => {
    const { getByText } = render(<RestaurantCard item={mockItem} />);
    
    // 2 items, min price 20, max price 30
    expect(getByText('2 pozycji • 20-30 zł')).toBeTruthy();
  });

  it('handles favorite toggle correctly when logged in', async () => {
    localFavorites.isFavorite.mockResolvedValue(false);
    
    const { getByLabelText, getByRole } = render(<RestaurantCard item={mockItem} />);
    
    // Initial state check (assuming we wait for effect)
    await waitFor(() => {
        expect(localFavorites.isFavorite).toHaveBeenCalledWith('1', 'valid-token');
    });

    const favButton = getByRole('button', { name: /Dodaj do ulubionych/i });
    
    await act(async () => {
        fireEvent.press(favButton);
    });

    expect(localFavorites.add).toHaveBeenCalledWith(mockItem, 'valid-token');
    // We expect the UI to update to filled heart (accessibility label changes)
    await waitFor(() => {
         expect(getByRole('button', { name: /Usuń z ulubionych/i })).toBeTruthy();
    });
  });

  it('redirects to login when toggling favorite without token', async () => {
    useAuth.mockReturnValue({ state: { userToken: null } });
    
    const { getByRole } = render(<RestaurantCard item={mockItem} />);
    
    const favButton = getByRole('button', { name: /Dodaj do ulubionych/i });
    fireEvent.press(favButton);

    expect(mockNavigate).toHaveBeenCalledWith('Login');
    expect(localFavorites.add).not.toHaveBeenCalled();
  });

  it('displays "Zamknięte" when restaurant is closed', () => {
    isRestaurantOpen.mockReturnValue(false);
    
    const { getByText } = render(<RestaurantCard item={mockItem} />);
    
    expect(getByText('Zamknięte')).toBeTruthy();
  });
});
