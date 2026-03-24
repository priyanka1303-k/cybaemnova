import { useState, useCallback } from 'react';
import { toast } from 'sonner';

interface GPSCoordinates {
  lat: number;
  lng: number;
  accuracy: number;
}

export const useGPSLocation = () => {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GPSCoordinates | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getCurrentLocation = useCallback((): Promise<GPSCoordinates> => {
    return new Promise((resolve, reject) => {
      setLoading(true);
      setError(null);

      if (!navigator.geolocation) {
        const err = 'Geolocation is not supported by your browser';
        setError(err);
        setLoading(false);
        toast.error(err);
        reject(new Error(err));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: GPSCoordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setLocation(coords);
          setLoading(false);
          resolve(coords);
        },
        (err) => {
          let message = 'Unable to get location';
          switch (err.code) {
            case err.PERMISSION_DENIED:
              message = 'Location permission denied. Please enable GPS.';
              break;
            case err.POSITION_UNAVAILABLE:
              message = 'Location information unavailable';
              break;
            case err.TIMEOUT:
              message = 'Location request timed out';
              break;
          }
          setError(message);
          setLoading(false);
          toast.error(message);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  /** Calculate distance between two GPS points in km (Haversine) */
  const calculateDistance = useCallback(
    (lat1: number, lng1: number, lat2: number, lng2: number): number => {
      const R = 6371;
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLng = ((lng2 - lng1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return Math.round(R * c * 100) / 100;
    },
    []
  );

  return { getCurrentLocation, calculateDistance, location, loading, error };
};
