import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for handling API calls with loading, error, and retry logic
 * @param {Function} apiCall - Async function to call (e.g., restaurantAPI.getAll)
 * @param {Array} dependencies - Dependency array (e.g., [token, userId])
 * @returns {Object} { data, loading, error, retry, refetch }
 */
export const useApi = (apiCall, dependencies = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiCall();
      setData(result);
    } catch (err) {
      setError(err?.message || 'An error occurred');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [apiCall]);

  useEffect(() => {
    fetchData();
  }, dependencies);

  const retry = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const refetch = retry; // Alias for consistency

  return {
    data,
    loading,
    error,
    retry,
    refetch,
  };
};
