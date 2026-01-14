# useApi Hook & Error Boundary Documentation

## Overview
The `useApi()` hook and `ErrorBoundary` component provide a clean, reusable pattern for handling API calls with loading/error/retry logic across all screens.

## useApi() Hook

### Purpose
Centralizes API call handling, eliminates repetitive loading/error/state management code.

### Usage

#### Basic Example
```javascript
import { useApi } from '../hooks/useApi';
import { restaurantAPI } from '../services/api';

function MyScreen() {
  const { state } = useAuth();
  
  const { data, loading, error, refetch } = useApi(
    () => restaurantAPI.getAll(state?.userToken),
    [state?.userToken] // Dependencies (like useEffect)
  );

  if (loading) return <SkeletonLoader />;
  if (error) return <EmptyState message={error} onAction={refetch} />;
  
  return <FlatList data={data} ... />;
}
```

#### With Conditional Logic
```javascript
const { data, loading, error, refetch } = useApi(
  () => {
    if (!state?.userToken) {
      return Promise.reject(new Error('Please log in'));
    }
    return favoriteAPI.getAll(state.userToken);
  },
  [state?.userToken]
);
```

#### With Refresh Control
```javascript
const [refreshing, setRefreshing] = useState(false);
const { data, loading, error, refetch } = useApi(...);

const onRefresh = async () => {
  setRefreshing(true);
  await refetch();
  setRefreshing(false);
};

return (
  <FlatList
    data={data}
    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    ...
  />
);
```

### Return Values
```javascript
{
  data,      // Array/object from API (null while loading)
  loading,   // Boolean - true while fetching
  error,     // String - error message (null if successful)
  refetch,   // Function - manually trigger refetch
  retry,     // Alias for refetch
}
```

### How It Works
1. When component mounts or dependencies change, it calls the `apiCall` function
2. Sets `loading = true` while fetching
3. If successful, sets `data` and `error = null`
4. If error, sets `error` message and `data = null`
5. Call `refetch()` to manually retry

---

## ErrorBoundary Component

### Purpose
Catches render errors and displays a user-friendly fallback UI instead of a blank screen.

### Usage

#### Wrap at App Level (in App.js)
```javascript
import ErrorBoundary from './components/ErrorBoundary';

function AppContent() {
  return (
    <ErrorBoundary>
      <StatusBar ... />
      <RootNavigator />
    </ErrorBoundary>
  );
}
```

#### Wrap Individual Screens
```javascript
import ErrorBoundary from '../components/ErrorBoundary';

export default function MyScreen() {
  return (
    <ErrorBoundary>
      <SafeAreaView>
        {/* Your screen content */}
      </SafeAreaView>
    </ErrorBoundary>
  );
}
```

### What It Catches
- Render errors in components
- Errors in event handlers (if wrapped)
- Errors in lifecycle methods

### What It Doesn't Catch
- Async operations (use `.catch()` or `try/catch`)
- Event handler errors (need manual try/catch)
- Server-side rendering errors

### Features
- Beautiful error UI with themed colors
- "Try Again" button to reset
- In development mode: shows error stack trace
- In production: shows user-friendly message

---

## Migration Guide: Old → New Pattern

### Before (Old Pattern)
```javascript
const [data, setData] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState('');
const [refreshing, setRefreshing] = useState(false);

const loadData = async () => {
  setError('');
  try {
    const points = await restaurantAPI.getAll(state?.userToken);
    setData(points || []);
  } catch (err) {
    setError(err?.message || 'Failed');
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

useEffect(() => {
  loadData();
}, []);

const onRefresh = () => {
  setRefreshing(true);
  loadData();
};
```

### After (New Pattern - 50% less code!)
```javascript
const [refreshing, setRefreshing] = useState(false);

const { data, loading, error, refetch } = useApi(
  () => restaurantAPI.getAll(state?.userToken),
  [state?.userToken]
);

const onRefresh = async () => {
  setRefreshing(true);
  await refetch();
  setRefreshing(false);
};
```

---

## Best Practices

✅ **DO:**
- Use `useApi()` for all public API calls
- Handle errors with `EmptyState` component
- Use `refetch()` for manual retry
- Pass dependencies array to trigger refetch when deps change

❌ **DON'T:**
- Mix old state management with `useApi()`
- Call `refetch()` without checking `loading` first
- Ignore error state in UI
- Use ErrorBoundary for async errors (use try/catch instead)

---

## Examples in Codebase
- `MainScreen.js` - Basic usage
- `FavoritesScreen.js` - Conditional API calls
- `LeaderboardScreen.js` - With refresh control
- `App.js` - ErrorBoundary at root level
