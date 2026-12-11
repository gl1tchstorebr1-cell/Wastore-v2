import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type {
  Order,
  ReceiptTemplateMode,
  StoreSettings,
  ThermalPrinterSettings,
} from '../../types';
import {
  calculateReceiptChange,
  formatCurrencyBRL,
  formatOrderDeliveryLines,
  formatStoreAddressLine,
  getItemUnitPrice,
  getReceiptQrPayload,
  getTicketModeLabel,
} from '../../src/lib/thermalReceipt';

interface ThermalReceiptPreviewProps {
  order: Order;
  settings: StoreSettings;
  printerSettings: ThermalPrinterSettings;
  mode: ReceiptTemplateMode;
}

const SERRATED_EDGE_CLIP =
  'polygon(0% 0%, 2.5% 8px, 5% 0%, 7.5% 8px, 10% 0%, 12.5% 8px, 15% 0%, 17.5% 8px, 20% 0%, 22.5% 8px, 25% 0%, 27.5% 8px, 30% 0%, 32.5% 8px, 35% 0%, 37.5% 8px, 40% 0%, 42.5% 8px, 45% 0%, 47.5% 8px, 50% 0%, 52.5% 8px, 55% 0%, 57.5% 8px, 60% 0%, 62.5% 8px, 65% 0%, 67.5% 8px, 70% 0%, 72.5% 8px, 75% 0%, 77.5% 8px, 80% 0%, 82.5% 8px, 85% 0%, 87.5% 8px, 90% 0%, 92.5% 8px, 95% 0%, 97.5% 8px, 100% 0%, 100% 100%, 0% 100%)';

const SERRATED_BOTTOM_CLIP =
  'polygon(0% 0%, 100% 0%, 100% calc(100% - 8px), 97.5% 100%, 95% calc(100% - 8px), 92.5% 100%, 90% calc(100% - 8px), 87.5% 100%, 85% calc(100% - 8px), 82.5% 100%, 80% calc(100% - 8px), 77.5% 100%, 75% calc(100% - 8px), 72.5% 100%, 70% calc(100% - 8px), 67.5% 100%, 65% calc(100% - 8px), 62.5% 100%, 60% calc(100% - 8px), 57.5% 100%, 55% calc(100% - 8px), 52.5% 100%, 50% calc(100% - 8px), 47.5% 100%, 45% calc(100% - 8px), 42.5% 100%, 40% calc(100% - 8px), 37.5% 100%, 35% calc(100% - 8px), 32.5% 100%, 30% calc(100% - 8px), 27.5% 100%, 25% calc(100% - 8px), 22.5% 100%, 20% calc(100% - 8px), 17.5% 100%, 15% calc(100% - 8px), 12.5% 100%, 10% calc(100% - 8px), 7.5% 100%, 5% calc(100% - 8px), 2.5% 100%, 0% calc(100% - 8px))';

export const ThermalReceiptPreview: React.FC<ThermalReceiptPreviewProps> = ({
  order,
  settings,
  printerSettings,
  mode,
}) => {
  const is58 = printerSettings.paperWidth === '58mm';
  const widthClass = is58 ? 'w-[258px]' : 'w-[336px]';
  const fontSizeClass =
    printerSettings.fontSize === 'compact'
      ? is58
        ? 'text-[10px]'
        : 'text-[11px]'
      : printerSettings.fontSize === 'large'
        ? is58
          ? 'text-[12.5px]'
          : 'text-[14px]'
        : is58
          ? 'text-[11px]'
          : 'text-[12px]';

  const storeName = (order.storeName || settings.name || 'Minha Loja').toUpperCase();
  const logoSrc = order.storeLogoUrl || settings.logoUrl;
  const showLogo = printerSettings.showLogo && mode !== 'kitchen' && Boolean(logoSrc);
  const storeAddr = formatStoreAddressLine(settings);
  const deliveryLines = formatOrderDeliveryLines(order);
  const created = new Date(order.createdAt);
  const dateStr = created.toLocaleDateString('pt-BR');
  const timeStr = created.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const total = typeof order.finalValue === 'number' ? order.finalValue : order.totalValue || 0;
  const change = calculateReceiptChange(order);
  const showPrices =
    mode === 'customer' || (mode === 'kitchen' && printerSettings.showItemPricesOnKitchen);
  const totalUnits = (order.items || []).reduce((acc, i) => acc + (Number(i.quantity) || 1), 0);
  const qrPayload = printerSettings.showTrackingQrCode ? getReceiptQrPayload(order, mode) : null;

  return (
    <div className="flex flex-col items-center">
      {/* Indicador da bobina */}
      <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono font-semibold">
          Bobina {printerSettings.paperWidth}
        </span>
        <span>·</span>
        <span>{is58 ? '32 colunas' : '48 colunas'}</span>
      </div>

      {/* Papel térmico com picote superior e inferior */}
      <div className={`${widthClass} max-w-full drop-shadow-[0_14px_28px_rgba(15,23,42,0.18)] transition-all duration-200`}>
        {/* Picote superior */}
        <div
          className="h-2.5 w-full bg-[#FFFDF7]"
          style={{ clipPath: SERRATED_EDGE_CLIP }}
          aria-hidden="true"
        />

        {/* Corpo da notinha (sempre papel claro + tinta preta, mesmo no dark mode) */}
        <div
          className={`bg-[#FFFDF7] text-neutral-950 font-mono leading-[1.35] px-4 py-3 ${fontSizeClass} select-text`}
          style={{ color: '#0a0a0a', backgroundColor: '#FFFDF7' }}
        >
          {/* Cabeçalho da loja */}
          <div className="text-center space-y-0.5">
            {showLogo && (
              <img
                src={logoSrc}
                alt={storeName}
                className="mx-auto mb-2 max-h-12 max-w-[110px] object-contain grayscale contrast-150"
              />
            )}
            <p className="font-black text-[1.22em] tracking-wide leading-tight">{storeName}</p>
            {mode !== 'kitchen' &&
              printerSettings.showStoreDocument &&
              settings.adminDocNumber?.trim() && (
                <p className="text-[0.88em] text-neutral-700">
                  {settings.adminDocType || 'CNPJ'}: {settings.adminDocNumber.trim()}
                </p>
              )}
            {mode !== 'kitchen' && printerSettings.showStoreAddress && storeAddr && (
              <p className="text-[0.88em] text-neutral-700">{storeAddr}</p>
            )}
            {mode !== 'kitchen' &&
              printerSettings.showStoreWhatsapp &&
              (order.storeWhatsapp || settings.whatsapp) && (
                <p className="text-[0.88em] text-neutral-700">
                  WhatsApp: {order.storeWhatsapp || settings.whatsapp}
                </p>
              )}
            {mode !== 'kitchen' && printerSettings.headerNote?.trim() && (
              <p className="pt-1 text-[0.78em] font-bold tracking-tight text-neutral-800">
                {printerSettings.headerNote.trim()}
              </p>
            )}
          </div>

          <div className="border-t-2 border-neutral-950 my-2.5" />

          {/* Identificação do pedido */}
          <div className="text-center space-y-0.5">
            <p className="font-extrabold text-[0.9em] tracking-wider">
              {getTicketModeLabel(mode)}
            </p>
            <p className="font-black text-[1.42em] tracking-tight">
              PEDIDO #{order.id.slice(0, 12).toUpperCase()}
            </p>
            <p className="text-[0.9em] text-neutral-700">
              {dateStr} às {timeStr}
            </p>
            {order.scheduledFor && (
              <div className="mt-1.5 inline-block border-2 border-neutral-950 px-2 py-0.5 font-extrabold text-[0.92em]">
                AGENDADO: {order.scheduledFor}
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-neutral-800 my-2.5" />

          {/* Modalidade e cliente */}
          <div className="space-y-1">
            <div className="border border-neutral-950 py-1 px-2 text-center font-extrabold text-[1.02em] tracking-wide">
              {order.method === 'pickup' ? 'RETIRADA NO BALCÃO' : 'ENTREGA (DELIVERY)'}
            </div>
            <p>
              <span className="font-bold">Cliente:</span> {order.customerName || 'Cliente'}
            </p>
            {order.customerPhone && (
              <p>
                <span className="font-bold">Tel:</span> {order.customerPhone}
              </p>
            )}
          </div>

          {/* Endereço de entrega */}
          {order.method === 'delivery' && (mode === 'customer' || mode === 'delivery') && (
            <>
              <div className="border-t border-dashed border-neutral-800 my-2.5" />
              <div className="space-y-0.5">
                <p className="font-extrabold text-[0.9em] tracking-wider">ENDEREÇO DE ENTREGA</p>
                {deliveryLines.map((line, idx) => (
                  <p key={idx} className="font-semibold">
                    {line}
                  </p>
                ))}
                {order.estimatedDeliveryText && (
                  <p className="text-[0.88em] text-neutral-700">
                    Previsão: {order.estimatedDeliveryText}
                  </p>
                )}
              </div>
            </>
          )}

          <div className="border-t border-dashed border-neutral-800 my-2.5" />

          {/* Itens */}
          <div className="space-y-2">
            <p className="font-extrabold text-[0.9em] tracking-wider">
              {mode === 'kitchen' ? 'ITENS PARA PREPARO' : 'ITENS DO PEDIDO'}
            </p>
            {(order.items || []).map((item, idx) => {
              const qty = Number(item.quantity) || 1;
              const lineTotal = getItemUnitPrice(item) * qty;
              return (
                <div
                  key={`${item.id || item.name}-${idx}`}
                  className={mode === 'kitchen' ? 'text-[1.12em] space-y-0.5' : 'space-y-0.5'}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex-1 break-words">
                      <strong className="font-black">{qty}x</strong> {item.name}
                    </span>
                    {showPrices && (
                      <span className="font-bold whitespace-nowrap tabular-nums">
                        {formatCurrencyBRL(lineTotal)}
                      </span>
                    )}
                  </div>
                  {item.chosenModifiers &&
                    item.chosenModifiers.map((mod, mIdx) => (
                      <p key={mIdx} className="pl-3 text-[0.9em] text-neutral-800">
                        + {mod.optionName}
                        {showPrices && mode === 'customer' && mod.price > 0
                          ? ` (+${formatCurrencyBRL(mod.price)})`
                          : ''}
                      </p>
                    ))}
                  {item.observations?.trim() && (
                    <div className="mt-1 border border-dashed border-neutral-900 px-1.5 py-0.5 font-extrabold text-[0.92em]">
                      OBS: {item.observations.trim()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Totais e pagamento */}
          {mode === 'kitchen' ? (
            <>
              <div className="border-t-2 border-neutral-950 my-2.5" />
              <p className="text-center font-black text-[1.15em]">
                TOTAL DE UNIDADES: {totalUnits}
              </p>
            </>
          ) : (
            <>
              <div className="border-t border-dashed border-neutral-800 my-2.5" />
              <div className="space-y-0.5">
                {mode === 'customer' && (
                  <>
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatCurrencyBRL(order.totalValue || 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxa de entrega</span>
                      <span className="tabular-nums">
                        {order.deliveryFee > 0
                          ? formatCurrencyBRL(order.deliveryFee)
                          : order.method === 'delivery'
                            ? 'GRÁTIS'
                            : 'R$ 0,00'}
                      </span>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between">
                        <span>
                          Desconto{order.couponCode ? ` (${order.couponCode})` : ''}
                        </span>
                        <span className="tabular-nums">-{formatCurrencyBRL(order.discount)}</span>
                      </div>
                    )}
                  </>
                )}
                <div className="border-t-2 border-neutral-950 my-1.5" />
                <div className="flex justify-between font-black text-[1.3em]">
                  <span>{mode === 'delivery' ? 'TOTAL A COBRAR' : 'TOTAL'}</span>
                  <span className="tabular-nums">{formatCurrencyBRL(total)}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-neutral-800 my-2.5" />

              <div className="space-y-0.5">
                <p>
                  <span className="font-bold">Pagamento:</span>{' '}
                  {order.paymentMethod || 'A combinar'}
                </p>
                <p>
                  <span className="font-bold">Situação:</span>{' '}
                  {order.paymentStatus === 'paid'
                    ? 'PAGO ONLINE / ANTECIPADO'
                    : 'COBRAR NA ENTREGA / RETIRADA'}
                </p>
                {change ? (
                  <div className="mt-1.5 border-2 border-neutral-950 p-1.5 space-y-0.5">
                    <p>
                      <span className="font-bold">Troco para:</span>{' '}
                      {formatCurrencyBRL(change.changeForValue)}
                    </p>
                    <p className="font-black text-[1.08em]">
                      LEVAR TROCO: {formatCurrencyBRL(change.changeDue)}
                    </p>
                  </div>
                ) : order.changeFor?.trim() ? (
                  <p>
                    <span className="font-bold">Troco para:</span> {order.changeFor.trim()}
                  </p>
                ) : null}
              </div>
            </>
          )}

          {/* QR Code de rastreio ou rota no Google Maps */}
          {qrPayload && (
            <>
              <div className="border-t border-dashed border-neutral-800 my-2.5" />
              <div className="flex flex-col items-center text-center py-1">
                <div className="bg-white p-1.5 rounded">
                  <QRCodeSVG
                    value={qrPayload.url}
                    size={is58 ? 88 : 108}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                  />
                </div>
                <p className="mt-1.5 text-[0.82em] text-neutral-800">{qrPayload.caption}</p>
              </div>
            </>
          )}

          {/* Rodapé customizado */}
          {mode === 'customer' && printerSettings.footerMessage?.trim() && (
            <>
              <div className="border-t border-dashed border-neutral-800 my-2.5" />
              <p className="text-center font-semibold text-[0.9em] whitespace-pre-wrap">
                {printerSettings.footerMessage.trim()}
              </p>
            </>
          )}

          <div className="h-3" />
        </div>

        {/* Picote inferior */}
        <div
          className="h-2.5 w-full bg-[#FFFDF7]"
          style={{ clipPath: SERRATED_BOTTOM_CLIP }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
