import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase.js";
import { getProfile, saveProfile } from "../services/profiles.js";
import {
  createSignedImageUrl,
  removeStoredFiles,
  storageBuckets,
  uploadAvatar,
} from "../services/storage.js";

export function useProfile(userId) {
  const [profile, setProfile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState("");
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
      const nextProfile = await getProfile(userId);
      setProfile(nextProfile);
      setAvatarUrl(
        nextProfile?.avatar_path
          ? await createSignedImageUrl(storageBuckets.avatars, nextProfile.avatar_path)
          : ""
      );
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function updateProfile(updates) {
    const nextProfile = await saveProfile(userId, updates);
    setProfile(nextProfile);
    return nextProfile;
  }

  async function updateAvatar(file) {
    const previousAvatarUrl = avatarUrl;
    const previousAvatarPath = profile?.avatar_path;
    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);

    let avatarPath = "";

    try {
      avatarPath = await uploadAvatar(userId, file);
      const nextProfile = await updateProfile({ avatar_path: avatarPath });
      const signedUrl = await createSignedImageUrl(storageBuckets.avatars, avatarPath);
      setAvatarUrl(signedUrl);

      if (previousAvatarPath && previousAvatarPath !== avatarPath) {
        removeStoredFiles(storageBuckets.avatars, [previousAvatarPath]).catch((cleanupError) => {
          console.warn("Unable to remove the previous avatar", cleanupError);
        });
      }

      return nextProfile;
    } catch (error) {
      setAvatarUrl(previousAvatarUrl);

      if (avatarPath) {
        removeStoredFiles(storageBuckets.avatars, [avatarPath]).catch(() => {});
      }

      throw error;
    } finally {
      URL.revokeObjectURL(previewUrl);
    }
  }

  return {
    profile,
    avatarUrl,
    loading,
    error,
    refresh,
    updateProfile,
    updateAvatar,
  };
}
