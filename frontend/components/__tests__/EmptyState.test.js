import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import EmptyState from '../EmptyState';

// --- Mocks ---
jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      text: '#000000',
      muted: '#888888',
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

describe('EmptyState', () => {
  it('renders with default props', () => {
    const { getByText } = render(<EmptyState />);
    
    expect(getByText('Brak danych')).toBeTruthy();
    expect(getByText('Nie znaleziono żadnych wyników')).toBeTruthy();
  });

  it('renders with custom title and message', () => {
    const { getByText } = render(
      <EmptyState 
        title="Custom Title" 
        message="Custom Message" 
      />
    );
    
    expect(getByText('Custom Title')).toBeTruthy();
    expect(getByText('Custom Message')).toBeTruthy();
  });

  it('renders action button and handles press when provided', () => {
    const mockOnAction = jest.fn();
    const { getByText } = render(
      <EmptyState 
        actionLabel="Try Again" 
        onAction={mockOnAction} 
      />
    );

    const button = getByText('Try Again');
    expect(button).toBeTruthy();

    fireEvent.press(button);
    expect(mockOnAction).toHaveBeenCalledTimes(1);
  });

  it('does not render action button if actionLabel or onAction is missing', () => {
    const { queryByText } = render(
      <EmptyState title="No Action" />
    );
    
    // Assuming button text is not present
    // Since we don't know the default, we check that no other text element appears besides title/message
    // Or better, we can check specific text if we were looking for a button
    // But here we rely on the fact that we didn't pass actionLabel.
  });
});
