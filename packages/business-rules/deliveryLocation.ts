import type { OrderDeliveryDetails, OrderDeliveryLocation } from '../shared-types/domain';

export interface DeliveryLocationSource {
  address?: string;
  deliveryDetails?: OrderDeliveryDetails;
  deliveryLocation?: OrderDeliveryLocation;
}

export interface FormattedDeliveryAddressParts {
  streetLine: string;
  complement: string;
  neighborhood: string;
  cityState: string;
  zipCode: string;
  landmark: string;
  mapQueryAddress: string;
  full: string;
  hasAddress: boolean;
}

function cleanPart(value?: string): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function hasValidDeliveryCoordinates(
  location?: OrderDeliveryLocation | null
): location is OrderDeliveryLocation {
  if (!location || typeof location !== 'object') return false;
  const { lat, lng, accuracy } = location;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    return false;
  }
  if (typeof lng !== 'number' || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return false;
  }
  if (
    accuracy !== undefined &&
    (typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy < 0)
  ) {
    return false;
  }
  return true;
}

export function formatDeliveryAddressParts(
  source: Pick<DeliveryLocationSource, 'address' | 'deliveryDetails'>
): FormattedDeliveryAddressParts {
  const details = source.deliveryDetails;
  const street = cleanPart(details?.street);
  const number = cleanPart(details?.number);
  const complement = cleanPart(details?.complement);
  const neighborhood = cleanPart(details?.neighborhood);
  const city = cleanPart(details?.city);
  const state = cleanPart(details?.state).toUpperCase();
  const zipCode = cleanPart(details?.zipCode);
  const landmark = cleanPart(details?.landmark);
  const rawAddress = cleanPart(source.address);

  const streetLine = [street, number].filter(Boolean).join(', ');
  const cityState = [city, state].filter(Boolean).join('/');
  const hasStructuredFields = Boolean(
    streetLine || complement || neighborhood || cityState || zipCode || landmark
  );

  if (!hasStructuredFields) {
    return {
      streetLine: rawAddress,
      complement: '',
      neighborhood: '',
      cityState: '',
      zipCode: '',
      landmark: '',
      mapQueryAddress: rawAddress,
      full: rawAddress,
      hasAddress: Boolean(rawAddress),
    };
  }

  const zipFormatted = zipCode ? (zipCode.toUpperCase().startsWith('CEP') ? zipCode : `CEP ${zipCode}`) : '';

  const addressCoreParts = [
    streetLine,
    complement,
    neighborhood,
    cityState,
    zipFormatted,
  ].filter(Boolean);

  const mapQueryParts = [
    streetLine,
    neighborhood,
    cityState,
    zipCode,
  ].filter(Boolean);

  const baseFull = addressCoreParts.join(' - ');
  const full = landmark
    ? baseFull
      ? `${baseFull} (Ref.: ${landmark})`
      : `Ref.: ${landmark}`
    : baseFull;

  return {
    streetLine,
    complement,
    neighborhood,
    cityState,
    zipCode,
    landmark,
    mapQueryAddress: mapQueryParts.join(', ') || rawAddress,
    full: full || rawAddress,
    hasAddress: Boolean(full || rawAddress),
  };
}

export function formatDeliveryAddress(
  source: Pick<DeliveryLocationSource, 'address' | 'deliveryDetails'>
): string {
  return formatDeliveryAddressParts(source).full;
}

function resolveMapQuery(source: DeliveryLocationSource): string | null {
  if (hasValidDeliveryCoordinates(source.deliveryLocation)) {
    return `${source.deliveryLocation.lat.toFixed(6)},${source.deliveryLocation.lng.toFixed(6)}`;
  }
  const parts = formatDeliveryAddressParts(source);
  const query = parts.mapQueryAddress || parts.full;
  return query ? query : null;
}

export function buildMapsSearchUrl(source: DeliveryLocationSource): string | null {
  const query = resolveMapQuery(source);
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildMapsEmbedUrl(source: DeliveryLocationSource): string | null {
  const query = resolveMapQuery(source);
  if (!query) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

export function buildWazeUrl(source: DeliveryLocationSource): string | null {
  const query = resolveMapQuery(source);
  if (!query) return null;
  return `https://waze.com/ul?q=${encodeURIComponent(query)}&navigate=yes`;
}

export function buildCustomerTelUrl(phone?: string): string | null {
  const raw = cleanPart(phone);
  if (!raw) return null;
  const hasPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `tel:${hasPlus ? `+${digits}` : digits}`;
}
