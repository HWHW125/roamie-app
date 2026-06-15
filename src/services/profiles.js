import { requireSupabase } from "../lib/supabase.js";

export async function getProfile(userId) {
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").select("*").eq("id", userId).maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveProfile(userId, updates) {
  const client = requireSupabase();
  const { data: updatedProfile, error: updateError } = await client
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select()
    .maybeSingle();

  if (updateError) throw updateError;
  if (updatedProfile) return updatedProfile;

  const { data: insertedProfile, error: insertError } = await client
    .from("profiles")
    .insert({ id: userId, ...updates })
    .select()
    .single();

  if (insertError) throw insertError;
  return insertedProfile;
}
