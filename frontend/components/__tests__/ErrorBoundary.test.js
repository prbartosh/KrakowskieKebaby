import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import ErrorBoundary from '../ErrorBoundary';

// --- Mocks ---
jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      background: '#FFFFFF',
      text: '#000000',
      muted: '#888888',
      primary: '#0000FF',
      screenBackground: '#F0F0F0',
      border: '#E0E0E0',
    },
  }),
}));

// Mock Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// --- Test Components ---

const ProblematicComponent = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('Test Error');
  }
  return <Text>Working Component</Text>;
};

// --- Tests ---

describe('ErrorBoundary', () => {
  // Suppress console.error during these tests to avoid noisy output
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = jest.fn();
  });

  afterAll(() => {
    console.error = originalConsoleError;
  });

  it('renders children when there is no error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <ProblematicComponent shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(getByText('Working Component')).toBeTruthy();
  });

  it('renders fallback UI when a child throws an error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <ProblematicComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(getByText('Coś poszło nie tak')).toBeTruthy();
    expect(getByText('Aplikacja napotkała nieoczekiwany błąd. Spróbuj ponownie lub skontaktuj się z pomocą.')).toBeTruthy();
  });

  it('resets error state when reset button is pressed', () => {
    const { getByText, getByRole, rerender } = render(
      <ErrorBoundary>
        <ProblematicComponent shouldThrow={true} />
      </ErrorBoundary>
    );

    // Verify error UI is present
    expect(getByText('Coś poszło nie tak')).toBeTruthy();

    // Change the child to NOT throw
    // In a real app, the user might navigate away or the retry might work
    // Here we need to make sure that if we re-render with safe props AND press reset, it works.
    // However, the ErrorBoundary captures the error. Updating props of the child might not clear the error boundary state automatically unless we force it or the key changes.
    // But the test case is: Press button -> ErrorBoundary calls resetError -> state.hasError becomes false -> renders children.
    
    // We need to make sure that when it renders children AGAIN, the children don't throw again immediately, otherwise we loop.
    // So we can mock the child or update the prop.
    
    // RNTL `rerender` updates the props.
    rerender(
       <ErrorBoundary>
        <ProblematicComponent shouldThrow={false} />
      </ErrorBoundary>
    );
    
    // It should STILL show error because we haven't pressed reset yet
    expect(getByText('Coś poszło nie tak')).toBeTruthy();

    const resetButton = getByText('Spróbuj ponownie');
    fireEvent.press(resetButton);

    // Now it should show the working component
    expect(getByText('Working Component')).toBeTruthy();
  });
});
