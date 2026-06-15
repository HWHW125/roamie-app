import { requireSupabase } from "../lib/supabase.js";

const tripSelect = "*, moments(id, place_name, happened_at, moment_photos(id, storage_path, sort_order))";

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(`${value}T00:00:00`)
  );
}

export function mapTrip(row) {
  const moments = [...(row.moments ?? [])].sort(
    (left, right) => new Date(left.happened_at) - new Date(right.happened_at)
  );
  const photos = moments.flatMap((moment) =>
    [...(moment.moment_photos ?? [])]
      .sort((left, right) => left.sort_order - right.sort_order)
      .map((photo) => ({ ...photo, momentId: moment.id }))
  );
  const places = new Set(moments.map((moment) => moment.place_name?.trim()).filter(Boolean));

  return {
    ...row,
    moments: moments.length,
    places: places.size,
    photos: photos.length,
    coverPhoto: photos[0] ?? null,
    startDate: row.start_date,
    endDate: row.end_date,
    coverStyle: row.cover_style,
    coverPath: row.cover_path,
    statusValue: row.status,
    status: row.status.charAt(0).toUpperCase() + row.status.slice(1),
    date: `${formatDate(row.start_date)} - ${formatDate(row.end_date)}`,
    distance: `${Number(row.distance_km ?? 0).toFixed(1)} km`,
  };
}

export async function listTrips(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("trips")
    .select(tripSelect)
    .eq("user_id", userId)
    .order("start_date", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapTrip);
}

export async function createTrip(userId, input) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("trips")
    .insert({
      user_id: userId,
      name: input.name,
      city: input.city,
      country: input.country ?? "",
      start_date: input.startDate,
      end_date: input.endDate,
      status: input.status ?? "ongoing",
      mood: input.mood || null,
      tags: input.tags ?? [],
      cover_style: input.coverStyle ?? "Postcard",
    })
    .select(tripSelect)
    .single();

  if (error) throw error;
  return mapTrip(data);
}

export async function updateTrip(tripId, updates) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("trips")
    .update(updates)
    .eq("id", tripId)
    .select(tripSelect)
    .single();

  if (error) throw error;
  return mapTrip(data);
}

export async function deleteTrip(tripId) {
  const client = requireSupabase();
  const { error } = await client.from("trips").delete().eq("id", tripId);

  if (error) throw error;
}
