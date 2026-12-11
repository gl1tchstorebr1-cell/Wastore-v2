import type {
  Order,
  OrderDeliveryDetails,
  OrderDeliveryLocation,
  OrderItem,
  OrderMethod,
} from '../shared-types/domain';
import {
  buildMapsSearchUrl,
  formatDeliveryAddressParts,
  hasValidDeliveryCoordinates,
} from './deliveryLocation';

export interface WhatsAppOrderMessageInput {
  orderId: string;
  storeName: string;
  storeSlug?: string;
  customerName: string;
  customerPhone?: string;
  method: OrderMethod;
  address?: string;
  deliveryDetails?: OrderDeliveryDetails;
  deliveryLocation?: OrderDeliveryLocation;
  items: OrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  couponCode?: string;
  total: number;
  paymentMethod: string;
  changeFor?: string;
  trackingUrl?: string;
  scheduledFor?: string;
  estimatedDeliveryText?: string;
}

export function formatCurrencyBrl(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function buildOrderTrackingPath(orderId: string, _storeSlug?: string): string {
  const cleanId = encodeURIComponent(orderId.trim());
  return `/pedido/${cleanId}`;
}

export function buildOrderTrackingUrl(
  orderId: string,
  storeSlug?: string,
  origin?: string
): string {
  const path = buildOrderTrackingPath(orderId, storeSlug);
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');
  return resolvedOrigin ? `${resolvedOrigin}${path}` : path;
}

export function normalizeWhatsAppPhone(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Normaliza números brasileiros (10 ou 11 dígitos) adicionando DDI 55
  if ((digits.length === 10 || digits.length === 11) && !digits.startsWith('55')) {
    return `55${digits}`;
  }
  return digits;
}

export const BRAZILIAN_UFS = new Set([
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]);

export function onlyDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function formatBrPhoneInput(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function isValidBrPhone(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 10 && digits.length !== 11) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  const subscriber = digits.slice(2);
  if (/^(\d)\1+$/.test(subscriber)) return false;
  // Celular de 11 dígitos começa com 9 após o DDD e não pode ter os 8 dígitos finais todos iguais
  if (digits.length === 11) {
    if (digits[2] !== '9') return false;
    if (/^(\d)\1+$/.test(digits.slice(3))) return false;
  }
  return true;
}

export function formatBrCepInput(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

export function isValidBrCep(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 8) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  return true;
}

export function formatBrStateInput(raw: string): string {
  return raw
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 2);
}

export function isValidBrState(raw: string): boolean {
  const clean = raw.trim().toUpperCase();
  if (!clean) return true;
  return BRAZILIAN_UFS.has(clean);
}

export function formatAddressNumberInput(raw: string): string {
  return raw.replace(/[^0-9a-zA-Z/\-\s]/g, '').slice(0, 10);
}

export function buildWhatsAppSendUrl(phone: string | undefined, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encodedText = encodeURIComponent(message);
  if (normalized) {
    return `https://api.whatsapp.com/send/?phone=${normalized}&text=${encodedText}&type=phone_number&app_absent=0`;
  }
  return `https://api.whatsapp.com/send/?text=${encodedText}&type=phone_number&app_absent=0`;
}

export function buildWhatsAppOrderMessage(input: WhatsAppOrderMessageInput): string {
  const lines: string[] = [];
  const storeName = input.storeName.trim() || 'nossa loja';

  lines.push(
    `Olá! Montei meu pedido na ${storeName} e gostaria de finalizar estes itens:`
  );
  lines.push('');

  // 1. Cliente
  lines.push('👤 *Cliente*');
  lines.push(`- Nome: ${input.customerName.trim() || 'Não informado'}`);
  if (input.customerPhone?.trim()) {
    lines.push(`- WhatsApp: ${input.customerPhone.trim()}`);
  }
  lines.push('');

  // 2. Entrega / Retirada
  if (input.method === 'delivery') {
    const details = input.deliveryDetails;
    lines.push('🚚 *Entrega*');
    lines.push('- Forma: Entrega no endereço');
    const streetLine = [details?.street?.trim(), details?.number?.trim()]
      .filter(Boolean)
      .join(', ');
    if (streetLine) {
      lines.push(`- Endereço: ${streetLine}`);
    } else if (input.address?.trim()) {
      lines.push(`- Endereço: ${input.address.trim()}`);
    }
    if (details?.complement?.trim()) {
      lines.push(`- Complemento: ${details.complement.trim()}`);
    }
    if (details?.neighborhood?.trim()) {
      lines.push(`- Bairro: ${details.neighborhood.trim()}`);
    }
    const cityLine = [details?.city?.trim(), details?.state?.trim()]
      .filter(Boolean)
      .join(' - ');
    if (cityLine) {
      lines.push(`- Cidade: ${cityLine}`);
    }
    if (details?.zipCode?.trim()) {
      lines.push(`- CEP: ${details.zipCode.trim()}`);
    }
    if (details?.landmark?.trim()) {
      lines.push(`- Referência: ${details.landmark.trim()}`);
    }
    if (hasValidDeliveryCoordinates(input.deliveryLocation)) {
      const mapsUrl = buildMapsSearchUrl({ deliveryLocation: input.deliveryLocation });
      if (mapsUrl) {
        lines.push(`- Localização GPS: ${mapsUrl}`);
      }
    }
    if (input.scheduledFor?.trim()) {
      lines.push(`- Agendado para: ${input.scheduledFor.trim()}`);
    } else if (input.estimatedDeliveryText?.trim()) {
      lines.push(`- Previsão: ${input.estimatedDeliveryText.trim()}`);
    }
  } else {
    lines.push('🏪 *Retirada*');
    lines.push('- Forma: Retirada na loja');
    if (input.scheduledFor?.trim()) {
      lines.push(`- Agendado para: ${input.scheduledFor.trim()}`);
    } else if (input.estimatedDeliveryText?.trim()) {
      lines.push(`- Previsão: ${input.estimatedDeliveryText.trim()}`);
    }
  }
  lines.push('');

  // 3. Itens
  const itemHeader = input.items.length === 1 ? '🛍️ *Item*' : '🛍️ *Itens*';
  lines.push(itemHeader);
  for (const item of input.items) {
    const unitPrice = item.finalPrice ?? item.price ?? 0;
    const itemSubtotal = unitPrice * item.quantity;
    lines.push(`- ${item.quantity}x ${item.name}`);
    if (item.chosenModifiers && item.chosenModifiers.length > 0) {
      for (const mod of item.chosenModifiers) {
        lines.push(`  ${mod.groupName}: ${mod.optionName}`);
      }
    }
    if (item.observations?.trim()) {
      lines.push(`  Obs.: ${item.observations.trim()}`);
    }
    lines.push(`  Subtotal: ${formatCurrencyBrl(itemSubtotal)}`);
  }
  lines.push('');

  // 4. Pagamento
  lines.push('💳 *Pagamento*');
  lines.push(`- Forma: ${input.paymentMethod.trim() || 'A combinar'}`);
  if (input.paymentMethod === 'Dinheiro' && input.changeFor?.trim()) {
    lines.push(`- Troco para: ${input.changeFor.trim()}`);
  }
  if (input.discount && input.discount > 0) {
    const couponLabel = input.couponCode ? ` (${input.couponCode})` : '';
    lines.push(`- Desconto${couponLabel}: -${formatCurrencyBrl(input.discount)}`);
  }
  if (input.method === 'delivery' && typeof input.deliveryFee === 'number') {
    lines.push(
      `- Frete: ${input.deliveryFee === 0 ? 'Grátis' : formatCurrencyBrl(input.deliveryFee)}`
    );
  }
  lines.push('');

  // 5. Total
  lines.push(`*Total: ${formatCurrencyBrl(input.total)}*`);

  // 6. Link de acompanhamento do pedido
  const trackingUrl =
    input.trackingUrl || buildOrderTrackingUrl(input.orderId, input.storeSlug);
  if (trackingUrl) {
    lines.push('');
    lines.push(`Acompanhe o pedido: ${trackingUrl}`);
  }

  return lines.join('\n');
}

export type DeliveryDriverOrderInput = Pick<
  Order,
  | 'id'
  | 'customerName'
  | 'customerPhone'
  | 'address'
  | 'deliveryDetails'
  | 'deliveryLocation'
  | 'paymentMethod'
  | 'changeFor'
  | 'finalValue'
  | 'totalValue'
  | 'paymentStatus'
>;

function isCashPaymentMethod(paymentMethod?: string): boolean {
  const normalized = (paymentMethod || '').trim().toLowerCase();
  return normalized.includes('dinheiro') || normalized === 'cash';
}

export function buildDeliveryDriverMessage(order: DeliveryDriverOrderInput): string {
  const lines: string[] = [];
  const orderCode = (order.id || '').trim();
  const addressParts = formatDeliveryAddressParts({
    address: order.address,
    deliveryDetails: order.deliveryDetails,
  });
  const mapsUrl = buildMapsSearchUrl({
    address: order.address,
    deliveryDetails: order.deliveryDetails,
    deliveryLocation: order.deliveryLocation,
  });
  const totalAmount = order.finalValue || order.totalValue || 0;
  const paymentLabel = (order.paymentMethod || '').trim() || 'Não informado';
  const isCash = isCashPaymentMethod(paymentLabel);

  lines.push(`🛵 *ENTREGA — Pedido #${orderCode}*`);
  lines.push('');

  lines.push('👤 *Cliente*');
  lines.push(`- Nome: ${(order.customerName || '').trim() || 'Não informado'}`);
  if (order.customerPhone?.trim()) {
    lines.push(`- Telefone: ${order.customerPhone.trim()}`);
  }
  lines.push('');

  lines.push('📍 *Endereço de entrega*');
  if (addressParts.full) {
    lines.push(addressParts.full);
  } else {
    lines.push('Endereço não informado');
  }
  lines.push('');

  lines.push('💳 *Pagamento*');
  lines.push(`- Forma: ${paymentLabel}`);
  if (isCash) {
    lines.push(`- Total a cobrar: *${formatCurrencyBrl(totalAmount)}*`);
    if (order.changeFor?.trim()) {
      lines.push(`- Levar troco para: ${order.changeFor.trim()}`);
    }
  } else if (order.changeFor?.trim()) {
    lines.push(`- Troco para: ${order.changeFor.trim()}`);
  }
  if (order.paymentStatus === 'paid') {
    lines.push('- Status: Pago antecipadamente');
  }

  if (mapsUrl) {
    lines.push('');
    lines.push(`🗺️ *Abrir no Google Maps:*\n${mapsUrl}`);
  }

  return lines.join('\n');
}

export function buildDeliveryDriverWhatsAppUrl(
  order: DeliveryDriverOrderInput,
  driverPhone?: string
): string {
  const message = buildDeliveryDriverMessage(order);
  return buildWhatsAppSendUrl(driverPhone, message);
}
