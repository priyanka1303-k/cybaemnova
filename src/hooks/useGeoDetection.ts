import { useState, useEffect, useCallback } from 'react';

interface GeoResult {
  country_code: string;
  country_name: string;
  detected: boolean;
}

const CACHE_KEY = 'geo_detected_country';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export const useGeoDetection = () => {
  const [geo, setGeo] = useState<GeoResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const detect = async () => {
      // Check cache first
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Date.now() - parsed.timestamp < CACHE_DURATION) {
            setGeo({ country_code: parsed.country_code, country_name: parsed.country_name, detected: true });
            setLoading(false);
            return;
          }
        } catch {}
      }

      try {
        const res = await fetch('http://ip-api.com/json/?fields=countryCode,country', {
          signal: AbortSignal.timeout(3000),
        });
        if (res.ok) {
          const data = await res.json();
          const result = {
            country_code: data.countryCode || 'US',
            country_name: data.country || 'United States',
            detected: true,
          };
          setGeo(result);
          localStorage.setItem(CACHE_KEY, JSON.stringify({
            ...result, timestamp: Date.now(),
          }));
        } else {
          setGeo({ country_code: 'US', country_name: 'United States', detected: false });
        }
      } catch {
        setGeo({ country_code: 'US', country_name: 'United States', detected: false });
      }
      setLoading(false);
    };

    detect();
  }, []);

  const clearCache = useCallback(() => {
    localStorage.removeItem(CACHE_KEY);
  }, []);

  return { geo, loading, clearCache };
};
