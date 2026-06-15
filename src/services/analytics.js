import { requireSupabase } from "../lib/supabase.js";

function inclusiveDays(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

function mostFrequent(values) {
  const counts = new Map();

  for (const value of values.filter(Boolean)) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return Array.from(counts.entries()).sort((left, right) => right[1] - left[1])[0]?.[0] ?? "Free";
}

export async function getTravelAnalytics(userId) {
  const client = requireSupabase();
  const [tripsResult, momentsResult] = await Promise.all([
    client
      .from("trips")
      .select("id, name, city, country, start_date, end_date, status, mood, distance_km")
      .eq("user_id", userId),
    client
      .from("moments")
      .select(
        "id, trip_id, place_name, note, mood, weather, happened_at, moment_photos(id, storage_path, sort_order), trips(name, city)"
      )
      .eq("user_id", userId)
      .order("happened_at", { ascending: false }),
  ]);

  if (tripsResult.error) throw tripsResult.error;
  if (momentsResult.error) throw momentsResult.error;

  const trips = tripsResult.data ?? [];
  const moments = momentsResult.data ?? [];
  const photos = moments.flatMap((moment) =>
    (moment.moment_photos ?? []).map((photo) => ({
      id: photo.id,
      storagePath: photo.storage_path,
      sortOrder: photo.sort_order,
      momentId: moment.id,
      place: moment.place_name,
      happenedAt: moment.happened_at,
      tripName: moment.trips?.name ?? "",
      city: moment.trips?.city ?? "",
    }))
  );
  const cities = new Set(trips.map((trip) => trip.city).filter(Boolean));
  const places = new Set(moments.map((moment) => moment.place_name).filter(Boolean));
  const completedTrips = trips.filter((trip) => trip.status === "finished");
  const tripCountsByCity = new Map();
  const cityDetailsByName = new Map();
  const placeDetailsByName = new Map();

  for (const trip of completedTrips) {
    if (!trip.city) continue;
    tripCountsByCity.set(trip.city, (tripCountsByCity.get(trip.city) ?? 0) + 1);
  }

  for (const trip of trips) {
    if (!trip.city) continue;

    const detail = cityDetailsByName.get(trip.city) ?? {
      city: trip.city,
      country: trip.country ?? "",
      tripCount: 0,
      latestDate: trip.start_date,
      trips: [],
    };

    detail.tripCount += 1;
    if (trip.start_date > detail.latestDate) detail.latestDate = trip.start_date;
    detail.trips.push({
      id: trip.id,
      name: trip.name,
      startDate: trip.start_date,
      endDate: trip.end_date,
      status: trip.status,
    });
    cityDetailsByName.set(trip.city, detail);
  }

  for (const moment of moments) {
    if (!moment.place_name) continue;

    const detail = placeDetailsByName.get(moment.place_name) ?? {
      place: moment.place_name,
      city: moment.trips?.city ?? "",
      visitCount: 0,
      photoCount: 0,
      latestDate: moment.happened_at,
      moods: [],
    };

    detail.visitCount += 1;
    detail.photoCount += moment.moment_photos?.length ?? 0;
    if (moment.happened_at > detail.latestDate) detail.latestDate = moment.happened_at;
    if (moment.mood && !detail.moods.includes(moment.mood)) detail.moods.push(moment.mood);
    placeDetailsByName.set(moment.place_name, detail);
  }

  return {
    cities: cities.size,
    trips: trips.length,
    moments: moments.length,
    photos: photos.length,
    places: places.size,
    travelDays: trips.reduce((total, trip) => total + inclusiveDays(trip.start_date, trip.end_date), 0),
    distanceKm: trips.reduce((total, trip) => total + Number(trip.distance_km ?? 0), 0),
    favoriteMood: mostFrequent([...trips.map((trip) => trip.mood), ...moments.map((moment) => moment.mood)]),
    tripDetails: [...trips]
      .sort((left, right) => right.start_date.localeCompare(left.start_date))
      .map((trip) => ({
        id: trip.id,
        name: trip.name,
        city: trip.city,
        country: trip.country ?? "",
        startDate: trip.start_date,
        endDate: trip.end_date,
        status: trip.status,
        mood: trip.mood ?? "",
        days: inclusiveDays(trip.start_date, trip.end_date),
      })),
    cityDetails: Array.from(cityDetailsByName.values()).sort((left, right) =>
      right.latestDate.localeCompare(left.latestDate)
    ),
    momentDetails: moments.map((moment) => ({
      id: moment.id,
      place: moment.place_name || "Unnamed place",
      note: moment.note ?? "",
      mood: moment.mood ?? "",
      weather: moment.weather ?? "",
      happenedAt: moment.happened_at,
      tripName: moment.trips?.name ?? "",
      city: moment.trips?.city ?? "",
      photoCount: moment.moment_photos?.length ?? 0,
    })),
    photoDetails: photos.sort(
      (left, right) => right.happenedAt.localeCompare(left.happenedAt) || left.sortOrder - right.sortOrder
    ),
    placeDetails: Array.from(placeDetailsByName.values()).sort((left, right) =>
      right.latestDate.localeCompare(left.latestDate)
    ),
    stamps: Array.from(tripCountsByCity, ([city, count]) => ({
      city,
      count,
      mood: mostFrequent(completedTrips.filter((trip) => trip.city === city).map((trip) => trip.mood)),
    })),
  };
}
