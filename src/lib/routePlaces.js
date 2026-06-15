function routePlaceKey(stop) {
  const place = stop.place?.trim();

  if (place && place.toLowerCase() !== "unnamed place") return place.toLowerCase();

  if (Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude)) {
    return `${Number(stop.latitude).toFixed(4)},${Number(stop.longitude).toFixed(4)}`;
  }

  return stop.id;
}

const fallbackRoutePositions = [
  [18, 66],
  [34, 28],
  [53, 49],
  [76, 23],
  [82, 63],
  [62, 75],
  [39, 68],
  [20, 43],
];

export function buildRoutePoints(moments) {
  const candidates = moments.filter(
    (moment) =>
      (moment.place && moment.place.toLowerCase() !== "unnamed place") ||
      (Number.isFinite(moment.latitude) && Number.isFinite(moment.longitude))
  );
  const locatedMoments = candidates.filter(
    (moment) => Number.isFinite(moment.latitude) && Number.isFinite(moment.longitude)
  );
  const latitudes = locatedMoments.map((moment) => moment.latitude);
  const longitudes = locatedMoments.map((moment) => moment.longitude);
  const minLatitude = latitudes.length ? Math.min(...latitudes) : 0;
  const maxLatitude = latitudes.length ? Math.max(...latitudes) : 0;
  const minLongitude = longitudes.length ? Math.min(...longitudes) : 0;
  const maxLongitude = longitudes.length ? Math.max(...longitudes) : 0;

  return candidates.map((moment, index) => {
    const hasCoordinates = Number.isFinite(moment.latitude) && Number.isFinite(moment.longitude);
    const [fallbackX, fallbackY] = fallbackRoutePositions[index % fallbackRoutePositions.length];

    return {
      ...moment,
      hasCoordinates,
      x: hasCoordinates
        ? minLongitude === maxLongitude
          ? fallbackX
          : 16 + ((moment.longitude - minLongitude) / (maxLongitude - minLongitude)) * 68
        : fallbackX,
      y: hasCoordinates
        ? minLatitude === maxLatitude
          ? fallbackY
          : 18 + ((maxLatitude - moment.latitude) / (maxLatitude - minLatitude)) * 52
        : fallbackY,
    };
  });
}

export function buildVisitedPlaces(stops, selectedDate = "") {
  const grouped = new Map();
  const datedStops = selectedDate
    ? stops.filter((stop) => stop.happened_at?.slice(0, 10) === selectedDate)
    : stops;

  for (const stop of datedStops) {
    const key = routePlaceKey(stop);
    const place = grouped.get(key) ?? {
      id: stop.id,
      place: stop.place,
      records: [],
      xTotal: 0,
      yTotal: 0,
      latitudeTotal: 0,
      longitudeTotal: 0,
      coordinateCount: 0,
    };

    place.records.push(stop);
    place.xTotal += stop.x;
    place.yTotal += stop.y;
    if (Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude)) {
      place.latitudeTotal += stop.latitude;
      place.longitudeTotal += stop.longitude;
      place.coordinateCount += 1;
    }
    grouped.set(key, place);
  }

  return Array.from(grouped.values())
    .map((place) => {
      const chronologicalRecords = [...place.records].sort(
        (left, right) => new Date(left.happened_at) - new Date(right.happened_at)
      );
      const latestRecord = chronologicalRecords.at(-1);
      const photos = chronologicalRecords.flatMap((record) => record.moment_photos ?? []);
      const moods = Array.from(new Set(chronologicalRecords.map((record) => record.mood).filter(Boolean)));

      return {
        ...latestRecord,
        id: place.id,
        place: place.place,
        records: [...chronologicalRecords].reverse(),
        visits: chronologicalRecords.length,
        photos: photos.length,
        moment_photos: photos,
        moods,
        firstVisitedAt: chronologicalRecords[0].happened_at,
        latestVisitedAt: latestRecord.happened_at,
        x: place.xTotal / chronologicalRecords.length,
        y: place.yTotal / chronologicalRecords.length,
        latitude: place.coordinateCount ? place.latitudeTotal / place.coordinateCount : null,
        longitude: place.coordinateCount ? place.longitudeTotal / place.coordinateCount : null,
        time: chronologicalRecords.length === 1 ? latestRecord.time : `${chronologicalRecords.length} visits`,
      };
    })
    .sort((left, right) => new Date(left.firstVisitedAt) - new Date(right.firstVisitedAt));
}
