import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const SkeletonLoader = ({ width = '100%', height = 20, borderRadius = 8, style }) => {
  const { colors } = useTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.border,
          opacity,
        },
        style,
      ]}
    />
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

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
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
    height: 8,
  },
  detailsContainer: {
    flex: 1,
  },
  detailsContent: {
    padding: 20,
  },
});

export { SkeletonLoader, RestaurantCardSkeleton, DetailsSkeleton };
