import type {
  BusinessHours,
  ClosedStoreBehavior,
  DeliveryDistanceTier,
  DeliveryNeighborhoodZone,
  DeliveryRulesConfig,
  OrderDeliveryLocation,
  OrderMethod,
  StoreSettings,
} from '../shared-types/domain';
import { INITIAL_HOURS } from '../shared-types/domain';
import { hasValidDeliveryCoordinates } from './deliveryLocation';

export const DEFAULT_DELIVERY_RULES: DeliveryRulesConfig = {
  feeMode: 'fixed',
  fixedFee: 7,
  freeShippingThreshold: 0,
  estimatedTimeMin: 30,
  estimatedTimeMax: 45,
  pickupEstimatedMinutes: 15,
  storeLat: undefined,
  storeLng: undefined,
  maxDistanceKm: 12,
  neighborhoods: [],
  distanceTiers: [
    { id: 'tier_3km', maxKm: 3, fee: 5, estimatedMinutes: 25 },
    { id: 'tier_6km', maxKm: 6, fee: 8, estimatedMinutes: 35 },
    { id: 'tier_10km', maxKm: 10, fee: 12, estimatedMinutes: 50 },
  ],
  allowUnlistedNeighborhood: true,
  closedBehavior: 'schedule',
  scheduleSlotIntervalMinutes: 30,
  scheduleAdvanceDays: 3,
};

export interface DeliveryQuoteResult {
  fee: number;
  baseFee: number;
  isFreeShipping: boolean;
  freeShippingThreshold: number;
  freeShippingRemaining: number | null;
  matchedZoneName?: string;
  distanceKm?: number;
  needsGpsForExactDistance: boolean;
  outOfArea: boolean;
  outOfAreaReason?: string;
  estimatedTimeLabel: string;
  minOrderValue: number;
  minOrderRemaining: number;
  meetsMinOrder: boolean;
}

export interface StoreOpenStatus {
  isOpen: boolean;
  closedBehavior: ClosedStoreBehavior;
  statusLabel: string;
  detailLabel: string;
  nextOpeningLabel: string | null;
  canOrderNow: boolean;
  requiresScheduling: boolean;
}

export interface ScheduleSlotOption {
  value: string;
  label: string;
  dayLabel: string;
  timeLabel: string;
}

const JS_DAY_TO_PT: string[] = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

function normalizeText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function parseTimeToMinutes(raw?: string): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function resolveDeliveryRules(
  settings?: Partial<StoreSettings> | null
): DeliveryRulesConfig {
  const raw = settings?.deliveryRules;
  const fixedFee = Number.isFinite(Number(raw?.fixedFee))
    ? Math.max(0, Number(raw!.fixedFee))
    : DEFAULT_DELIVERY_RULES.fixedFee;

  const freeShippingThreshold = Number.isFinite(Number(raw?.freeShippingThreshold))
    ? Math.max(0, Number(raw!.freeShippingThreshold))
    : DEFAULT_DELIVERY_RULES.freeShippingThreshold;

  const estimatedTimeMin = Number.isFinite(Number(raw?.estimatedTimeMin))
    ? Math.max(5, Math.round(Number(raw!.estimatedTimeMin)))
    : DEFAULT_DELIVERY_RULES.estimatedTimeMin;

  const estimatedTimeMax = Number.isFinite(Number(raw?.estimatedTimeMax))
    ? Math.max(estimatedTimeMin, Math.round(Number(raw!.estimatedTimeMax)))
    : Math.max(estimatedTimeMin, DEFAULT_DELIVERY_RULES.estimatedTimeMax);

  const pickupEstimatedMinutes = Number.isFinite(Number(raw?.pickupEstimatedMinutes))
    ? Math.max(5, Math.round(Number(raw!.pickupEstimatedMinutes)))
    : DEFAULT_DELIVERY_RULES.pickupEstimatedMinutes;

  const neighborhoods: DeliveryNeighborhoodZone[] = Array.isArray(raw?.neighborhoods)
    ? raw!.neighborhoods
        .filter((z) => z && typeof z.name === 'string' && z.name.trim().length > 0)
        .map((z) => ({
          id: z.id || `nb_${normalizeText(z.name)}`,
          name: z.name.trim(),
          fee: Math.max(0, Number(z.fee) || 0),
          estimatedMinutes:
            typeof z.estimatedMinutes === 'number' && z.estimatedMinutes > 0
              ? Math.round(z.estimatedMinutes)
              : undefined,
          active: z.active !== false,
        }))
    : [];

  const distanceTiers: DeliveryDistanceTier[] =
    Array.isArray(raw?.distanceTiers) && raw!.distanceTiers.length > 0
      ? raw!.distanceTiers
          .filter((t) => t && Number(t.maxKm) > 0)
          .map((t) => ({
            id: t.id || `tier_${t.maxKm}`,
            maxKm: Math.max(0.5, Number(t.maxKm)),
            fee: Math.max(0, Number(t.fee) || 0),
            estimatedMinutes:
              typeof t.estimatedMinutes === 'number' && t.estimatedMinutes > 0
                ? Math.round(t.estimatedMinutes)
                : undefined,
          }))
          .sort((a, b) => a.maxKm - b.maxKm)
      : DEFAULT_DELIVERY_RULES.distanceTiers;

  return {
    feeMode:
      raw?.feeMode === 'neighborhood' || raw?.feeMode === 'distance' || raw?.feeMode === 'fixed'
        ? raw.feeMode
        : DEFAULT_DELIVERY_RULES.feeMode,
    fixedFee,
    freeShippingThreshold,
    estimatedTimeMin,
    estimatedTimeMax,
    pickupEstimatedMinutes,
    storeLat:
      typeof raw?.storeLat === 'number' && Number.isFinite(raw.storeLat)
        ? raw.storeLat
        : undefined,
    storeLng:
      typeof raw?.storeLng === 'number' && Number.isFinite(raw.storeLng)
        ? raw.storeLng
        : undefined,
    maxDistanceKm:
      typeof raw?.maxDistanceKm === 'number' && Number.isFinite(raw.maxDistanceKm) && raw.maxDistanceKm > 0
        ? raw.maxDistanceKm
        : DEFAULT_DELIVERY_RULES.maxDistanceKm,
    neighborhoods,
    distanceTiers,
    allowUnlistedNeighborhood:
      typeof raw?.allowUnlistedNeighborhood === 'boolean'
        ? raw.allowUnlistedNeighborhood
        : DEFAULT_DELIVERY_RULES.allowUnlistedNeighborhood,
    closedBehavior:
      raw?.closedBehavior === 'block' ||
      raw?.closedBehavior === 'schedule' ||
      raw?.closedBehavior === 'allow'
        ? raw.closedBehavior
        : DEFAULT_DELIVERY_RULES.closedBehavior,
    scheduleSlotIntervalMinutes: Number.isFinite(Number(raw?.scheduleSlotIntervalMinutes))
      ? Math.min(120, Math.max(15, Math.round(Number(raw!.scheduleSlotIntervalMinutes))))
      : DEFAULT_DELIVERY_RULES.scheduleSlotIntervalMinutes,
    scheduleAdvanceDays: Number.isFinite(Number(raw?.scheduleAdvanceDays))
      ? Math.min(7, Math.max(1, Math.round(Number(raw!.scheduleAdvanceDays))))
      : DEFAULT_DELIVERY_RULES.scheduleAdvanceDays,
  };
}

export function calculateHaversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function formatEstimatedTimeRange(minMinutes: number, maxMinutes?: number): string {
  if (maxMinutes && maxMinutes > minMinutes) {
    return `${minMinutes}–${maxMinutes} min`;
  }
  return `~${minMinutes} min`;
}

export function calculateDeliveryQuote(params: {
  settings?: Partial<StoreSettings> | null;
  method: OrderMethod;
  subtotal: number;
  neighborhood?: string;
  deliveryLocation?: OrderDeliveryLocation;
}): DeliveryQuoteResult {
  const rules = resolveDeliveryRules(params.settings);
  const subtotal = Math.max(0, Number(params.subtotal) || 0);
  const minOrderValue = Math.max(0, Number(params.settings?.minOrderValue) || 0);
  const minOrderRemaining = Math.max(0, Number((minOrderValue - subtotal).toFixed(2)));
  const meetsMinOrder = minOrderValue <= 0 || subtotal >= minOrderValue;

  if (params.method === 'pickup') {
    return {
      fee: 0,
      baseFee: 0,
      isFreeShipping: true,
      freeShippingThreshold: rules.freeShippingThreshold,
      freeShippingRemaining: null,
      needsGpsForExactDistance: false,
      outOfArea: false,
      estimatedTimeLabel: `Retirada em ~${rules.pickupEstimatedMinutes} min`,
      minOrderValue,
      minOrderRemaining,
      meetsMinOrder,
    };
  }

  let baseFee = rules.fixedFee;
  let matchedZoneName: string | undefined;
  let distanceKm: number | undefined;
  let needsGpsForExactDistance = false;
  let outOfArea = false;
  let outOfAreaReason: string | undefined;
  let estimatedTimeLabel = formatEstimatedTimeRange(rules.estimatedTimeMin, rules.estimatedTimeMax);

  if (rules.feeMode === 'neighborhood') {
    const activeZones = rules.neighborhoods.filter((z) => z.active);
    const cleanInput = normalizeText(params.neighborhood);
    if (activeZones.length > 0) {
      if (cleanInput) {
        const exact = activeZones.find((z) => normalizeText(z.name) === cleanInput);
        const partial =
          exact ||
          activeZones.find(
            (z) =>
              normalizeText(z.name).includes(cleanInput) ||
              cleanInput.includes(normalizeText(z.name))
          );

        if (partial) {
          baseFee = partial.fee;
          matchedZoneName = partial.name;
          if (partial.estimatedMinutes) {
            estimatedTimeLabel = formatEstimatedTimeRange(
              partial.estimatedMinutes,
              partial.estimatedMinutes + 15
            );
          }
        } else if (!rules.allowUnlistedNeighborhood) {
          outOfArea = true;
          outOfAreaReason =
            'Ainda não entregamos neste bairro. Escolha um bairro atendido ou selecione retirada na loja.';
        }
      } else if (!rules.allowUnlistedNeighborhood) {
        // Ainda não digitou o bairro — mantém taxa padrão até informar
        baseFee = activeZones[0].fee;
      }
    }
  } else if (rules.feeMode === 'distance') {
    const hasStoreCoords =
      typeof rules.storeLat === 'number' &&
      typeof rules.storeLng === 'number' &&
      Math.abs(rules.storeLat) <= 90 &&
      Math.abs(rules.storeLng) <= 180;

    if (hasStoreCoords && hasValidDeliveryCoordinates(params.deliveryLocation)) {
      distanceKm = calculateHaversineDistanceKm(
        rules.storeLat!,
        rules.storeLng!,
        params.deliveryLocation!.lat,
        params.deliveryLocation!.lng
      );

      if (rules.maxDistanceKm && distanceKm > rules.maxDistanceKm) {
        outOfArea = true;
        outOfAreaReason = `Endereço a ${distanceKm.toFixed(1)} km (acima do raio máximo de ${rules.maxDistanceKm} km).`;
      } else {
        const matchedTier =
          rules.distanceTiers.find((t) => distanceKm! <= t.maxKm) ||
          rules.distanceTiers[rules.distanceTiers.length - 1];
        if (matchedTier) {
          baseFee = matchedTier.fee;
          if (matchedTier.estimatedMinutes) {
            estimatedTimeLabel = formatEstimatedTimeRange(
              matchedTier.estimatedMinutes,
              matchedTier.estimatedMinutes + 15
            );
          }
        }
      }
    } else if (hasStoreCoords) {
      needsGpsForExactDistance = true;
    }
  }

  const hasFreeShippingRule = rules.freeShippingThreshold > 0;
  const isFreeShipping = !outOfArea && hasFreeShippingRule && subtotal >= rules.freeShippingThreshold;
  const freeShippingRemaining =
    hasFreeShippingRule && !isFreeShipping
      ? Math.max(0, Number((rules.freeShippingThreshold - subtotal).toFixed(2)))
      : hasFreeShippingRule
        ? 0
        : null;

  const finalFee = isFreeShipping ? 0 : baseFee;

  return {
    fee: finalFee,
    baseFee,
    isFreeShipping,
    freeShippingThreshold: rules.freeShippingThreshold,
    freeShippingRemaining,
    matchedZoneName,
    distanceKm,
    needsGpsForExactDistance,
    outOfArea,
    outOfAreaReason,
    estimatedTimeLabel,
    minOrderValue,
    minOrderRemaining,
    meetsMinOrder,
  };
}

function getHoursEntryForJsDay(hours: BusinessHours[], jsDay: number): BusinessHours | undefined {
  const targetName = normalizeText(JS_DAY_TO_PT[jsDay]);
  return hours.find((entry) => normalizeText(entry.day) === targetName);
}

function isMinutesWithinWindow(currentMin: number, openMin: number, closeMin: number): boolean {
  if (closeMin > openMin) {
    return currentMin >= openMin && currentMin < closeMin;
  }
  // Horário atravessando meia-noite (ex: 18:00 às 02:00)
  return currentMin >= openMin || currentMin < closeMin;
}

export function evaluateStoreOpenStatus(
  settings?: Partial<StoreSettings> | null,
  now: Date = new Date()
): StoreOpenStatus {
  const rules = resolveDeliveryRules(settings);
  const deliveryMode = settings?.deliveryMode || 'daily';

  if (deliveryMode === '24h') {
    return {
      isOpen: true,
      closedBehavior: rules.closedBehavior,
      statusLabel: 'Aberto 24h',
      detailLabel: 'Recebendo pedidos agora',
      nextOpeningLabel: null,
      canOrderNow: true,
      requiresScheduling: false,
    };
  }

  const hours =
    Array.isArray(settings?.businessHours) && settings!.businessHours!.length > 0
      ? settings!.businessHours!
      : INITIAL_HOURS;

  const jsDay = now.getDay();
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const todayEntry = getHoursEntryForJsDay(hours, jsDay);
  const prevEntry = getHoursEntryForJsDay(hours, (jsDay + 6) % 7);

  // Verifica janela do dia anterior que atravessa a meia-noite
  if (prevEntry && !prevEntry.closed) {
    const prevOpen = parseTimeToMinutes(prevEntry.open);
    const prevClose = parseTimeToMinutes(prevEntry.close);
    if (prevOpen !== null && prevClose !== null && prevClose < prevOpen && currentMin < prevClose) {
      return {
        isOpen: true,
        closedBehavior: rules.closedBehavior,
        statusLabel: 'Aberto agora',
        detailLabel: `Fecha às ${prevEntry.close}`,
        nextOpeningLabel: null,
        canOrderNow: true,
        requiresScheduling: false,
      };
    }
  }

  if (todayEntry && !todayEntry.closed) {
    const openMin = parseTimeToMinutes(todayEntry.open);
    const closeMin = parseTimeToMinutes(todayEntry.close);
    if (openMin !== null && closeMin !== null && isMinutesWithinWindow(currentMin, openMin, closeMin)) {
      return {
        isOpen: true,
        closedBehavior: rules.closedBehavior,
        statusLabel: 'Aberto agora',
        detailLabel: `Hoje até ${todayEntry.close}`,
        nextOpeningLabel: null,
        canOrderNow: true,
        requiresScheduling: false,
      };
    }
  }

  // Encontra próxima abertura nos próximos 7 dias
  let nextOpeningLabel: string | null = null;
  for (let offset = 0; offset < 7; offset += 1) {
    const checkDay = (jsDay + offset) % 7;
    const entry = getHoursEntryForJsDay(hours, checkDay);
    if (!entry || entry.closed) continue;
    const openMin = parseTimeToMinutes(entry.open);
    if (openMin === null) continue;
    if (offset === 0 && openMin <= currentMin) continue;

    if (offset === 0) {
      nextOpeningLabel = `Hoje às ${entry.open}`;
    } else if (offset === 1) {
      nextOpeningLabel = `Amanhã às ${entry.open}`;
    } else {
      nextOpeningLabel = `${entry.day} às ${entry.open}`;
    }
    break;
  }

  const canOrderNow = rules.closedBehavior !== 'block';
  const requiresScheduling = rules.closedBehavior === 'schedule';

  return {
    isOpen: false,
    closedBehavior: rules.closedBehavior,
    statusLabel: 'Fechado no momento',
    detailLabel: nextOpeningLabel
      ? `Abre ${nextOpeningLabel.toLowerCase()}`
      : 'Fora do horário de atendimento',
    nextOpeningLabel,
    canOrderNow,
    requiresScheduling,
  };
}

export function generateAvailableScheduleSlots(
  settings?: Partial<StoreSettings> | null,
  now: Date = new Date()
): ScheduleSlotOption[] {
  const rules = resolveDeliveryRules(settings);
  const hours =
    Array.isArray(settings?.businessHours) && settings!.businessHours!.length > 0
      ? settings!.businessHours!
      : INITIAL_HOURS;

  const interval = rules.scheduleSlotIntervalMinutes;
  const maxDays = rules.scheduleAdvanceDays;
  const slots: ScheduleSlotOption[] = [];
  const currentMin = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < maxDays; offset += 1) {
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + offset);
    const jsDay = targetDate.getDay();
    const entry = getHoursEntryForJsDay(hours, jsDay);
    if (!entry || entry.closed) continue;

    const openMin = parseTimeToMinutes(entry.open);
    const closeMin = parseTimeToMinutes(entry.close);
    if (openMin === null || closeMin === null) continue;

    const effectiveEnd = closeMin > openMin ? closeMin : 23 * 60 + 30;
    const minStart = offset === 0 ? Math.max(openMin, Math.ceil((currentMin + 45) / interval) * interval) : openMin;

    const dayLabel =
      offset === 0
        ? 'Hoje'
        : offset === 1
          ? 'Amanhã'
          : `${entry.day} (${targetDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})`;

    for (let minute = minStart; minute <= effectiveEnd - 15; minute += interval) {
      const timeLabel = formatMinutesToTime(minute);
      const label = `${dayLabel}, ${timeLabel}`;
      slots.push({
        value: label,
        label,
        dayLabel,
        timeLabel,
      });
      if (slots.length >= 24) return slots;
    }
  }

  return slots;
}
