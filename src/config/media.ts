import sahyadriImg from '../assets/images/property_sahyadri_crest_1794661871235.jpg';
import kothrudImg from '../assets/images/property_kothrud_enclave_1794661871994.jpg';
import banerImg from '../assets/images/property_baner_courtyard_1794661873224.jpg';
import interiorImg from '../assets/images/interior_apartment_living_1794661872997.jpg';

export const PROPERTY_MEDIA: Record<
  string,
  { src: string; alt: string; caption: string }
> = {
  sahyadri: {
    src: sahyadriImg,
    alt: 'Jasuja Crest residential building with travertine podium, teak louvers, and glass balconies',
    caption: 'Jasuja Crest · Prabhat Road, Pune',
  },
  kothrud: {
    src: kothrudImg,
    alt: 'Jasuja Plaza mixed-use tower with ground-level retail arcade and upper residences',
    caption: 'Jasuja Plaza · Paud Road, Pune',
  },
  baner: {
    src: banerImg,
    alt: 'Jasuja Courtyard commercial & workspace complex with landscaped terrace decks',
    caption: 'Jasuja Courtyard · Baner-Balewadi Link, Pune',
  },
  interior: {
    src: interiorImg,
    alt: 'Sunlit modern apartment living room with balcony doors and travertine flooring',
    caption: 'Jasuja Group · Interior Preview',
  },
};

/**
 * Parses a property's stored `imageKey` (JSON array string, single URL/data URI,
 * or legacy preset key) into an ordered list of displayable image URLs.
 */
export function parsePropertyImages(imageKey?: string | null): string[] {
  const value = imageKey?.trim();
  if (!value) return [];
  if (value.startsWith('[')) {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => resolveSingleImage(item))
          .filter(Boolean);
      }
    } catch {
      return [];
    }
  }
  const single = resolveSingleImage(value);
  return single ? [single] : [];
}

export function serializePropertyImages(images: string[]): string | null {
  const cleaned = images.map((item) => item.trim()).filter(Boolean);
  if (cleaned.length === 0) return null;
  if (cleaned.length === 1) return cleaned[0];
  return JSON.stringify(cleaned);
}

function resolveSingleImage(value: string): string {
  if (
    value.startsWith('data:image/') ||
    value.startsWith('/api/') ||
    value.startsWith('http://') ||
    value.startsWith('https://')
  ) {
    return value;
  }
  return PROPERTY_MEDIA[value]?.src ?? '';
}

/**
 * Resolves a property's stored `imageKey` into its primary displayable image URL.
 */
export function resolvePropertyImageSrc(imageKey?: string | null): string {
  return parsePropertyImages(imageKey)[0] ?? '';
}
