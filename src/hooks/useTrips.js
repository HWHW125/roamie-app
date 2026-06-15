import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase.js";
import {
  createTrip as createTripRequest,
  deleteTrip as deleteTripRequest,
  listTrips,
  updateTrip as updateTripRequest,
} from "../services/trips.js";

export function useTrips(userId) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(Boolean(userId && isSupabaseConfigured));
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!userId || !isSupabaseConfigured) {
      setTrips([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setTrips(await listTrips(userId));
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function createTrip(input) {
    const trip = await createTripRequest(userId, input);
    setTrips((current) => [trip, ...current]);
    return trip;
  }

  async function updateTrip(tripId, updates) {
    const trip = await updateTripRequest(tripId, updates);
    setTrips((current) => current.map((item) => (item.id === tripId ? trip : item)));
    return trip;
  }

  async function deleteTrip(tripId) {
    await deleteTripRequest(tripId);
    setTrips((current) => current.filter((item) => item.id !== tripId));
  }

  return { trips, loading, error, refresh, createTrip, updateTrip, deleteTrip };
}
