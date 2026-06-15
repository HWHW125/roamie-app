import { requireSupabase } from "../lib/supabase.js";

function normalizeMoment(moment) {
  return {
    ...moment,
    moment_photos: [...(moment.moment_photos ?? [])].sort(
      (left, right) => left.sort_order - right.sort_order
    ),
  };
}

export async function listMoments(tripId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("moments")
    .select("*, moment_photos(*)")
    .eq("trip_id", tripId)
    .order("happened_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(normalizeMoment);
}

export async function createMoment(userId, tripId, input) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("moments")
    .insert({
      user_id: userId,
      trip_id: tripId,
      place_name: input.placeName ?? "",
      note: input.note ?? "",
      mood: input.mood || null,
      weather: input.weather || null,
      happened_at: input.happenedAt ?? new Date().toISOString(),
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      tags: input.tags ?? [],
    })
    .select("*, moment_photos(*)")
    .single();

  if (error) throw error;
  return normalizeMoment(data);
}

export async function updateMoment(momentId, updates) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("moments")
    .update(updates)
    .eq("id", momentId)
    .select("*, moment_photos(*)")
    .single();

  if (error) throw error;
  return normalizeMoment(data);
}

export async function deleteMoment(momentId) {
  const client = requireSupabase();
  const { error } = await client.from("moments").delete().eq("id", momentId);

  if (error) throw error;
}

export async function addMomentPhoto(userId, momentId, storagePath, sortOrder) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("moment_photos")
    .insert({
      user_id: userId,
      moment_id: momentId,
      storage_path: storagePath,
      sort_order: sortOrder,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteMomentPhotos(photoIds) {
  if (!photoIds.length) return;

  const client = requireSupabase();
  const { error } = await client.from("moment_photos").delete().in("id", photoIds);

  if (error) throw error;
}
