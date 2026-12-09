import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ExternalLink,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  Send,
  Truck,
} from 'lucide-react';
import {
  buildCustomerTelUrl,
  buildDeliveryDriverWhatsAppUrl,
  buildMapsEmbedUrl,
  buildMapsSearchUrl,
  buildWazeUrl,
  formatDeliveryAddressParts,
  hasValidDeliveryCoordinates,
} from '@rules';
import type { Order } from '../../types';
import { Badge, Button } from './AdminUI';

interface OrderDeliveryBlockProps {
  order: Order;
  /** Permite forçar o mapa aberto inicialmente (ex.: modal dedicado de entrega no desktop) */
  defaultMapOpenOnDesktop?: boolean;
}

function getInitialMapOpen(defaultMapOpenOnDesktop: boolean): boolean {
  if (!defaultMapOpenOnDesktop) return false;
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 640;
}

export const OrderDeliveryBlock: React.FC<OrderDeliveryBlockProps> = ({
  order,
  defaultMapOpenOnDesktop = true,
}) => {
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showMap, setShowMap] = useState<boolean>(() =>
    getInitialMapOpen(defaultMapOpenOnDesktop)
  );
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    setCopiedAddress(false);
    setShowMap(getInitialMapOpen(defaultMapOpenOnDesktop));
    setMapLoaded(false);
    setMapError(false);
  }, [order.id, defaultMapOpenOnDesktop]);

  const addressParts = useMemo(
    () =>
      formatDeliveryAddressParts({
        address: order.address,
        deliveryDetails: order.deliveryDetails,
      }),
    [order.address, order.deliveryDetails]
  );

  const locationSource = useMemo(
    () => ({
      address: order.address,
      deliveryDetails: order.deliveryDetails,
      deliveryLocation: order.deliveryLocation,
    }),
    [order.address, order.deliveryDetails, order.deliveryLocation]
  );

  const hasGps = hasValidDeliveryCoordinates(order.deliveryLocation);
  const mapsSearchUrl = useMemo(() => buildMapsSearchUrl(locationSource), [locationSource]);
  const mapsEmbedUrl = useMemo(() => buildMapsEmbedUrl(locationSource), [locationSource]);
  const wazeUrl = useMemo(() => buildWazeUrl(locationSource), [locationSource]);
  const telUrl = useMemo(() => buildCustomerTelUrl(order.customerPhone), [order.customerPhone]);
  const driverWhatsAppUrl = useMemo(() => buildDeliveryDriverWhatsAppUrl(order), [order]);

  // Exibe exclusivamente em pedidos de entrega
  if (order.method !== 'delivery') {
    return null;
  }

  const handleCopyAddress = async () => {
    const textToCopy = addressParts.full;
    if (!textToCopy) return;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2200);
    } catch {
      setCopiedAddress(false);
    }
  };

  return (
    <section
      aria-label="Informações de entrega"
      className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50/80 dark:bg-slate-800/60 p-3.5 sm:p-4 space-y-3.5"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-slate-100">
              Entrega
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              Endereço e navegação para o entregador
            </p>
          </div>
        </div>

        {hasGps && order.deliveryLocation && (
          <Badge
            tone="success"
            className="inline-flex items-center gap-1 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <LocateFixed className="w-3 h-3" />
            <span>
              GPS preciso
              {typeof order.deliveryLocation.accuracy === 'number'
                ? ` (±${Math.round(order.deliveryLocation.accuracy)}m)`
                : ''}
            </span>
          </Badge>
        )}
      </div>

      {/* Endereço formatado */}
      <div className="rounded-xl bg-white dark:bg-slate-900/80 border border-gray-100 dark:border-slate-700/80 p-3 space-y-2 text-xs">
        {addressParts.hasAddress ? (
          <>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1 flex-1">
                {addressParts.streetLine && (
                  <p className="font-semibold text-sm text-gray-900 dark:text-slate-100 break-words leading-snug">
                    {addressParts.streetLine}
                    {addressParts.complement ? ` · ${addressParts.complement}` : ''}
                  </p>
                )}

                {(addressParts.neighborhood || addressParts.cityState || addressParts.zipCode) && (
                  <p className="text-gray-600 dark:text-slate-300 break-words">
                    {[
                      addressParts.neighborhood,
                      addressParts.cityState,
                      addressParts.zipCode ? `CEP ${addressParts.zipCode}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                {addressParts.landmark && (
                  <p className="text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-lg px-2.5 py-1.5 break-words">
                    <span className="font-semibold">Referência:</span> {addressParts.landmark}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="text-gray-500 dark:text-slate-400">
            Endereço não informado neste pedido.
          </p>
        )}

        {hasGps && order.deliveryLocation && (
          <p className="text-[11px] font-mono text-gray-500 dark:text-slate-400 pt-1 border-t border-gray-100 dark:border-slate-800 tabular-nums">
            Coordenadas: {order.deliveryLocation.lat.toFixed(6)},{' '}
            {order.deliveryLocation.lng.toFixed(6)}
          </p>
        )}
      </div>

      {/* Ações rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => void handleCopyAddress()}
          disabled={!addressParts.hasAddress}
          className={`w-full min-h-[44px] text-xs dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 ${
            copiedAddress
              ? '!border-emerald-300 !bg-emerald-50 !text-emerald-700 dark:!bg-emerald-950/60 dark:!border-emerald-700 dark:!text-emerald-300'
              : ''
          }`}
        >
          {copiedAddress ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              <span>Endereço copiado!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" />
              <span>Copiar endereço</span>
            </>
          )}
        </Button>

        {telUrl && (
          <a
            href={telUrl}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Phone className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>Ligar para o cliente</span>
          </a>
        )}

        {mapsSearchUrl && (
          <a
            href={mapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Navigation className="w-4 h-4 shrink-0" />
            <span>Abrir no Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </a>
        )}

        {wazeUrl && (
          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>Abrir no Waze</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </a>
        )}

        <a
          href={driverWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sm:col-span-2 w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>Enviar para o entregador (WhatsApp)</span>
        </a>
      </div>

      {/* Prévia de mapa embutido (recolhido por padrão no mobile) */}
      {mapsEmbedUrl && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setShowMap((prev) => !prev);
              setMapError(false);
            }}
            aria-expanded={showMap}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <span className="inline-flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-gray-500 dark:text-slate-400" />
              <span>{showMap ? 'Ocultar mapa' : 'Ver mapa'}</span>
            </span>
            {showMap ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>

          {showMap && (
            <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-900">
              {!mapError ? (
                <>
                  {!mapLoaded && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100/90 dark:bg-slate-900/90 text-xs text-gray-500 dark:text-slate-400 pointer-events-none">
                      Carregando prévia do mapa...
                    </div>
                  )}
                  <iframe
                    src={mapsEmbedUrl}
                    title={`Mapa de entrega do pedido ${order.id}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    onLoad={() => setMapLoaded(true)}
                    onError={() => setMapError(true)}
                    className="w-full h-52 sm:h-60 border-0 block"
                  />
                </>
              ) : (
                <div className="p-5 text-center space-y-2.5">
                  <MapPin className="w-6 h-6 text-gray-400 dark:text-slate-500 mx-auto" />
                  <p className="text-xs font-medium text-gray-600 dark:text-slate-300">
                    Não foi possível carregar a prévia do mapa aqui.
                  </p>
                  {mapsSearchUrl && (
                    <a
                      href={mapsSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Abrir diretamente no Google Maps</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
