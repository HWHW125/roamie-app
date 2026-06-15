import { useCallback, useEffect, useState } from "react";
import { isSupabaseConfigured } from "../lib/supabase.js";
import {
  addMomentPhoto,
  createMoment as createMomentRequest,
  deleteMoment as deleteMomentRequest,
  deleteMomentPhotos,
  listMoments,
  updateMoment as updateMomentRequest,
} from "../services/moments.js";
import { removeStoredFiles, storageBuckets, uploadMomentPhoto } from "../services/storage.js";

export function useMoments(userId, tripId) {
  const [moments, setMoments] = useState([]);
  const [loading, setLoading] = useState(Boolean(userId && tripId && isSupabaseConfigured));
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!userId || !tripId || !isSupabaseConfigured) {
      setMoments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      setMoments(await listMoments(tripId));
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, [tripId, userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function createMoment(input, files = []) {
    const moment = await createMomentRequest(userId, tripId, input);
    const uploadedPaths = [];

    try {
      for (const [index, file] of files.entries()) {
        const storagePath = await uploadMomentPhoto({
          userId,
          tripId,
          momentId: moment.id,
          file,
        });
        uploadedPaths.push(storagePath);
        await addMomentPhoto(userId, moment.id, storagePath, index);
      }
    } catch (error) {
      await removeStoredFiles(storageBuckets.momentPhotos, uploadedPaths);
      await deleteMomentRequest(moment.id);
      throw error;
    }

    await refresh();
    return moment;
  }

  async function updateMoment(momentId, updates) {
    const moment = await updateMomentRequest(momentId, updates);
    setMoments((current) => current.map((item) => (item.id === momentId ? moment : item)));
    return moment;
  }

  async function addPhotos(momentId, files) {
    if (!files.length) return;

    const moment = moments.find((item) => item.id === momentId);
    if (!moment) throw new Error("This route location could not be found.");

    const startOrder = moment.moment_photos?.length ?? 0;
    const uploadedPaths = [];
    const photoIds = [];

    try {
      for (const [index, file] of files.entries()) {
        const storagePath = await uploadMomentPhoto({
          userId,
          tripId,
          momentId,
          file,
        });
        uploadedPaths.push(storagePath);
        const photo = await addMomentPhoto(userId, momentId, storagePath, startOrder + index);
        photoIds.push(photo.id);
      }
    } catch (error) {
      await Promise.allSettled([
        deleteMomentPhotos(photoIds),
        removeStoredFiles(storageBuckets.momentPhotos, uploadedPaths),
      ]);
      throw error;
    }

    await refresh();
  }

  async function deleteMoment(momentId) {
    const moment = moments.find((item) => item.id === momentId);
    const paths = moment?.moment_photos?.map((photo) => photo.storage_path) ?? [];
    await deleteMomentRequest(momentId);
    await removeStoredFiles(storageBuckets.momentPhotos, paths);
    setMoments((current) => current.filter((item) => item.id !== momentId));
  }

  return { moments, loading, error, refresh, createMoment, updateMoment, addPhotos, deleteMoment };
}
