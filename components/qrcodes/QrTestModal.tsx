import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Moon,
  ShieldCheck,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import type {
  QrCodeMode,
  QrCodeType,
  QrDesignConfig,
  QrValidationResult,
} from '../../packages/shared-types/qrcode';
import { QR_TYPE_LABELS } from '../../src/lib/qrcodes/qrContentBuilders';
import { QrSvgPreview } from './QrSvgPreview';

interface QrTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  qrType: QrCodeType;
  mode: QrCodeMode;
  encodedContent: string;
  targetUrl: string | null;
  resourceLabel: string | null;
  storeName: string;
  design: QrDesignConfig;
  validation: QrValidationResult;
  onDownloadPng?: () => void;
}

export const QrTestModal: React.FC<QrTestModalProps> = ({
  isOpen,
  onClose,
  name,
  qrType,
  mode,
  encodedContent,
  targetUrl,
  resourceLabel,
  storeName,
  design,
  validation,
  onDownloadPng,
}) => {
  const [darkStage, setDarkStage] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPix = qrType === 'pix';
  const isVCard = qrType === 'contact';
  const isOpenableUrl =
    Boolean(targetUrl) && (targetUrl!.startsWith('https://') || targetUrl!.startsWith('http://'));

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Silencioso se o navegador bloquear clipboard
    }
  };

  const statusTone =
    validation.status === 'excellent'
      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60'
      : validation.status === 'adequate'
      ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/60'
      : validation.status === 'invalid'
      ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/60'
      : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60';

  const StatusIcon =
    validation.status === 'excellent' || validation.status === 'adequate'
      ? CheckCircle2
      : validation.status === 'invalid'
      ? XCircle
      : AlertTriangle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-test-modal-title"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="qr-test-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate"
            >
              Testar QR Code
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {name || 'QR Code da Loja'} · {QR_TYPE_LABELS[qrType]} ·{' '}
              {mode === 'dynamic' ? 'Dinâmico' : 'Estático'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Fechar teste do QR Code"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 max-h-[80vh] overflow-y-auto">
          {/* Coluna Esquerda: Palco para escanear com a câmera do celular */}
          <div className="p-5 flex flex-col items-center justify-center gap-4">
            <div className="w-full flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Aponte a câmera do celular para validar</span>
              <button
                type="button"
                onClick={() => setDarkStage((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {darkStage ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {darkStage ? 'Fundo claro' : 'Fundo escuro'}
              </button>
            </div>

            <div
              className={`w-full rounded-2xl p-6 flex items-center justify-center border transition-colors ${
                darkStage
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-slate-50 border-slate-200/80'
              }`}
            >
              <div className="w-full max-w-[260px]">
                <QrSvgPreview
                  content={encodedContent}
                  design={design}
                  renderSize={640}
                  alt={`QR Code ${name}`}
                />
              </div>
            </div>

            {/* Indicador de legibilidade */}
            <div className={`w-full rounded-xl border px-3.5 py-3 ${statusTone}`}>
              <div className="flex items-center gap-2 font-medium text-sm">
                <StatusIcon className="w-4 h-4 shrink-0" />
                <span>{validation.statusLabel}</span>
              </div>
              <div className="mt-1.5 text-xs opacity-90 tabular-nums">
                Contraste {validation.contrastRatio.toFixed(1)}:1 · Correção ECC {validation.effectiveEcc} ·
                Densidade{' '}
                {validation.densityLevel === 'low'
                  ? 'baixa'
                  : validation.densityLevel === 'medium'
                  ? 'média'
                  : 'alta'}
              </div>
            </div>
          </div>

          {/* Coluna Direita: Diagnóstico, Destino e Payload */}
          <div className="p-5 flex flex-col gap-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Resumo da leitura
              </h3>
              <dl className="mt-2 space-y-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Loja</dt>
                  <dd className="text-slate-900 dark:text-white font-medium text-right truncate">
                    {storeName}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Recurso</dt>
                  <dd className="text-slate-900 dark:text-white text-right truncate">
                    {resourceLabel || QR_TYPE_LABELS[qrType]}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Modo</dt>
                  <dd className="text-slate-900 dark:text-white text-right">
                    {mode === 'dynamic'
                      ? 'Dinâmico (editável após impressão)'
                      : 'Estático (conteúdo direto no código)'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Conteúdo codificado */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {isPix ? 'Código PIX Copia e Cola' : isVCard ? 'Cartão de contato (vCard 3.0)' : 'Conteúdo codificado'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(encodedContent, 'encoded')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedField === 'encoded' ? 'Copiado!' : isPix ? 'Copiar PIX' : 'Copiar'}
                </button>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 font-mono text-xs text-slate-700 dark:text-slate-200 break-all max-h-28 overflow-y-auto">
                {encodedContent || '—'}
              </div>
            </div>

            {/* Destino final quando dinâmico */}
            {mode === 'dynamic' && targetUrl && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Destino final configurado
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(targetUrl, 'target')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedField === 'target' ? 'Copiado!' : 'Copiar URL'}
                  </button>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-700 dark:text-slate-200 break-all">
                  {targetUrl}
                </div>
              </div>
            )}

            {/* Diagnóstico de alertas/erros */}
            {validation.issues.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Verificações de leitura
                </h3>
                <ul className="space-y-1.5">
                  {validation.issues.map((issue) => (
                    <li
                      key={`${issue.code}-${issue.message}`}
                      className={`text-xs rounded-lg px-3 py-2 border ${
                        issue.severity === 'error'
                          ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300'
                          : issue.severity === 'warning'
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isPix
                    ? 'Padrão EMVCo BR Code válido com verificador CRC16. Abra o app do seu banco e escaneie ou cole o código PIX para testar.'
                    : 'Estrutura, contraste e margem segura validados. Pronto para impressão e compartilhamento digital.'}
                </span>
              </div>
            )}

            {/* Ações */}
            <div className="mt-auto pt-2 flex flex-wrap items-center gap-2">
              {isOpenableUrl && (
                <a
                  href={targetUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir conteúdo
                </a>
              )}
              {isPix && (
                <button
                  type="button"
                  onClick={() => handleCopy(encodedContent, 'pix-cta')}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-4 h-4" />
                  {copiedField === 'pix-cta' ? 'Código PIX copiado!' : 'Copiar PIX para testar'}
                </button>
              )}
              {onDownloadPng && (
                <button
                  type="button"
                  onClick={onDownloadPng}
                  disabled={!validation.isValid}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Baixar PNG
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
