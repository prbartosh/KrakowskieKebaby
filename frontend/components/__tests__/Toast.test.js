import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import Toast from '../Toast';

// --- Mocks ---

jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      text: '#000000',
      card: '#FFFFFF',
      primary: '#0000FF',
      cardText: '#FFFFFF',
    },
  }),
}));

// Mock Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// --- Tests ---

describe('Toast', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('does not render when visible is false', () => {
    const { queryByText } = render(
      <Toast visible={false} message="Test Message" />
    );
    expect(queryByText('Test Message')).toBeNull();
  });

  it('renders correct message when visible', () => {
    const { getByText } = render(
      <Toast visible={true} message="Success Message" type="success" />
    );
    expect(getByText('Success Message')).toBeTruthy();
  });

  it('calls onDismiss after duration', () => {
    const mockOnDismiss = jest.fn();
    render(
      <Toast 
        visible={true} 
        message="Auto Dismiss" 
        duration={3000} 
        onDismiss={mockOnDismiss} 
      />
    );

    // Fast-forward time
    act(() => {
      jest.advanceTimersByTime(3000); 
      // Trigger any animated callbacks that might happen after timeout
      jest.runAllTimers(); 
    });

    expect(mockOnDismiss).toHaveBeenCalled();
  });

  it('calls onDismiss when close button is pressed', () => {
    const mockOnDismiss = jest.fn();
    const { getByLabelText } = render(
      <Toast 
        visible={true} 
        message="Manual Dismiss" 
        onDismiss={mockOnDismiss} 
      />
    );

    const closeButton = getByLabelText('Zamknij powiadomienie');
    fireEvent.press(closeButton);

    // Run animations
    act(() => {
      jest.runAllTimers();
    });

    expect(mockOnDismiss).toHaveBeenCalled();
  });
});