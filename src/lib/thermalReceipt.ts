import QRCode from 'qrcode';
import type {
  Order,
  OrderItem,
  ReceiptPrintRecord,
  ReceiptTemplateMode,
  StoreSettings,
  ThermalPaperWidth,
  ThermalPrinterSettings,
} from '../../types';

const PRINT_HISTORY_STORAGE_KEY = 'zapstore_thermal_print_history_v1';
const MAX_PRINT_HISTORY = 120;

export const DEFAULT_THERMAL_PRINTER_SETTINGS: ThermalPrinterSettings = {
  paperWidth: '80mm',
  fontSize: 'normal',
  defaultMode: 'customer',
  copies: 1,
  autoPrintNewOrders: false,
  autoPrintMode: 'both',
  showLogo: true,
  showStoreDocument: true,
  showStoreAddress: true,
  showStoreWhatsapp: true,
  showItemPricesOnKitchen: false,
  showTrackingQrCode: true,
  headerNote: 'CONFERÊNCIA DE PEDIDO — NÃO É DOCUMENTO FISCAL',
  footerMessage: 'Obrigado pela preferência! Volte sempre.',
  cutPaper: true,
  openCashDrawer: false,
  feedLines: 4,
  serialBaudRate: 9600,
};

export function normalizeThermalPrinterSettings(
  raw?: Partial<ThermalPrinterSettings> | null
): ThermalPrinterSettings {
  const merged = {
    ...DEFAULT_THERMAL_PRINTER_SETTINGS,
    ...(raw || {}),
  };
  return {
    ...merged,
    paperWidth: merged.paperWidth === '58mm' ? '58mm' : '80mm',
    fontSize:
      merged.fontSize === 'compact' || merged.fontSize === 'large'
        ? merged.fontSize
        : 'normal',
    defaultMode:
      merged.defaultMode === 'kitchen' || merged.defaultMode === 'delivery'
        ? merged.defaultMode
        : 'customer',
    autoPrintMode:
      merged.autoPrintMode === 'customer' || merged.autoPrintMode === 'kitchen'
        ? merged.autoPrintMode
        : 'both',
    copies: Math.min(3, Math.max(1, Number(merged.copies) || 1)),
    feedLines: Math.min(8, Math.max(1, Number(merged.feedLines) || 4)),
    serialBaudRate: [9600, 19200, 38400, 57600, 115200].includes(Number(merged.serialBaudRate))
      ? Number(merged.serialBaudRate)
      : 9600,
    headerNote: typeof merged.headerNote === 'string' ? merged.headerNote : '',
    footerMessage:
      typeof merged.footerMessage === 'string'
        ? merged.footerMessage
        : DEFAULT_THERMAL_PRINTER_SETTINGS.footerMessage,
  };
}

export function formatCurrencyBRL(value: number): string {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`;
}

export function parseCurrencyString(input?: string | null): number | null {
  if (!input) return null;
  const cleaned = input.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function calculateReceiptChange(order: Order): {
  changeForValue: number;
  changeDue: number;
} | null {
  const total = typeof order.finalValue === 'number' ? order.finalValue : order.totalValue || 0;
  const changeForValue = parseCurrencyString(order.changeFor);
  if (!changeForValue || changeForValue < total) return null;
  return {
    changeForValue,
    changeDue: Math.max(0, Number((changeForValue - total).toFixed(2))),
  };
}

export function formatStoreAddressLine(settings: StoreSettings): string {
  const parts: string[] = [];
  if (settings.address) {
    parts.push(settings.number ? `${settings.address}, ${settings.number}` : settings.address);
  }
  if (settings.complement) parts.push(settings.complement);
  if (settings.neighborhood) parts.push(settings.neighborhood);
  if (settings.city) {
    parts.push(settings.state ? `${settings.city}/${settings.state}` : settings.city);
  }
  return parts.filter(Boolean).join(' - ');
}

export function formatOrderDeliveryLines(order: Order): string[] {
  if (order.method === 'pickup') {
    return ['RETIRADA NO LOCAL / BALCÃO'];
  }
  const lines: string[] = [];
  const d = order.deliveryDetails;
  if (d && (d.street || d.neighborhood || d.city)) {
    const streetLine = [d.street, d.number ? `nº ${d.number}` : '']
      .filter(Boolean)
      .join(', ');
    if (streetLine) lines.push(streetLine);
    if (d.complement) lines.push(`Compl.: ${d.complement}`);
    const districtLine = [d.neighborhood, d.city && d.state ? `${d.city}/${d.state}` : d.city]
      .filter(Boolean)
      .join(' - ');
    if (districtLine) lines.push(districtLine);
    if (d.zipCode) lines.push(`CEP: ${d.zipCode}`);
    if (d.landmark) lines.push(`Ref.: ${d.landmark}`);
  } else if (order.address) {
    lines.push(order.address);
  } else {
    lines.push('Endereço não informado');
  }
  return lines;
}

export function buildOrderTrackingLink(order: Order): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://loja.local';
  return `${origin}/pedido/${encodeURIComponent(order.id)}`;
}

export function buildCourierMapsLink(order: Order): string | null {
  if (order.method !== 'delivery') return null;
  if (
    order.deliveryLocation &&
    Number.isFinite(order.deliveryLocation.lat) &&
    Number.isFinite(order.deliveryLocation.lng)
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${order.deliveryLocation.lat},${order.deliveryLocation.lng}`;
  }
  const addressText = formatOrderDeliveryLines(order).join(', ');
  if (addressText && addressText !== 'Endereço não informado') {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}`;
  }
  return null;
}

export function getReceiptQrPayload(
  order: Order,
  mode: ReceiptTemplateMode
): { url: string; caption: string } | null {
  if (mode === 'kitchen') return null;
  if (mode === 'delivery') {
    const mapsUrl = buildCourierMapsLink(order);
    if (mapsUrl) {
      return { url: mapsUrl, caption: 'Escaneie para abrir a rota no Maps' };
    }
    return {
      url: buildOrderTrackingLink(order),
      caption: 'Escaneie para detalhes do pedido',
    };
  }
  return {
    url: buildOrderTrackingLink(order),
    caption: 'Acompanhe seu pedido pelo QR Code',
  };
}

export function getItemUnitPrice(item: OrderItem): number {
  return Number(item.finalPrice ?? item.price ?? 0);
}

export function getTicketModeLabel(mode: ReceiptTemplateMode): string {
  switch (mode) {
    case 'kitchen':
      return 'COMANDA COZINHA / PREPARO';
    case 'delivery':
      return 'VIA DO ENTREGADOR';
    case 'customer':
    default:
      return 'VIA DO CLIENTE';
  }
}

export function createSampleReceiptOrder(settings: StoreSettings): Order {
  return {
    id: 'PED-8492',
    store_id: settings.id || '1',
    storeName: settings.name || 'Minha Loja',
    storeWhatsapp: settings.whatsapp || '(11) 99999-0000',
    customerName: 'Mariana Oliveira',
    customerPhone: '(11) 98765-4321',
    items: [
      {
        id: 'sample-1',
        name: 'Combinado Especial 24 peças',
        quantity: 1,
        price: 89.9,
        finalPrice: 97.9,
        chosenModifiers: [
          { groupName: 'Adicionais', optionName: 'Cream Cheese Extra', price: 8.0 },
          { groupName: 'Molhos', optionName: 'Shoyu + Tarê', price: 0 },
        ],
        observations: 'Sem cebolinha e mandar 2 hashis extras',
      },
      {
        id: 'sample-2',
        name: 'Hot Roll Salmão (10 un.)',
        quantity: 2,
        price: 32.0,
        finalPrice: 32.0,
        chosenModifiers: [],
        observations: 'Bem crocante',
      },
      {
        id: 'sample-3',
        name: 'Refrigerante Lata 350ml',
        quantity: 2,
        price: 7.0,
        finalPrice: 7.0,
        chosenModifiers: [{ groupName: 'Sabor', optionName: 'Coca-Cola Zero', price: 0 }],
      },
    ],
    totalValue: 175.9,
    deliveryFee: 8.0,
    discount: 10.0,
    finalValue: 173.9,
    method: 'delivery',
    address: 'Av. Paulista, 1000 - Apto 82 - Bela Vista - São Paulo/SP',
    deliveryDetails: {
      street: 'Av. Paulista',
      number: '1000',
      complement: 'Apto 82',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      zipCode: '01310-100',
      landmark: 'Portaria lateral azul, próximo ao metrô',
    },
    deliveryLocation: { lat: -23.561414, lng: -46.655881, accuracy: 15 },
    paymentMethod: 'Dinheiro',
    changeFor: 'R$ 200,00',
    couponCode: 'BEMVINDO10',
    status: 'Em Preparação' as Order['status'],
    createdAt: new Date().toISOString(),
    paymentStatus: 'pending',
    estimatedDeliveryText: '35-50 min',
  };
}

// ============================================================================
// FORMATAÇÃO EM TEXTO PURO (32 col para 58mm | 48 col para 80mm) + ESC/POS
// ============================================================================

function stripAccentsForThermal(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E\n]/g, ' ');
}

function getColumnWidth(paperWidth: ThermalPaperWidth): number {
  return paperWidth === '58mm' ? 32 : 48;
}

function wrapLine(text: string, width: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= width) return [clean];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      if (word.length > width) {
        for (let i = 0; i < word.length; i += width) {
          lines.push(word.slice(i, i + width));
        }
      } else {
        current = word;
      }
    } else if (current.length + 1 + word.length <= width) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function centerText(text: string, width: number): string {
  const trimmed = text.trim();
  if (trimmed.length >= width) return trimmed.slice(0, width);
  const pad = Math.floor((width - trimmed.length) / 2);
  return ' '.repeat(pad) + trimmed;
}

function padPair(left: string, right: string, width: number): string {
  const maxLeft = Math.max(4, width - right.length - 1);
  const clippedLeft = left.length > maxLeft ? `${left.slice(0, maxLeft - 1)}.` : left;
  const spaces = Math.max(1, width - clippedLeft.length - right.length);
  return `${clippedLeft}${' '.repeat(spaces)}${right}`;
}

export function buildReceiptPlainText(
  order: Order,
  settings: StoreSettings,
  printerSettings: ThermalPrinterSettings,
  mode: ReceiptTemplateMode = printerSettings.defaultMode,
  asciiOnly = false
): string {
  const width = getColumnWidth(printerSettings.paperWidth);
  const hr = '-'.repeat(width);
  const eq = '='.repeat(width);
  const lines: string[] = [];
  const storeName = (order.storeName || settings.name || 'LOJA ONLINE').toUpperCase();
  const created = new Date(order.createdAt);
  const dateStr = created.toLocaleDateString('pt-BR');
  const timeStr = created.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const total = typeof order.finalValue === 'number' ? order.finalValue : order.totalValue || 0;
  const change = calculateReceiptChange(order);

  const pushWrapped = (text: string, centered = false) => {
    wrapLine(text, width).forEach((l) => lines.push(centered ? centerText(l, width) : l));
  };

  lines.push(eq);
  pushWrapped(storeName, true);

  if (mode !== 'kitchen') {
    if (printerSettings.showStoreDocument && settings.adminDocNumber?.trim()) {
      pushWrapped(`${settings.adminDocType || 'CNPJ'}: ${settings.adminDocNumber.trim()}`, true);
    }
    if (printerSettings.showStoreAddress) {
      const storeAddr = formatStoreAddressLine(settings);
      if (storeAddr) pushWrapped(storeAddr, true);
    }
    if (printerSettings.showStoreWhatsapp && (order.storeWhatsapp || settings.whatsapp)) {
      pushWrapped(`WhatsApp: ${order.storeWhatsapp || settings.whatsapp}`, true);
    }
    if (printerSettings.headerNote?.trim()) {
      pushWrapped(printerSettings.headerNote.trim(), true);
    }
  }

  lines.push(eq);
  pushWrapped(getTicketModeLabel(mode), true);
  pushWrapped(`PEDIDO #${order.id.slice(0, 12).toUpperCase()}`, true);
  pushWrapped(`${dateStr} as ${timeStr}`, true);
  if (order.scheduledFor) {
    pushWrapped(`AGENDADO: ${order.scheduledFor}`, true);
  }
  lines.push(hr);

  pushWrapped(`TIPO: ${order.method === 'pickup' ? 'RETIRADA NO LOCAL' : 'ENTREGA (DELIVERY)'}`);
  pushWrapped(`CLIENTE: ${order.customerName || 'Cliente'}`);
  if (order.customerPhone) pushWrapped(`TEL: ${order.customerPhone}`);

  if (order.method === 'delivery' && (mode === 'customer' || mode === 'delivery')) {
    lines.push(hr);
    lines.push('ENDERECO DE ENTREGA:');
    formatOrderDeliveryLines(order).forEach((l) => pushWrapped(l));
    if (order.estimatedDeliveryText) {
      pushWrapped(`Previsao: ${order.estimatedDeliveryText}`);
    }
  }

  lines.push(hr);
  lines.push(mode === 'kitchen' ? 'ITENS PARA PREPARO:' : 'ITENS DO PEDIDO:');
  lines.push(hr);

  const showPrices =
    mode === 'customer' ||
    (mode === 'kitchen' && printerSettings.showItemPricesOnKitchen) ||
    mode === 'delivery';

  (order.items || []).forEach((item) => {
    const qty = Number(item.quantity) || 1;
    const lineTotal = getItemUnitPrice(item) * qty;
    if (showPrices && mode !== 'delivery') {
      const priceText = formatCurrencyBRL(lineTotal);
      lines.push(padPair(`${qty}x ${item.name}`, priceText, width));
    } else {
      pushWrapped(`${qty}x ${item.name}`);
    }

    if (item.chosenModifiers && item.chosenModifiers.length > 0) {
      item.chosenModifiers.forEach((mod) => {
        const extra = mod.price > 0 ? ` (+${formatCurrencyBRL(mod.price)})` : '';
        pushWrapped(`  + ${mod.optionName}${showPrices && mode === 'customer' ? extra : ''}`);
      });
    }

    if (item.observations?.trim()) {
      pushWrapped(`  *** OBS: ${item.observations.trim().toUpperCase()} ***`);
    }
  });

  if (mode !== 'kitchen') {
    lines.push(hr);
    if (mode === 'customer') {
      lines.push(padPair('Subtotal:', formatCurrencyBRL(order.totalValue || 0), width));
      if (order.deliveryFee > 0) {
        lines.push(padPair('Taxa de entrega:', formatCurrencyBRL(order.deliveryFee), width));
      } else if (order.method === 'delivery') {
        lines.push(padPair('Taxa de entrega:', 'GRATIS', width));
      }
      if (order.discount > 0) {
        const couponTag = order.couponCode ? ` (${order.couponCode})` : '';
        lines.push(
          padPair(`Desconto${couponTag}:`, `-${formatCurrencyBRL(order.discount)}`, width)
        );
      }
    }
    lines.push(eq);
    lines.push(
      padPair(
        mode === 'delivery' ? 'TOTAL A COBRAR:' : 'TOTAL:',
        formatCurrencyBRL(total),
        width
      )
    );
    lines.push(eq);

    const payStatus = order.paymentStatus === 'paid' ? 'PAGO' : 'COBRAR NA ENTREGA/RETIRADA';
    pushWrapped(`PAGAMENTO: ${order.paymentMethod || 'A combinar'}`);
    pushWrapped(`STATUS PAGTO: ${payStatus}`);
    if (change) {
      pushWrapped(`TROCO PARA: ${formatCurrencyBRL(change.changeForValue)}`);
      pushWrapped(`LEVAR TROCO: ${formatCurrencyBRL(change.changeDue)}`);
    } else if (order.changeFor?.trim()) {
      pushWrapped(`TROCO PARA: ${order.changeFor.trim()}`);
    }
  } else {
    lines.push(eq);
    const totalQty = (order.items || []).reduce((acc, i) => acc + (Number(i.quantity) || 1), 0);
    pushWrapped(`TOTAL DE UNIDADES: ${totalQty}`, true);
    lines.push(eq);
  }

  if (mode === 'customer' && printerSettings.footerMessage?.trim()) {
    lines.push('');
    pushWrapped(printerSettings.footerMessage.trim(), true);
  }

  const raw = lines.join('\n');
  return asciiOnly ? stripAccentsForThermal(raw) : raw;
}

// ============================================================================
// GERADOR ESC/POS BINÁRIO (USB / SERIAL / BLUETOOTH COM)
// ============================================================================

function encodeAsciiBytes(text: string): number[] {
  const safe = stripAccentsForThermal(text);
  const bytes: number[] = [];
  for (let i = 0; i < safe.length; i++) {
    bytes.push(safe.charCodeAt(i) & 0x7f);
  }
  return bytes;
}

export function buildEscPosBytes(
  order: Order,
  settings: StoreSettings,
  printerSettings: ThermalPrinterSettings,
  modes: ReceiptTemplateMode[]
): Uint8Array {
  const bytes: number[] = [];
  const width = getColumnWidth(printerSettings.paperWidth);

  const push = (...arr: number[]) => bytes.push(...arr);
  const pushText = (txt: string) => push(...encodeAsciiBytes(txt), 0x0a);
  const align = (mode: 0 | 1 | 2) => push(0x1b, 0x61, mode); // 0=left, 1=center, 2=right
  const bold = (on: boolean) => push(0x1b, 0x45, on ? 1 : 0);
  const textSize = (normal: boolean) => push(0x1d, 0x21, normal ? 0x00 : 0x11);

  const copies = Math.min(3, Math.max(1, printerSettings.copies || 1));

  for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
    for (const mode of modes) {
      // ESC @ - Initialize printer
      push(0x1b, 0x40);

      // Header highlight
      align(1);
      bold(true);
      textSize(false);
      pushText((order.storeName || settings.name || 'LOJA ONLINE').toUpperCase().slice(0, Math.floor(width / 2)));
      textSize(true);
      pushText(getTicketModeLabel(mode));
      pushText(`PEDIDO #${order.id.slice(0, 12).toUpperCase()}`);
      bold(false);
      align(0);

      // Full body lines
      const plain = buildReceiptPlainText(order, settings, printerSettings, mode, true);
      const bodyLines = plain.split('\n');
      for (const line of bodyLines) {
        const isTotal =
          line.startsWith('TOTAL') ||
          line.includes('*** OBS:') ||
          line.startsWith('LEVAR TROCO:');
        if (isTotal) bold(true);
        pushText(line);
        if (isTotal) bold(false);
      }

      // Feed lines before cut
      push(0x1b, 0x64, Math.min(8, Math.max(2, printerSettings.feedLines || 4)));

      // Cash drawer pulse (optional, only on first ticket)
      if (printerSettings.openCashDrawer && copyIdx === 0 && mode === modes[0]) {
        push(0x1b, 0x70, 0x00, 0x19, 0xfa);
      }

      // Auto-cut (GS V 66 0 - partial cut)
      if (printerSettings.cutPaper) {
        push(0x1d, 0x56, 0x42, 0x00);
      }
    }
  }

  return new Uint8Array(bytes);
}

// ============================================================================
// WEB SERIAL DIRECT THERMAL PRINTER MANAGER (USB / BLUETOOTH COM)
// ============================================================================

interface SerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  writable?: WritableStream<Uint8Array> | null;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort: () => Promise<SerialPortLike>;
  };
}

class ThermalSerialPrinterManager {
  private port: SerialPortLike | null = null;
  private label: string | null = null;
  private listeners = new Set<() => void>();

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && Boolean((navigator as NavigatorWithSerial).serial);
  }

  isConnected(): boolean {
    return Boolean(this.port && this.port.writable);
  }

  getLabel(): string | null {
    return this.label;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  async connect(baudRate = 9600): Promise<string> {
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      throw new Error(
        'Seu navegador não suporta conexão direta USB/Serial. Use Google Chrome ou Edge no computador, ou imprima pelo driver do sistema.'
      );
    }
    const port = await nav.serial.requestPort();
    await port.open({ baudRate });
    this.port = port;
    const info = port.getInfo?.();
    this.label =
      info?.usbVendorId && info?.usbProductId
        ? `Impressora USB (${info.usbVendorId.toString(16).toUpperCase()}:${info.usbProductId.toString(16).toUpperCase()})`
        : `Impressora Serial (${baudRate} bps)`;
    this.notify();
    return this.label;
  }

  async disconnect(): Promise<void> {
    if (this.port) {
      try {
        await this.port.close();
      } catch {
        // ignore close errors
      }
    }
    this.port = null;
    this.label = null;
    this.notify();
  }

  async writeBytes(data: Uint8Array): Promise<void> {
    if (!this.port || !this.port.writable) {
      throw new Error('Nenhuma impressora térmica USB/Serial conectada.');
    }
    const writer = this.port.writable.getWriter();
    try {
      // Envia em blocos de 512 bytes para evitar overflow de buffer em impressoras 58mm econômicas
      const chunkSize = 512;
      for (let offset = 0; offset < data.length; offset += chunkSize) {
        await writer.write(data.slice(offset, offset + chunkSize));
      }
    } finally {
      writer.releaseLock();
    }
  }
}

export const thermalSerialPrinter = new ThermalSerialPrinterManager();

// ============================================================================
// IMPRESSÃO TÉRMICA VIA BROWSER (IFRAME OCULTO — ZERO window.open!)
// ============================================================================

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function generateQrDataUrl(text: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(text, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#FFFFFF' },
    });
  } catch {
    return null;
  }
}

function renderSingleTicketHtml(
  order: Order,
  settings: StoreSettings,
  printerSettings: ThermalPrinterSettings,
  mode: ReceiptTemplateMode,
  qrDataUrl: string | null,
  qrCaption: string | null
): string {
  const storeName = order.storeName || settings.name || 'Minha Loja';
  const created = new Date(order.createdAt);
  const dateStr = created.toLocaleDateString('pt-BR');
  const timeStr = created.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const total = typeof order.finalValue === 'number' ? order.finalValue : order.totalValue || 0;
  const change = calculateReceiptChange(order);
  const storeAddr = formatStoreAddressLine(settings);
  const deliveryLines = formatOrderDeliveryLines(order);
  const showLogo = printerSettings.showLogo && mode !== 'kitchen' && Boolean(order.storeLogoUrl || settings.logoUrl);
  const logoSrc = order.storeLogoUrl || settings.logoUrl;
  const showPrices =
    mode === 'customer' || (mode === 'kitchen' && printerSettings.showItemPricesOnKitchen);
  const totalUnits = (order.items || []).reduce((acc, i) => acc + (Number(i.quantity) || 1), 0);

  const itemsHtml = (order.items || [])
    .map((item) => {
      const qty = Number(item.quantity) || 1;
      const lineTotal = getItemUnitPrice(item) * qty;
      const modsHtml = (item.chosenModifiers || [])
        .map((mod) => {
          const priceSuffix =
            showPrices && mode === 'customer' && mod.price > 0
              ? ` (+${formatCurrencyBRL(mod.price)})`
              : '';
          return `<div class="mod">+ ${escapeHtml(mod.optionName)}${escapeHtml(priceSuffix)}</div>`;
        })
        .join('');
      const obsHtml = item.observations?.trim()
        ? `<div class="obs">OBS: ${escapeHtml(item.observations.trim())}</div>`
        : '';

      return `
        <div class="item ${mode === 'kitchen' ? 'item-kitchen' : ''}">
          <div class="item-row">
            <span class="item-name"><strong class="qty">${qty}x</strong> ${escapeHtml(item.name)}</span>
            ${showPrices ? `<span class="item-price">${escapeHtml(formatCurrencyBRL(lineTotal))}</span>` : ''}
          </div>
          ${modsHtml}
          ${obsHtml}
        </div>
      `;
    })
    .join('');

  return `
    <section class="ticket">
      <div class="center header">
        ${showLogo ? `<img src="${escapeHtml(logoSrc)}" alt="" class="logo" />` : ''}
        <div class="store-name">${escapeHtml(storeName.toUpperCase())}</div>
        ${
          mode !== 'kitchen' && printerSettings.showStoreDocument && settings.adminDocNumber?.trim()
            ? `<div class="muted">${escapeHtml(settings.adminDocType || 'CNPJ')}: ${escapeHtml(settings.adminDocNumber.trim())}</div>`
            : ''
        }
        ${
          mode !== 'kitchen' && printerSettings.showStoreAddress && storeAddr
            ? `<div class="muted">${escapeHtml(storeAddr)}</div>`
            : ''
        }
        ${
          mode !== 'kitchen' && printerSettings.showStoreWhatsapp && (order.storeWhatsapp || settings.whatsapp)
            ? `<div class="muted">WhatsApp: ${escapeHtml(order.storeWhatsapp || settings.whatsapp)}</div>`
            : ''
        }
        ${
          mode !== 'kitchen' && printerSettings.headerNote?.trim()
            ? `<div class="note">${escapeHtml(printerSettings.headerNote.trim())}</div>`
            : ''
        }
      </div>

      <div class="divider-solid"></div>

      <div class="center banner-box">
        <div class="mode-badge">${escapeHtml(getTicketModeLabel(mode))}</div>
        <div class="order-number">PEDIDO #${escapeHtml(order.id.slice(0, 12).toUpperCase())}</div>
        <div class="meta-line">${escapeHtml(dateStr)} às ${escapeHtml(timeStr)}</div>
        ${
          order.scheduledFor
            ? `<div class="schedule-badge">AGENDADO: ${escapeHtml(order.scheduledFor)}</div>`
            : ''
        }
      </div>

      <div class="divider-dashed"></div>

      <div class="block">
        <div class="method-pill">${order.method === 'pickup' ? 'RETIRADA NO BALCÃO' : 'ENTREGA (DELIVERY)'}</div>
        <div><strong>Cliente:</strong> ${escapeHtml(order.customerName || 'Cliente')}</div>
        ${order.customerPhone ? `<div><strong>Tel:</strong> ${escapeHtml(order.customerPhone)}</div>` : ''}
      </div>

      ${
        order.method === 'delivery' && (mode === 'customer' || mode === 'delivery')
          ? `
        <div class="divider-dashed"></div>
        <div class="block">
          <div class="section-title">ENDEREÇO DE ENTREGA</div>
          ${deliveryLines.map((l) => `<div class="addr-line">${escapeHtml(l)}</div>`).join('')}
          ${
            order.estimatedDeliveryText
              ? `<div class="muted">Previsão: ${escapeHtml(order.estimatedDeliveryText)}</div>`
              : ''
          }
        </div>
      `
          : ''
      }

      <div class="divider-dashed"></div>

      <div class="block">
        <div class="section-title">${mode === 'kitchen' ? 'ITENS PARA PREPARO' : 'ITENS DO PEDIDO'}</div>
        ${itemsHtml}
      </div>

      ${
        mode === 'kitchen'
          ? `
        <div class="divider-solid"></div>
        <div class="center total-kitchen">TOTAL DE UNIDADES: ${totalUnits}</div>
      `
          : `
        <div class="divider-dashed"></div>
        <div class="totals">
          ${
            mode === 'customer'
              ? `
            <div class="tot-row"><span>Subtotal</span><span>${escapeHtml(formatCurrencyBRL(order.totalValue || 0))}</span></div>
            <div class="tot-row">
              <span>Taxa de entrega</span>
              <span>${order.deliveryFee > 0 ? escapeHtml(formatCurrencyBRL(order.deliveryFee)) : order.method === 'delivery' ? 'GRÁTIS' : 'R$ 0,00'}</span>
            </div>
            ${
              order.discount > 0
                ? `<div class="tot-row"><span>Desconto${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</span><span>-${escapeHtml(formatCurrencyBRL(order.discount))}</span></div>`
                : ''
            }
          `
              : ''
          }
          <div class="divider-solid"></div>
          <div class="tot-row grand-total">
            <span>${mode === 'delivery' ? 'TOTAL A COBRAR' : 'TOTAL'}</span>
            <span>${escapeHtml(formatCurrencyBRL(total))}</span>
          </div>
        </div>

        <div class="divider-dashed"></div>

        <div class="block payment-box">
          <div><strong>Pagamento:</strong> ${escapeHtml(order.paymentMethod || 'A combinar')}</div>
          <div><strong>Situação:</strong> ${order.paymentStatus === 'paid' ? 'PAGO ONLINE / ANTECIPADO' : 'COBRAR NA ENTREGA / RETIRADA'}</div>
          ${
            change
              ? `
            <div class="change-alert">
              <div><strong>Troco para:</strong> ${escapeHtml(formatCurrencyBRL(change.changeForValue))}</div>
              <div><strong>LEVAR TROCO:</strong> ${escapeHtml(formatCurrencyBRL(change.changeDue))}</div>
            </div>
          `
              : order.changeFor?.trim()
                ? `<div><strong>Troco para:</strong> ${escapeHtml(order.changeFor.trim())}</div>`
                : ''
          }
        </div>
      `
      }

      ${
        qrDataUrl && qrCaption
          ? `
        <div class="divider-dashed"></div>
        <div class="center qr-box">
          <img src="${qrDataUrl}" alt="QR Code" class="qr-img" />
          <div class="qr-caption">${escapeHtml(qrCaption)}</div>
        </div>
      `
          : ''
      }

      ${
        mode === 'customer' && printerSettings.footerMessage?.trim()
          ? `
        <div class="divider-dashed"></div>
        <div class="center footer-msg">${escapeHtml(printerSettings.footerMessage.trim())}</div>
      `
          : ''
      }

      <div class="feed-spacer"></div>
    </section>
  `;
}

export async function printThermalReceiptViaBrowser(
  order: Order,
  settings: StoreSettings,
  printerSettings: ThermalPrinterSettings,
  modes: ReceiptTemplateMode[]
): Promise<void> {
  if (typeof document === 'undefined') return;

  const is58 = printerSettings.paperWidth === '58mm';
  const contentWidthMm = is58 ? 52 : 72;
  const baseFontPx =
    printerSettings.fontSize === 'compact'
      ? is58
        ? 10
        : 11
      : printerSettings.fontSize === 'large'
        ? is58
          ? 12.5
          : 14
        : is58
          ? 11
          : 12.5;

  const copies = Math.min(3, Math.max(1, printerSettings.copies || 1));
  const ticketBlocks: string[] = [];

  for (let c = 0; c < copies; c++) {
    for (const mode of modes) {
      let qrDataUrl: string | null = null;
      let qrCaption: string | null = null;
      if (printerSettings.showTrackingQrCode) {
        const qrPayload = getReceiptQrPayload(order, mode);
        if (qrPayload) {
          qrDataUrl = await generateQrDataUrl(qrPayload.url);
          qrCaption = qrPayload.caption;
        }
      }
      ticketBlocks.push(
        renderSingleTicketHtml(order, settings, printerSettings, mode, qrDataUrl, qrCaption)
      );
    }
  }

  const feedPaddingPx = Math.max(16, (printerSettings.feedLines || 4) * 10);

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Recibo #${escapeHtml(order.id)}</title>
<style>
  @page {
    size: ${printerSettings.paperWidth} auto;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: ${printerSettings.paperWidth};
    background: #FFFFFF;
    color: #000000;
    font-family: 'Courier New', 'Liberation Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: ${baseFontPx}px;
    line-height: 1.35;
  }
  .ticket {
    width: ${contentWidthMm}mm;
    margin: 0 auto;
    padding: 3mm 1mm 2mm;
    page-break-after: always;
    break-after: page;
  }
  .ticket:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .center { text-align: center; }
  .logo {
    max-width: ${is58 ? 24 : 32}mm;
    max-height: 16mm;
    object-fit: contain;
    margin: 0 auto 2mm;
    display: block;
    filter: grayscale(100%) contrast(150%);
  }
  .store-name {
    font-size: 1.25em;
    font-weight: 800;
    letter-spacing: 0.03em;
  }
  .muted { font-size: 0.88em; }
  .note {
    margin-top: 1.5mm;
    font-size: 0.8em;
    font-weight: 700;
  }
  .divider-solid {
    border-top: 1.5px solid #000;
    margin: 2.2mm 0;
  }
  .divider-dashed {
    border-top: 1px dashed #000;
    margin: 2.2mm 0;
  }
  .mode-badge {
    font-size: 0.92em;
    font-weight: 800;
    letter-spacing: 0.05em;
  }
  .order-number {
    font-size: 1.45em;
    font-weight: 900;
    margin: 1mm 0 0.5mm;
  }
  .meta-line { font-size: 0.92em; }
  .schedule-badge {
    margin-top: 1.5mm;
    padding: 1mm 1.5mm;
    border: 1.5px solid #000;
    font-weight: 800;
    display: inline-block;
  }
  .method-pill {
    font-weight: 800;
    font-size: 1.05em;
    margin-bottom: 1mm;
    padding: 0.8mm 1.5mm;
    border: 1px solid #000;
    text-align: center;
  }
  .section-title {
    font-weight: 800;
    font-size: 0.92em;
    margin-bottom: 1.2mm;
    letter-spacing: 0.04em;
  }
  .block { margin: 1mm 0; }
  .addr-line { font-weight: 600; }
  .item { margin-bottom: 1.8mm; }
  .item-kitchen { font-size: 1.15em; margin-bottom: 2.4mm; }
  .item-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 2mm;
  }
  .item-name { flex: 1; word-break: break-word; }
  .qty { font-size: 1.08em; }
  .item-price { white-space: nowrap; font-weight: 700; }
  .mod {
    padding-left: 3mm;
    font-size: 0.92em;
  }
  .obs {
    margin-top: 0.8mm;
    padding: 1mm 1.5mm;
    border: 1px dashed #000;
    font-weight: 800;
    font-size: 0.95em;
  }
  .tot-row {
    display: flex;
    justify-content: space-between;
    gap: 2mm;
    margin-bottom: 0.6mm;
  }
  .grand-total {
    font-size: 1.32em;
    font-weight: 900;
    margin-top: 1mm;
  }
  .total-kitchen {
    font-size: 1.18em;
    font-weight: 900;
  }
  .change-alert {
    margin-top: 1.5mm;
    padding: 1.2mm;
    border: 1.5px solid #000;
  }
  .qr-box { padding: 1mm 0; }
  .qr-img {
    width: ${is58 ? 26 : 32}mm;
    height: ${is58 ? 26 : 32}mm;
    display: block;
    margin: 0 auto 1mm;
  }
  .qr-caption { font-size: 0.82em; }
  .footer-msg {
    font-size: 0.92em;
    font-weight: 600;
    white-space: pre-wrap;
  }
  .feed-spacer {
    height: ${feedPaddingPx}px;
  }
</style>
</head>
<body>
${ticketBlocks.join('\n')}
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument || win?.document;
  if (!win || !doc) {
    iframe.remove();
    throw new Error('Não foi possível preparar o documento para impressão.');
  }

  doc.open();
  doc.write(html);
  doc.close();

  // Aguarda carregamento de imagens (logo + QR Code) antes de disparar print()
  await new Promise<void>((resolve) => {
    const imgs = Array.from(doc.images || []);
    if (imgs.length === 0) {
      setTimeout(resolve, 80);
      return;
    }
    let settled = 0;
    const done = () => {
      settled += 1;
      if (settled >= imgs.length) setTimeout(resolve, 60);
    };
    const fallbackTimer = setTimeout(resolve, 1200);
    imgs.forEach((img) => {
      if (img.complete) {
        done();
      } else {
        img.addEventListener('load', () => {
          clearTimeout(fallbackTimer);
          done();
        });
        img.addEventListener('error', () => {
          clearTimeout(fallbackTimer);
          done();
        });
      }
    });
  });

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.remove();
    }, 500);
  };

  win.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(cleanup, 60000);

  win.focus();
  win.print();
}

// ============================================================================
// HISTÓRICO DE IMPRESSÕES + DISPATCHER UNIFICADO
// ============================================================================

export function getReceiptPrintHistory(): ReceiptPrintRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRINT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordReceiptPrint(entry: Omit<ReceiptPrintRecord, 'id' | 'printedAt'>): ReceiptPrintRecord {
  const record: ReceiptPrintRecord = {
    ...entry,
    id: `prt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    printedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    const prev = getReceiptPrintHistory();
    const next = [record, ...prev].slice(0, MAX_PRINT_HISTORY);
    try {
      window.localStorage.setItem(PRINT_HISTORY_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('zapstore:receipt-printed', { detail: record }));
    } catch {
      // ignore storage quota errors
    }
  }
  return record;
}

export function getLastPrintForOrder(orderId: string): ReceiptPrintRecord | null {
  return getReceiptPrintHistory().find((r) => r.orderId === orderId) || null;
}

export async function printThermalReceipt(params: {
  order: Order;
  settings: StoreSettings;
  printerSettings?: Partial<ThermalPrinterSettings>;
  mode?: ReceiptTemplateMode | 'both';
  preferSerial?: boolean;
}): Promise<{ channel: 'serial' | 'browser'; record: ReceiptPrintRecord }> {
  const resolvedPrinter = normalizeThermalPrinterSettings({
    ...params.settings.receiptPrinter,
    ...params.printerSettings,
  });
  const requestedMode = params.mode || resolvedPrinter.defaultMode;
  const modes: ReceiptTemplateMode[] =
    requestedMode === 'both' ? ['customer', 'kitchen'] : [requestedMode];

  let channel: 'serial' | 'browser' = 'browser';

  if (params.preferSerial !== false && thermalSerialPrinter.isConnected()) {
    const bytes = buildEscPosBytes(params.order, params.settings, resolvedPrinter, modes);
    await thermalSerialPrinter.writeBytes(bytes);
    channel = 'serial';
  } else {
    await printThermalReceiptViaBrowser(params.order, params.settings, resolvedPrinter, modes);
    channel = 'browser';
  }

  const record = recordReceiptPrint({
    orderId: params.order.id,
    customerName: params.order.customerName || 'Cliente',
    mode: requestedMode,
    channel,
    paperWidth: resolvedPrinter.paperWidth,
    copies: resolvedPrinter.copies,
  });

  return { channel, record };
}

export function downloadEscPosFile(
  order: Order,
  settings: StoreSettings,
  printerSettings: ThermalPrinterSettings,
  mode: ReceiptTemplateMode | 'both'
): void {
  const modes: ReceiptTemplateMode[] = mode === 'both' ? ['customer', 'kitchen'] : [mode];
  const bytes = buildEscPosBytes(order, settings, printerSettings, modes);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `recibo-${order.id.slice(0, 10)}-${printerSettings.paperWidth}.bin`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
