import credits from '../../public/images/preview/credits.json';

// Used only for the explicitly enabled local catalog preview and photo attribution.
export const CATALOG_REFERENCE_PHOTOS = Object.fromEntries(credits.map((photo) => [photo.productSlug, photo]));
