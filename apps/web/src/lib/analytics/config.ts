/**
 * Tracking IDs, read on the server at request time. Until at least one is set
 * the whole feature is off: no banner, no footer link, no requests.
 *
 * Don't set them in production before the new Privacy Policy (which names these
 * tools) is published.
 */
export type TrackingIds = { ga4: string | null; metaPixel: string | null; linkedin: string | null };

/** A malformed ID counts as missing: it would only send data nowhere. */
function id(value: string | undefined, shape: RegExp): string | null {
  const trimmed = value?.trim() ?? "";
  return shape.test(trimmed) ? trimmed : null;
}

export function trackingIds(env: Record<string, string | undefined> = process.env): TrackingIds {
  return {
    ga4: id(env.GA4_MEASUREMENT_ID, /^G-[A-Z0-9]{4,20}$/),
    metaPixel: id(env.META_PIXEL_ID, /^\d{5,20}$/),
    linkedin: id(env.LINKEDIN_PARTNER_ID, /^\d{3,15}$/)
  };
}

export function trackingConfigured(ids: TrackingIds): boolean {
  return Boolean(ids.ga4 || ids.metaPixel || ids.linkedin);
}
