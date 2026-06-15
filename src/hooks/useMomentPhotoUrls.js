import { useEffect, useState } from "react";
import { createSignedImageUrl, storageBuckets } from "../services/storage.js";

const emptyPhotos = [];

export function useMomentPhotoUrls(photos = emptyPhotos) {
  const [urls, setUrls] = useState([]);

  useEffect(() => {
    let active = true;
    setUrls([]);

    Promise.all(photos.map((photo) => createSignedImageUrl(storageBuckets.momentPhotos, photo.storage_path)))
      .then((nextUrls) => {
        if (active) setUrls(nextUrls);
      })
      .catch(() => {
        if (active) setUrls([]);
      });

    return () => {
      active = false;
    };
  }, [photos]);

  return urls;
}
