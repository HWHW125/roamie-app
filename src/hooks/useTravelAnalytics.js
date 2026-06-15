import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase.js";
import { getTravelAnalytics } from "../services/analytics.js";

const emptyAnalytics = {
  cities: 0,
  trips: 0,
  moments: 0,
  photos: 0,
  places: 0,
  travelDays: 0,
  distanceKm: 0,
  favoriteMood: "Free",
  tripDetails: [],
  cityDetails: [],
  momentDetails: [],
  photoDetails: [],
  placeDetails: [],
  stamps: [],
};

export function useTravelAnalytics(userId) {
  const [analytics, setAnalytics] = useState(emptyAnalytics);
  const [loading, setLoading] = useState(Boolean(userId && isSupabaseConfigured));
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!userId || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setAnalytics(await getTravelAnalytics(userId));
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { analytics, loading, error, refresh };
}
