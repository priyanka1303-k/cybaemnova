// Haversine distance in meters
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function withinGeofence(
  lat: number, lng: number,
  fenceLat: number | null | undefined, fenceLng: number | null | undefined,
  radiusM: number | null | undefined,
): { ok: boolean; distance: number | null } {
  if (fenceLat == null || fenceLng == null) return { ok: true, distance: null };
  const d = distanceMeters(lat, lng, fenceLat, fenceLng);
  return { ok: d <= (radiusM ?? 200), distance: Math.round(d) };
}
