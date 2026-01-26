import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SkeletonLoader = ({ width = '100%', height = 20, borderRadius = 8, style }) => {
  const { colors } = useTheme();
  const translateX = useRef(new Animated.Value(-SCREEN_WIDTH)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: SCREEN_WIDTH,
        duration: 1500,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.border,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.shimmer,
          {
            transform: [{ translateX }],
            backgroundColor: colors.card,
          },
        ]}
      />
    </View>
  );
};

const RestaurantCardSkeleton = () => {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <SkeletonLoader width={120} height={120} borderRadius={12} style={styles.imageSkeleton} />
      <View style={styles.contentSkeleton}>
        <SkeletonLoader width="80%" height={22} borderRadius={6} />
        <View style={styles.spacer} />
        <SkeletonLoader width="60%" height={16} borderRadius={6} />
        <View style={styles.spacer} />
        <SkeletonLoader width="40%" height={16} borderRadius={6} />
      </View>
    </View>
  );
};

const DetailsSkeleton = () => {
  const { colors } = useTheme();
  
  return (
    <View style={styles.detailsContainer}>
      <SkeletonLoader width="100%" height={250} borderRadius={0} />
      <View style={styles.detailsContent}>
        <SkeletonLoader width="70%" height={28} borderRadius={8} />
        <View style={styles.spacer} />
        <SkeletonLoader width="50%" height={20} borderRadius={6} />
        <View style={styles.spacer} />
        <View style={styles.spacer} />
        <SkeletonLoader width="100%" height={100} borderRadius={12} />
        <View style={styles.spacer} />
        <View style={styles.spacer} />
        <SkeletonLoader width="100%" height={80} borderRadius={12} />
        <View style={styles.spacer} />
        <SkeletonLoader width="100%" height={80} borderRadius={12} />
      </View>
    </View>
  );
};

// Enhanced skeleton for leaderboard rows
const LeaderboardSkeleton = () => {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.leaderboardRow, { backgroundColor: colors.card }]}>
      <SkeletonLoader width={40} height={40} borderRadius={20} />
      <SkeletonLoader width={50} height={50} borderRadius={8} style={{ marginLeft: 12 }} />
      <View style={styles.leaderboardContent}>
        <SkeletonLoader width="70%" height={18} borderRadius={6} />
        <View style={styles.smallSpacer} />
        <SkeletonLoader width="40%" height={14} borderRadius={4} />
      </View>
      <SkeletonLoader width={50} height={24} borderRadius={8} />
    </View>
  );
};

// Review skeleton
const ReviewSkeleton = () => {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.reviewCard, { backgroundColor: colors.card }]}>
      <View style={styles.reviewHeader}>
        <SkeletonLoader width={40} height={40} borderRadius={20} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <SkeletonLoader width="50%" height={16} borderRadius={6} />
          <View style={styles.smallSpacer} />
          <SkeletonLoader width="30%" height={12} borderRadius={4} />
        </View>
        <SkeletonLoader width={60} height={20} borderRadius={6} />
      </View>
      <View style={styles.spacer} />
      <SkeletonLoader width="100%" height={60} borderRadius={8} />
    </View>
  );
};

// User profile skeleton
const ProfileSkeleton = () => {
  const { colors } = useTheme();
  
  return (
    <View style={styles.profileContainer}>
      <View style={styles.profileHeader}>
        <SkeletonLoader width={100} height={100} borderRadius={50} />
        <View style={styles.spacer} />
        <SkeletonLoader width={150} height={24} borderRadius={8} />
        <View style={styles.smallSpacer} />
        <SkeletonLoader width={200} height={16} borderRadius={6} />
      </View>
      <View style={styles.spacer} />
      <View style={styles.spacer} />
      {[1, 2, 3, 4].map((i) => (
        <View key={i} style={{ marginBottom: 12 }}>
          <SkeletonLoader width="100%" height={56} borderRadius={12} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '50%',
    opacity: 0.3,
  },
  card: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  imageSkeleton: {
    marginRight: 16,
  },
  contentSkeleton: {
    flex: 1,
    justifyContent: 'center',
  },
  spacer: {
    height: 12,
  },
  smallSpacer: {
    height: 6,
  },
  detailsContainer: {
    flex: 1,
  },
  detailsContent: {
    padding: 20,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  leaderboardContent: {
    flex: 1,
    marginLeft: 12,
  },
  reviewCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileContainer: {
    padding: 20,
  },
  profileHeader: {
    alignItems: 'center',
  },
});

export { 
  SkeletonLoader, 
  RestaurantCardSkeleton, 
  DetailsSkeleton, 
  LeaderboardSkeleton, 
  ReviewSkeleton,
  ProfileSkeleton,
};
