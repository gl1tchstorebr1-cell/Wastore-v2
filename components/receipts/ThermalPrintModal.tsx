import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChefHat,
  Copy,
  Download,
  Layers,
  Printer,
  Receipt,
  Settings,
  Truck,
  Usb,
} from 'lucide-react';
import type { Order, ReceiptTemplateMode, ThermalPaperWidth } from '../../types';
import { useAppContext } from '../../store';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { Button } from '../admin/AdminUI';
import { ThermalReceiptPreview } from './ThermalReceiptPreview';
import {
  buildReceiptPlainText,
  downloadEscPosFile,
  normalizeThermalPrinterSettings,
  printThermalReceipt,
  thermalSerialPrinter,
} from '../../src/lib/thermalReceipt';

interface ThermalPrintModalProps {
  order: Order | null;
  onClose: () => void;
  initialMode?: ReceiptTemplateMode;
}

const MODE_OPTIONS: Array<{
  value: ReceiptTemplateMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'customer', label: 'Via Cliente', icon: Receipt },
  { value: 'kitchen', label: 'Cozinha', icon: ChefHat },
  { value: 'delivery', label: 'Entregador', icon: Truck },
];

export const ThermalPrintModal: React.FC<ThermalPrintModalProps> = ({
  order,
  onClose,
  initialMode,
}) => {
  const { settings } = useAppContext();
  const basePrinter = normalizeThermalPrinterSettings(settings.receiptPrinter);

  const [mode, setMode] = useState<ReceiptTemplateMode>(initialMode || basePrinter.defaultMode);
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(basePrinter.paperWidth);
  const [copies, setCopies] = useState<number>(basePrinter.copies);
  const [printing, setPrinting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [serialConnected, setSerialConnected] = useState(() => thermalSerialPrinter.isConnected());

  useEffect(() => {
    return thermalSerialPrinter.subscribe(() => {
      setSerialConnected(thermalSerialPrinter.isConnected());
    });
  }, []);

  useEffect(() => {
    if (order) {
      setMode(initialMode || basePrinter.defaultMode);
      setPaperWidth(basePrinter.paperWidth);
      setCopies(basePrinter.copies);
      setFeedback(null);
    }
  }, [order?.id, initialMode, basePrinter.defaultMode, basePrinter.paperWidth, basePrinter.copies]);

  if (!order) return null;

  const effectivePrinterSettings = {
    ...basePrinter,
    paperWidth,
    copies,
  };

  const handlePrint = async (targetMode: ReceiptTemplateMode | 'both') => {
    setPrinting(true);
    setFeedback(null);
    try {
      const result = await printThermalReceipt({
        order,
        settings,
        printerSettings: effectivePrinterSettings,
        mode: targetMode,
      });
      setFeedback(
        result.channel === 'serial'
          ? 'Enviado direto para a impressora térmica USB/Serial!'
          : 'Notinha enviada para impressão térmica.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao imprimir recibo.');
    } finally {
      setPrinting(false);
    }
  };

  const handleCopyText = async () => {
    const plain = buildReceiptPlainText(order, settings, effectivePrinterSettings, mode, false);
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback('Não foi possível copiar o texto automaticamente.');
    }
  };

  const handleDownloadBin = () => {
    downloadEscPosFile(order, settings, effectivePrinterSettings, mode);
    setFeedback('Arquivo ESC/POS (.bin) baixado para envio direto à impressora.');
  };

  return (
    <ResponsiveModal
      open={Boolean(order)}
      onClose={onClose}
      title={`Imprimir Notinha · #${order.id.slice(0, 10)}`}
      description={`${order.customerName} · Escolha o tipo de via e a largura da bobina`}
      size="lg"
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopyText}>
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copiado!' : 'Copiar texto'}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDownloadBin} title="Baixar comandos ESC/POS">
              <Download className="w-4 h-4" />
              ESC/POS
            </Button>
            <Link
              to="/admin/receipts"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 px-2 py-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              Configurar
            </Link>
          </div>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={printing}
              onClick={() => handlePrint('both')}
            >
              <Layers className="w-4 h-4" />
              Cliente + Cozinha
            </Button>
            <Button
              size="sm"
              disabled={printing}
              onClick={() => handlePrint(mode)}
            >
              <Printer className="w-4 h-4" />
              {printing ? 'Imprimindo...' : `Imprimir ${MODE_OPTIONS.find((m) => m.value === mode)?.label}`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Barra de controles rápidos */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700">
          {/* Tipo de via */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Bobina + Cópias */}
          <div className="flex items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              {(['58mm', '80mm'] as ThermalPaperWidth[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPaperWidth(w)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    paperWidth === w
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'text-gray-600 dark:text-slate-300'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>

            <select
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value) || 1)}
              aria-label="Número de cópias"
              className="h-8 px-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-gray-700 dark:text-slate-200"
            >
              <option value={1}>1 cópia</option>
              <option value={2}>2 cópias</option>
              <option value={3}>3 cópias</option>
            </select>
          </div>
        </div>

        {/* Status de impressora USB direta */}
        {serialConnected && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <Usb className="w-4 h-4 shrink-0" />
            <span>
              Impressora térmica direta conectada ({thermalSerialPrinter.getLabel() || 'USB/Serial'}).
              A impressão será enviada instantaneamente via ESC/POS.
            </span>
          </div>
        )}

        {feedback && (
          <div className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 text-xs font-medium text-blue-800 dark:text-blue-200">
            {feedback}
          </div>
        )}

        {/* Área de pré-visualização térmica */}
        <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 py-6 px-4 flex justify-center overflow-x-auto">
          <ThermalReceiptPreview
            order={order}
            settings={settings}
            printerSettings={effectivePrinterSettings}
            mode={mode}
          />
        </div>
      </div>
    </ResponsiveModal>
  );
};
