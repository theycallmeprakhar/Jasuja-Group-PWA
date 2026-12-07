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
 * Resolves a property's stored `imageKey` into a displayable image URL.
 * Returns empty string when no custom image or legacy preset key is present
 * so `PropertyImage` renders a clean placeholder instead of a hardcoded photo.
 */
export function resolvePropertyImageSrc(imageKey?: string | null): string {
  const value = imageKey?.trim();
  if (!value) return '';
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
