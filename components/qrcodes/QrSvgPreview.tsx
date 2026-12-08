import React, { useMemo } from 'react';
import type {
  QrBodyStyle,
  QrDesignConfig,
  QrEyeBallStyle,
  QrEyeFrameStyle,
} from '../../packages/shared-types/qrcode';
import { buildQrSvg } from '../../src/lib/qrcodes/qrRenderer';

interface QrSvgPreviewProps {
  content: string;
  design: QrDesignConfig;
  renderSize?: number;
  className?: string;
  alt?: string;
}

/**
 * Renderiza o SVG gerado do QR Code de forma segura via data URI em <img>,
 * evitando dangerouslySetInnerHTML e qualquer execução de script embutido.
 */
export const QrSvgPreview: React.FC<QrSvgPreviewProps> = ({
  content,
  design,
  renderSize = 520,
  className = '',
  alt = 'Prévia do QR Code',
}) => {
  const { dataUri, error } = useMemo(() => {
    const safeContent = (content || '').trim();
    if (!safeContent) {
      return { dataUri: null as string | null, error: 'Preencha o conteúdo para visualizar o QR Code.' };
    }
    try {
      const result = buildQrSvg(safeContent, design, renderSize);
      const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svgMarkup)}`;
      return { dataUri: uri, error: null as string | null };
    } catch {
      return { dataUri: null as string | null, error: 'Conteúdo excede o limite de leitura do QR Code.' };
    }
  }, [content, design, renderSize]);

  if (!dataUri) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-6 text-center text-xs text-slate-500 dark:text-slate-400 ${className}`}
      >
        <span>{error}</span>
      </div>
    );
  }

  return (
    <img
      src={dataUri}
      alt={alt}
      draggable={false}
      className={`block max-w-full h-auto select-none object-contain ${className}`}
    />
  );
};

// ============================================================================
// MINIATURAS VISUAIS CLICÁVEIS PARA ESTILOS DE CORPO E CANTOS (EYES)
// ============================================================================

export const BodyStyleIcon: React.FC<{ style: QrBodyStyle; active?: boolean }> = ({
  style,
  active,
}) => {
  const fill = active ? '#1D4ED8' : 'currentColor';
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
      {style === 'classic_square' && (
        <>
          <rect x="4" y="4" width="8" height="8" fill={fill} />
          <rect x="14" y="4" width="8" height="8" fill={fill} />
          <rect x="24" y="14" width="8" height="8" fill={fill} />
          <rect x="4" y="14" width="8" height="8" fill={fill} />
          <rect x="14" y="24" width="8" height="8" fill={fill} />
          <rect x="24" y="24" width="8" height="8" fill={fill} />
        </>
      )}
      {style === 'rounded_square' && (
        <>
          <rect x="4" y="4" width="8" height="8" rx="2.5" fill={fill} />
          <rect x="14" y="4" width="8" height="8" rx="2.5" fill={fill} />
          <rect x="24" y="14" width="8" height="8" rx="2.5" fill={fill} />
          <rect x="4" y="14" width="8" height="8" rx="2.5" fill={fill} />
          <rect x="14" y="24" width="8" height="8" rx="2.5" fill={fill} />
          <rect x="24" y="24" width="8" height="8" rx="2.5" fill={fill} />
        </>
      )}
      {(style === 'dots' || style === 'circles' || style === 'soft_dots') && (
        <>
          <circle cx="8" cy="8" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
          <circle cx="18" cy="8" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
          <circle cx="28" cy="18" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
          <circle cx="8" cy="18" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
          <circle cx="18" cy="28" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
          <circle cx="28" cy="28" r={style === 'dots' ? 3.1 : 3.8} fill={fill} />
        </>
      )}
      {style === 'diamonds' && (
        <>
          <polygon points="8,4 12,8 8,12 4,8" fill={fill} />
          <polygon points="18,4 22,8 18,12 14,8" fill={fill} />
          <polygon points="28,14 32,18 28,22 24,18" fill={fill} />
          <polygon points="8,14 12,18 8,22 4,18" fill={fill} />
          <polygon points="18,24 22,28 18,32 14,28" fill={fill} />
          <polygon points="28,24 32,28 28,32 24,28" fill={fill} />
        </>
      )}
      {style === 'hexagons' && (
        <>
          <polygon points="8,4 12,6 12,10 8,12 4,10 4,6" fill={fill} />
          <polygon points="18,4 22,6 22,10 18,12 14,10 14,6" fill={fill} />
          <polygon points="28,14 32,16 32,20 28,22 24,20 24,16" fill={fill} />
          <polygon points="8,14 12,16 12,20 8,22 4,20 4,16" fill={fill} />
          <polygon points="18,24 22,26 22,30 18,32 14,30 14,26" fill={fill} />
          <polygon points="28,24 32,26 32,30 28,32 24,30 24,26" fill={fill} />
        </>
      )}
      {style === 'rounded_pixel' && (
        <>
          <rect x="4" y="4" width="18" height="8" rx="4" fill={fill} />
          <rect x="4" y="14" width="8" height="8" rx="4" fill={fill} />
          <rect x="24" y="14" width="8" height="18" rx="4" fill={fill} />
          <rect x="14" y="24" width="8" height="8" rx="4" fill={fill} />
        </>
      )}
      {style === 'organic' && (
        <>
          <path d="M4,8 Q4,4 8,4 H20 Q22,4 22,8 Q22,12 18,12 H12 V20 Q12,22 8,22 Q4,22 4,18 Z" fill={fill} />
          <path d="M24,18 Q24,14 28,14 Q32,14 32,18 V28 Q32,32 28,32 H18 Q14,32 14,28 Q14,24 18,24 H24 Z" fill={fill} />
        </>
      )}
      {style === 'minimalist' && (
        <>
          <rect x="5" y="5" width="6" height="6" rx="1" fill={fill} />
          <rect x="15" y="5" width="6" height="6" rx="1" fill={fill} />
          <rect x="25" y="15" width="6" height="6" rx="1" fill={fill} />
          <rect x="5" y="15" width="6" height="6" rx="1" fill={fill} />
          <rect x="15" y="25" width="6" height="6" rx="1" fill={fill} />
          <rect x="25" y="25" width="6" height="6" rx="1" fill={fill} />
        </>
      )}
      {style === 'geometric' && (
        <>
          <polygon points="4,4 12,4 12,10 10,12 4,12" fill={fill} />
          <polygon points="14,4 22,4 22,10 20,12 14,12" fill={fill} />
          <polygon points="24,14 32,14 32,20 30,22 24,22" fill={fill} />
          <polygon points="4,14 12,14 12,20 10,22 4,22" fill={fill} />
          <polygon points="14,24 22,24 22,30 20,32 14,32" fill={fill} />
          <polygon points="24,24 32,24 32,30 30,32 24,32" fill={fill} />
        </>
      )}
    </svg>
  );
};

export const EyeFrameIcon: React.FC<{ style: QrEyeFrameStyle; active?: boolean }> = ({
  style,
  active,
}) => {
  const stroke = active ? '#1D4ED8' : 'currentColor';
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      {style === 'square' && <rect x="5" y="5" width="26" height="26" fill="none" stroke={stroke} strokeWidth="4" />}
      {style === 'rounded' && <rect x="5" y="5" width="26" height="26" rx="6" fill="none" stroke={stroke} strokeWidth="4" />}
      {style === 'circle' && <circle cx="18" cy="18" r="13" fill="none" stroke={stroke} strokeWidth="4" />}
      {style === 'cushion' && <rect x="5" y="5" width="26" height="26" rx="10" fill="none" stroke={stroke} strokeWidth="4" />}
      {style === 'inset' && (
        <>
          <rect x="5" y="5" width="26" height="26" rx="4" fill="none" stroke={stroke} strokeWidth="3.5" />
          <rect x="11" y="11" width="14" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.5" />
        </>
      )}
      {style === 'leaf' && (
        <path
          d="M14,5 H31 V22 Q31,31 22,31 H5 V14 Q5,5 14,5 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="4"
        />
      )}
    </svg>
  );
};

export const EyeBallIcon: React.FC<{ style: QrEyeBallStyle; active?: boolean }> = ({
  style,
  active,
}) => {
  const fill = active ? '#1D4ED8' : 'currentColor';
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      {style === 'square' && <rect x="10" y="10" width="16" height="16" fill={fill} />}
      {style === 'rounded' && <rect x="10" y="10" width="16" height="16" rx="4.5" fill={fill} />}
      {style === 'circle' && <circle cx="18" cy="18" r="8.5" fill={fill} />}
      {style === 'diamond' && <polygon points="18,8 28,18 18,28 8,18" fill={fill} />}
      {style === 'leaf' && <path d="M16,10 H26 V20 Q26,26 20,26 H10 V16 Q10,10 16,10 Z" fill={fill} />}
      {style === 'star' && (
        <polygon points="18,8 21.5,14.5 28,18 21.5,21.5 18,28 14.5,21.5 8,18 14.5,14.5" fill={fill} />
      )}
    </svg>
  );
};
