export type AdPlatform =
  | 'google_ads'
  | 'meta'
  | 'linkedin'
  | 'microsoft'
  | 'x'
  | 'tiktok'
  | 'youtube';

export const PLATFORMS: {
  id: AdPlatform;
  label: string;
  short: string;
  color: string;
  available: boolean;
}[] = [
  { id: 'google_ads', label: 'Google Ads', short: 'Google', color: '#4285F4', available: true },
  { id: 'meta', label: 'Meta Ads', short: 'Meta', color: '#1877F2', available: false },
  { id: 'linkedin', label: 'LinkedIn Ads', short: 'LinkedIn', color: '#0A66C2', available: false },
  { id: 'microsoft', label: 'Microsoft Ads', short: 'Microsoft', color: '#00A4EF', available: false },
  { id: 'x', label: 'X Ads', short: 'X', color: '#111111', available: false },
  { id: 'tiktok', label: 'TikTok Ads', short: 'TikTok', color: '#FF0050', available: false },
  { id: 'youtube', label: 'YouTube Ads', short: 'YouTube', color: '#FF0000', available: false },
];

export const platformLabel = (p: string) =>
  PLATFORMS.find((x) => x.id === p)?.label || p;
