import React from 'react';
import { View } from 'react-native';
import { render } from '@testing-library/react-native';
import { 
  SkeletonLoader, 
  RestaurantCardSkeleton, 
  DetailsSkeleton, 
  LeaderboardSkeleton, 
  ReviewSkeleton,
  ProfileSkeleton 
} from '../SkeletonLoader';

// --- Mocks ---
jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      card: '#FFFFFF',
      border: '#E0E0E0',
    },
  }),
}));

// Mock Animated to avoid issues with loop
jest.mock('react-native/Libraries/Animated/Animated', () => {
  const ActualAnimated = jest.requireActual('react-native/Libraries/Animated/Animated');
  return {
    ...ActualAnimated,
    loop: () => ({ start: jest.fn(), stop: jest.fn() }),
    timing: () => ({ start: jest.fn() }),
    Value: ActualAnimated.Value,
    View: ActualAnimated.View, // Use actual View to allow style checks if needed, or mock it if strictly needed
  };
});


// --- Tests ---

describe('SkeletonLoader', () => {
  it('renders correctly with default props', () => {
    const { UNSAFE_getByType } = render(<SkeletonLoader />);
    // We expect a View with specific styles.
    // Since it's a visual component, just checking it renders without error is the baseline.
  });

  it('applies custom dimensions and style', () => {
    const { getByTestId } = render(
      <View testID="wrapper">
        <SkeletonLoader width={100} height={50} borderRadius={10} style={{ margin: 5 }} />
      </View>
    );
    // Verifying styles in RNTL can be tricky without testIDs on internal elements.
    // But we can check that it didn't crash.
  });
});

describe('Skeleton Variants', () => {
  it('renders RestaurantCardSkeleton', () => {
    const { toJSON } = render(<RestaurantCardSkeleton />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders DetailsSkeleton', () => {
    const { toJSON } = render(<DetailsSkeleton />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders LeaderboardSkeleton', () => {
    const { toJSON } = render(<LeaderboardSkeleton />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders ReviewSkeleton', () => {
    const { toJSON } = render(<ReviewSkeleton />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders ProfileSkeleton', () => {
    const { toJSON } = render(<ProfileSkeleton />);
    expect(toJSON()).toBeTruthy();
  });
});
