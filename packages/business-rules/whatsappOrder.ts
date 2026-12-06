import type { OrderDeliveryDetails, OrderItem, OrderMethod } from '../shared-types/domain';

export interface WhatsAppOrderMessageInput {
  orderId: string;
  storeName: string;
  storeSlug?: string;
  customerName: string;
  customerPhone?: string;
  method: OrderMethod;
  address?: string;
  deliveryDetails?: OrderDeliveryDetails;
  items: OrderItem[];
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  couponCode?: string;
  total: number;
  paymentMethod: string;
  changeFor?: string;
  trackingUrl?: string;
}

export function formatCurrencyBrl(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function buildOrderTrackingPath(orderId: string, storeSlug?: string): string {
  const cleanId = encodeURIComponent(orderId.trim());
  const cleanSlug = (storeSlug || '').trim().toLowerCase();
  if (cleanSlug) {
    return `/loja/${encodeURIComponent(cleanSlug)}/pedido/${cleanId}`;
  }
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
  } else {
    lines.push('🏪 *Retirada*');
    lines.push('- Forma: Retirada na loja');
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
