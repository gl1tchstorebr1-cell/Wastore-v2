import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export interface ReceiptItem {
  quantity: number;
  name: string;
  description?: string;
  unitPrice: number;
}

export interface ReceiptProps {
  storeName: string;
  logoUrl?: string;
  storeInfo?: string;
  unit?: string;
  orderId?: string;
  createdAt?: string; // ISO; when absent, receipt is a live draft
  status: string;
  items: ReceiptItem[];
  subtotal: number;
  discount?: number;
  surcharge?: number;
  deliveryFee?: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  paidValue?: number;
  change?: number;
  method?: 'delivery' | 'pickup';
  qrUrl?: string;
  accentColor?: string;
  children?: React.ReactNode; // action area (e.g. finalize button)
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

const authCode = (seed: string) => {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0').replace(/(.{4})/, '$1-');
};

export const Receipt: React.FC<ReceiptProps> = (p) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (p.createdAt) return;
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, [p.createdAt]);
  const date = p.createdAt ? new Date(p.createdAt) : now;
  const dateStr = date.toLocaleDateString('pt-BR', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tzLabel = new Intl.DateTimeFormat('pt-BR', { timeZone: tz, timeZoneName: 'short' }).formatToParts(date).find(x => x.type === 'timeZoneName')?.value;
  const accent = p.accentColor || '#1D4ED8';

  const Row = ({ label, value, className = '' }: { label: string; value: React.ReactNode; className?: string }) => (
    <div className="flex justify-between gap-4 text-[13px] py-1">
      <span className="text-gray-500">{label}</span>
      <span className={`text-right font-medium text-gray-900 tabular-nums ${className}`}>{value}</span>
    </div>
  );
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="receipt-section py-5 border-t border-dashed border-gray-200">
      <h4 className="text-[11px] font-semibold tracking-[0.14em] text-gray-400 mb-3">{title}</h4>
      {children}
    </section>
  );

  return (
    <article className="receipt-doc bg-[#fffdf7] rounded-2xl border border-gray-200/70 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.18)] px-6 sm:px-10 py-8 sm:py-10 font-cal text-gray-900">
      <header className="text-center pb-6">
        {p.logoUrl && <img src={p.logoUrl} alt="" className="mx-auto h-16 w-16 rounded-xl object-cover mb-4" />}
        <h3 className="text-2xl sm:text-[28px] font-bold tracking-tight leading-tight">{p.storeName}</h3>
        {p.storeInfo && <p className="text-xs text-gray-500 mt-1">{p.storeInfo}</p>}
        <div className="inline-flex items-center gap-2 mt-4 px-3 py-1 rounded-full border border-gray-200 text-[11px] font-semibold tracking-[0.18em] text-gray-600">
          {p.createdAt ? 'COMPROVANTE DE PEDIDO' : 'PRÉ-VISUALIZAÇÃO'}
        </div>
      </header>

      <Section title="Dados da operação">
        <Row label="Nº do pedido" value={p.orderId ? `#${p.orderId}` : 'Gerado ao finalizar'} className="font-mono" />
        <Row label="Data" value={dateStr} />
        <Row label="Horário" value={timeStr} className="font-mono" />
        <Row label="Fuso horário" value={`${tz}${tzLabel ? ` (${tzLabel})` : ''}`} />
        <Row label="Status" value={<span style={{ color: accent }}>{p.status}</span>} />
        {p.method && <Row label="Modalidade" value={p.method === 'delivery' ? 'Entrega' : 'Retirada no balcão'} />}
        {p.unit && <Row label="Unidade" value={p.unit} />}
      </Section>

      <Section title="Itens">
        <div className="grid grid-cols-[auto_1fr_auto] gap-x-3 text-[11px] text-gray-400 pb-2 border-b border-gray-100">
          <span>Qtd</span><span>Produto</span><span className="text-right">Total</span>
        </div>
        {p.items.length === 0 && <p className="text-sm text-gray-400 py-3">Nenhum item.</p>}
        {p.items.map((it, i) => (
          <div key={i} className="grid grid-cols-[auto_1fr_auto] gap-x-3 py-3 border-b border-gray-100 last:border-0 receipt-item">
            <span className="text-[13px] font-semibold tabular-nums w-7">{it.quantity}×</span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-snug">{it.name}</p>
              {it.description && <p className="text-[11px] text-gray-500 leading-snug mt-0.5">{it.description}</p>}
              <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums">{brl(it.unitPrice)} / un.</p>
            </div>
            <span className="text-[13px] font-semibold text-right tabular-nums">{brl(it.unitPrice * it.quantity)}</span>
          </div>
        ))}
      </Section>

      <Section title="Resumo financeiro">
        <Row label="Subtotal" value={brl(p.subtotal)} />
        {!!p.discount && <Row label="Descontos" value={`− ${brl(p.discount)}`} className="text-emerald-700" />}
        {!!p.surcharge && <Row label="Acréscimos" value={brl(p.surcharge)} />}
        {p.method === 'delivery' && <Row label="Taxa de entrega" value={p.deliveryFee ? brl(p.deliveryFee) : 'Grátis'} />}
        <div className="flex justify-between items-end mt-3 pt-4 border-t border-gray-900">
          <span className="text-base font-semibold">Total</span>
          <span className="text-3xl font-bold tracking-tight tabular-nums" style={{ color: accent }}>{brl(p.total)}</span>
        </div>
      </Section>

      <Section title="Pagamento">
        <Row label="Método" value={p.paymentMethod} />
        <Row label="Status" value={p.paymentStatus} />
        {p.paidValue !== undefined && <Row label="Valor pago" value={brl(p.paidValue)} />}
        {!!p.change && <Row label="Troco" value={brl(p.change)} />}
      </Section>

      {p.children && <div className="receipt-actions pt-2 pb-4">{p.children}</div>}

      <footer className="text-center pt-5 border-t border-dashed border-gray-200">
        {p.qrUrl && (
          <div className="inline-block p-2 bg-white rounded-lg border border-gray-100 mb-3">
            <QRCodeSVG value={p.qrUrl} size={96} level="M" />
          </div>
        )}
        {p.orderId && (
          <p className="text-[11px] text-gray-400 font-mono">Autenticação: {authCode(`${p.orderId}|${p.createdAt}|${p.total}`)}</p>
        )}
        <p className="text-sm font-medium text-gray-700 mt-3">Obrigado pela preferência!</p>
        <p className="text-[11px] text-gray-400 mt-1">{p.storeName}{p.storeInfo ? ` · ${p.storeInfo}` : ''}</p>
      </footer>
    </article>
  );
};
