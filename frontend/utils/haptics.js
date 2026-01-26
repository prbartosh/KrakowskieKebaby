// Haptic feedback utility
// Uses expo-haptics for tactile feedback on user interactions

let Haptics = null;

// Try to import haptics - will fail gracefully on web or if not installed
const loadHaptics = async () => {
  try {
    Haptics = await import('expo-haptics');
  } catch {
    // Haptics not available (web, or not installed)
    Haptics = null;
  }
};

// Initialize on module load
loadHaptics();

// Light impact - for small buttons, toggles
export const lightImpact = async () => {
  try {
    if (Haptics?.impactAsync) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {}
};

// Medium impact - for regular button presses
export const mediumImpact = async () => {
  try {
    if (Haptics?.impactAsync) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch {}
};

// Heavy impact - for important actions
export const heavyImpact = async () => {
  try {
    if (Haptics?.impactAsync) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  } catch {}
};

// Success notification - for successful operations
export const successNotification = async () => {
  try {
    if (Haptics?.notificationAsync) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {}
};

// Warning notification
export const warningNotification = async () => {
  try {
    if (Haptics?.notificationAsync) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {}
};

// Error notification - for errors
export const errorNotification = async () => {
  try {
    if (Haptics?.notificationAsync) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch {}
};

// Selection changed - for tab changes, selections
export const selectionChanged = async () => {
  try {
    if (Haptics?.selectionAsync) {
      await Haptics.selectionAsync();
    }
  } catch {}
};

// Default export for convenience
export default {
  lightImpact,
  mediumImpact,
  heavyImpact,
  successNotification,
  warningNotification,
  errorNotification,
  selectionChanged,
};
