export interface PlatformPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  category: string;
}

export const PLATFORM_PRESETS: PlatformPreset[] = [
  { id: 'instagram_square', label: 'Instagram Post (Square)', width: 1080, height: 1080, category: 'Instagram' },
  { id: 'instagram_portrait', label: 'Instagram Portrait', width: 1080, height: 1350, category: 'Instagram' },
  { id: 'instagram_story', label: 'Instagram / FB Story', width: 1080, height: 1920, category: 'Instagram' },
  { id: 'facebook_feed', label: 'Facebook Feed', width: 1200, height: 630, category: 'Facebook' },
  { id: 'facebook_ad', label: 'Facebook Ad', width: 1200, height: 628, category: 'Facebook' },
  { id: 'linkedin_post', label: 'LinkedIn Post', width: 1200, height: 627, category: 'LinkedIn' },
  { id: 'linkedin_banner', label: 'LinkedIn Banner', width: 1584, height: 396, category: 'LinkedIn' },
  { id: 'twitter_post', label: 'Twitter / X Post', width: 1600, height: 900, category: 'Twitter/X' },
  { id: 'whatsapp_status', label: 'WhatsApp Status', width: 1080, height: 1920, category: 'WhatsApp' },
  { id: 'whatsapp_square', label: 'WhatsApp Campaign', width: 1080, height: 1080, category: 'WhatsApp' },
  { id: 'youtube_thumb', label: 'YouTube Thumbnail', width: 1280, height: 720, category: 'YouTube' },
  { id: 'google_ad', label: 'Google Display Ad', width: 1200, height: 628, category: 'Google Ads' },
  { id: 'website_banner', label: 'Website Banner', width: 1920, height: 600, category: 'Website' },
  { id: 'email_header', label: 'Email Header', width: 1200, height: 400, category: 'Email' },
  { id: 'square_1024', label: 'Square 1024', width: 1024, height: 1024, category: 'Generic' },
];

export const ASSET_TYPES = [
  'Social Media Post',
  'Ad Creative',
  'Event Banner',
  'Product Poster',
  'Service Promotion',
  'Recruitment Poster',
  'Festival Greeting',
  'Customer Success Story',
  'Testimonial Design',
  'Offer Banner',
  'Lead Generation Creative',
  'Webinar Poster',
  'Corporate Announcement',
  'Product Launch',
  'Case Study Banner',
];

export const STYLE_OPTIONS = [
  'Modern & Minimal',
  'Bold & Vibrant',
  'Corporate Professional',
  'Playful & Fun',
  'Elegant Luxury',
  'Tech / Futuristic',
  'Hand-drawn / Illustrated',
  'Photographic Realistic',
  'Festive / Celebratory',
  'Editorial / Magazine',
];

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'mr', label: 'Marathi' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ar', label: 'Arabic' },
];

export const COPY_TYPES = [
  { id: 'caption', label: 'Social Caption' },
  { id: 'hashtags', label: 'Hashtags' },
  { id: 'ad_copy', label: 'Ad Copy' },
  { id: 'headline', label: 'Headlines' },
  { id: 'slogan', label: 'Slogans' },
  { id: 'cta', label: 'Call-to-Action' },
  { id: 'subject_line', label: 'Email Subject Lines' },
  { id: 'short_description', label: 'Short Description' },
  { id: 'long_description', label: 'Long Description' },
  { id: 'email_body', label: 'Email Body' },
  { id: 'landing_page', label: 'Landing Page Copy' },
];
