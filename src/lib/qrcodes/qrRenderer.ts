import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import type {
  QrBodyStyle,
  QrDesignConfig,
  QrErrorCorrectionLevel,
  QrExportFormat,
  QrEyeBallStyle,
  QrEyeFrameStyle,
} from '../../../packages/shared-types/qrcode.ts';
import { normalizeHexColor, sanitizeFileSlug } from './qrContentBuilders.ts';

export interface QrRenderResult {
  svgMarkup: string;
  width: number;
  height: number;
  moduleCount: number;
  effectiveEcc: QrErrorCorrectionLevel;
}

function escapeXml(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isInFinderPattern(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function renderEyeFrame(
  x: number,
  y: number,
  moduleSize: number,
  style: QrEyeFrameStyle,
  fill: string,
  bgFill: string
): string {
  const outer = 7 * moduleSize;
  const innerOffset = moduleSize;
  const inner = 5 * moduleSize;

  if (style === 'circle') {
    const cx = x + outer / 2;
    const cy = y + outer / 2;
    const r = outer / 2 - moduleSize / 2;
    return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="none" stroke="${fill}" stroke-width="${moduleSize.toFixed(2)}" />`;
  }

  let rx = 0;
  if (style === 'rounded') rx = moduleSize * 1.4;
  if (style === 'cushion') rx = moduleSize * 2.1;
  if (style === 'inset') rx = moduleSize * 0.85;

  if (style === 'leaf') {
    const r = moduleSize * 2.1;
    const dOuter = [
      `M ${(x + r).toFixed(2)} ${y.toFixed(2)}`,
      `H ${(x + outer).toFixed(2)}`,
      `V ${(y + outer - r).toFixed(2)}`,
      `Q ${(x + outer).toFixed(2)} ${(y + outer).toFixed(2)} ${(x + outer - r).toFixed(2)} ${(y + outer).toFixed(2)}`,
      `H ${x.toFixed(2)}`,
      `V ${(y + r).toFixed(2)}`,
      `Q ${x.toFixed(2)} ${y.toFixed(2)} ${(x + r).toFixed(2)} ${y.toFixed(2)}`,
      'Z',
    ].join(' ');
    const rIn = moduleSize * 1.25;
    const ix = x + innerOffset;
    const iy = y + innerOffset;
    const dInner = [
      `M ${(ix + rIn).toFixed(2)} ${iy.toFixed(2)}`,
      `H ${(ix + inner).toFixed(2)}`,
      `V ${(iy + inner - rIn).toFixed(2)}`,
      `Q ${(ix + inner).toFixed(2)} ${(iy + inner).toFixed(2)} ${(ix + inner - rIn).toFixed(2)} ${(iy + inner).toFixed(2)}`,
      `H ${ix.toFixed(2)}`,
      `V ${(iy + rIn).toFixed(2)}`,
      `Q ${ix.toFixed(2)} ${iy.toFixed(2)} ${(ix + rIn).toFixed(2)} ${iy.toFixed(2)}`,
      'Z',
    ].join(' ');
    return `<path d="${dOuter}" fill="${fill}" /><path d="${dInner}" fill="${bgFill}" />`;
  }

  const innerRx = Math.max(0, rx - moduleSize * 0.55);
  return [
    `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${outer.toFixed(2)}" height="${outer.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${fill}" />`,
    `<rect x="${(x + innerOffset).toFixed(2)}" y="${(y + innerOffset).toFixed(2)}" width="${inner.toFixed(2)}" height="${inner.toFixed(2)}" rx="${innerRx.toFixed(2)}" fill="${bgFill}" />`,
  ].join('');
}

function renderEyeBall(
  x: number,
  y: number,
  moduleSize: number,
  style: QrEyeBallStyle,
  fill: string
): string {
  const bx = x + 2 * moduleSize;
  const by = y + 2 * moduleSize;
  const bSize = 3 * moduleSize;
  const cx = bx + bSize / 2;
  const cy = by + bSize / 2;

  switch (style) {
    case 'circle':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(bSize / 2).toFixed(2)}" fill="${fill}" />`;
    case 'rounded':
      return `<rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${bSize.toFixed(2)}" height="${bSize.toFixed(2)}" rx="${(moduleSize * 0.9).toFixed(2)}" fill="${fill}" />`;
    case 'diamond': {
      const half = bSize / 2;
      const pts = `${cx.toFixed(2)},${by.toFixed(2)} ${(bx + bSize).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(by + bSize).toFixed(2)} ${bx.toFixed(2)},${cy.toFixed(2)}`;
      return `<polygon points="${pts}" fill="${fill}" />`;
    }
    case 'leaf': {
      const r = moduleSize * 1.1;
      const d = [
        `M ${(bx + r).toFixed(2)} ${by.toFixed(2)}`,
        `H ${(bx + bSize).toFixed(2)}`,
        `V ${(by + bSize - r).toFixed(2)}`,
        `Q ${(bx + bSize).toFixed(2)} ${(by + bSize).toFixed(2)} ${(bx + bSize - r).toFixed(2)} ${(by + bSize).toFixed(2)}`,
        `H ${bx.toFixed(2)}`,
        `V ${(by + r).toFixed(2)}`,
        `Q ${bx.toFixed(2)} ${by.toFixed(2)} ${(bx + r).toFixed(2)} ${by.toFixed(2)}`,
        'Z',
      ].join(' ');
      return `<path d="${d}" fill="${fill}" />`;
    }
    case 'star': {
      const rOuter = bSize * 0.54;
      const rInner = bSize * 0.34;
      const pts: string[] = [];
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI / 4) * i - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}" />`;
    }
    case 'square':
    default:
      return `<rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${bSize.toFixed(2)}" height="${bSize.toFixed(2)}" fill="${fill}" />`;
  }
}

function renderDataModule(
  x: number,
  y: number,
  moduleSize: number,
  style: QrBodyStyle,
  thickness: number,
  fill: string,
  neighbors: { top: boolean; right: boolean; bottom: boolean; left: boolean }
): string {
  const scale = Math.min(1, Math.max(0.62, thickness));
  const w = moduleSize * scale;
  const inset = (moduleSize - w) / 2;
  const rxPos = x + inset;
  const ryPos = y + inset;
  const cx = x + moduleSize / 2;
  const cy = y + moduleSize / 2;

  switch (style) {
    case 'classic_square':
      return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(moduleSize + 0.15).toFixed(2)}" height="${(moduleSize + 0.15).toFixed(2)}" fill="${fill}" />`;

    case 'rounded_square':
      return `<rect x="${rxPos.toFixed(2)}" y="${ryPos.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${(w * 0.32).toFixed(2)}" fill="${fill}" />`;

    case 'dots':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(w * 0.44).toFixed(2)}" fill="${fill}" />`;

    case 'circles':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(w * 0.5).toFixed(2)}" fill="${fill}" />`;

    case 'soft_dots': {
      const r = w * 0.48;
      return `<rect x="${rxPos.toFixed(2)}" y="${ryPos.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${r.toFixed(2)}" fill="${fill}" />`;
    }

    case 'diamonds': {
      const half = w * 0.52;
      const pts = `${cx.toFixed(2)},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + half).toFixed(2)} ${(cx - half).toFixed(2)},${cy.toFixed(2)}`;
      return `<polygon points="${pts}" fill="${fill}" />`;
    }

    case 'hexagons': {
      const r = w * 0.53;
      const pts: string[] = [];
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${fill}" />`;
    }

    case 'rounded_pixel': {
      const rx = w * 0.22;
      return `<rect x="${rxPos.toFixed(2)}" y="${ryPos.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${fill}" />`;
    }

    case 'organic': {
      // Conecta organicamente vizinhos adjacentes arredondando apenas os cantos livres
      const r = moduleSize * 0.44;
      const tl = !neighbors.top && !neighbors.left ? r : 0;
      const tr = !neighbors.top && !neighbors.right ? r : 0;
      const br = !neighbors.bottom && !neighbors.right ? r : 0;
      const bl = !neighbors.bottom && !neighbors.left ? r : 0;
      const s = moduleSize + 0.12;
      const d = [
        `M ${(x + tl).toFixed(2)} ${y.toFixed(2)}`,
        `H ${(x + s - tr).toFixed(2)}`,
        tr ? `Q ${(x + s).toFixed(2)} ${y.toFixed(2)} ${(x + s).toFixed(2)} ${(y + tr).toFixed(2)}` : '',
        `V ${(y + s - br).toFixed(2)}`,
        br ? `Q ${(x + s).toFixed(2)} ${(y + s).toFixed(2)} ${(x + s - br).toFixed(2)} ${(y + s).toFixed(2)}` : '',
        `H ${(x + bl).toFixed(2)}`,
        bl ? `Q ${x.toFixed(2)} ${(y + s).toFixed(2)} ${x.toFixed(2)} ${(y + s - bl).toFixed(2)}` : '',
        `V ${(y + tl).toFixed(2)}`,
        tl ? `Q ${x.toFixed(2)} ${y.toFixed(2)} ${(x + tl).toFixed(2)} ${y.toFixed(2)}` : '',
        'Z',
      ]
        .filter(Boolean)
        .join(' ');
      return `<path d="${d}" fill="${fill}" />`;
    }

    case 'minimalist': {
      const mw = moduleSize * Math.min(0.84, scale);
      const mh = neighbors.right || neighbors.left ? mw * 0.86 : mw;
      const mx = cx - mw / 2;
      const my = cy - mh / 2;
      return `<rect x="${mx.toFixed(2)}" y="${my.toFixed(2)}" width="${mw.toFixed(2)}" height="${mh.toFixed(2)}" rx="${(mw * 0.18).toFixed(2)}" fill="${fill}" />`;
    }

    case 'geometric': {
      // Octógono chanfrado geométrico
      const half = w / 2;
      const cut = w * 0.24;
      const pts = [
        `${(cx - half + cut).toFixed(2)},${(cy - half).toFixed(2)}`,
        `${(cx + half - cut).toFixed(2)},${(cy - half).toFixed(2)}`,
        `${(cx + half).toFixed(2)},${(cy - half + cut).toFixed(2)}`,
        `${(cx + half).toFixed(2)},${(cy + half - cut).toFixed(2)}`,
        `${(cx + half - cut).toFixed(2)},${(cy + half).toFixed(2)}`,
        `${(cx - half + cut).toFixed(2)},${(cy + half).toFixed(2)}`,
        `${(cx - half).toFixed(2)},${(cy + half - cut).toFixed(2)}`,
        `${(cx - half).toFixed(2)},${(cy - half + cut).toFixed(2)}`,
      ].join(' ');
      return `<polygon points="${pts}" fill="${fill}" />`;
    }
  }
}

export function buildQrSvg(
  content: string,
  design: QrDesignConfig,
  renderPixelWidth = 600
): QrRenderResult {
  const safeContent = (content || '').trim() || 'https://zapstore.app';
  const hasLogo = Boolean(design.logoUrl && design.logoSource !== 'none');
  const effectiveEcc: QrErrorCorrectionLevel = hasLogo ? 'H' : design.errorCorrectionLevel;

  const qr = QRCode.create(safeContent, {
    errorCorrectionLevel: effectiveEcc,
  });

  const moduleCount = qr.modules.size;
  const quietZone = Math.max(0, Math.min(8, Math.round(design.quietZone)));

  const hasBorder = design.borderPreset !== 'none';
  const scaleFactor = renderPixelWidth / 600;
  const outerShadowPad = hasBorder && design.borderShadow ? Math.round(14 * scaleFactor) : 0;
  const borderThickness = hasBorder ? Math.round(design.borderThickness * scaleFactor) : 0;
  const borderPadding = hasBorder
    ? Math.round(design.borderPadding * scaleFactor)
    : Math.round(8 * scaleFactor);
  const borderRadius = hasBorder ? Math.round(design.borderRadius * scaleFactor) : 0;

  const labelEnabled = Boolean(design.labelEnabled && design.labelText.trim());
  const labelFontSize = Math.round(Math.max(11, Math.min(32, design.labelFontSize)) * scaleFactor);
  const labelHeight = labelEnabled ? Math.round(labelFontSize * 2.15) : 0;

  const qrInnerWidth =
    renderPixelWidth - outerShadowPad * 2 - borderThickness * 2 - borderPadding * 2;
  const totalModules = moduleCount + quietZone * 2;
  const moduleSize = qrInnerWidth / totalModules;
  const actualQrBox = moduleSize * totalModules;

  const qrStartX =
    outerShadowPad + borderThickness + borderPadding + (qrInnerWidth - actualQrBox) / 2;
  const qrStartY =
    outerShadowPad +
    borderThickness +
    borderPadding +
    (labelEnabled && design.labelPosition === 'top' ? labelHeight : 0);

  const totalHeight = Math.round(
    outerShadowPad * 2 +
      borderThickness * 2 +
      borderPadding * 2 +
      actualQrBox +
      labelHeight
  );

  const fgColor = normalizeHexColor(design.fgColor, '#0F172A');
  const bgColor = normalizeHexColor(design.bgColor, '#FFFFFF');
  const borderColor = normalizeHexColor(design.borderColor, '#E2E8F0');
  const borderBgColor = normalizeHexColor(design.borderBgColor || design.bgColor, '#FFFFFF');
  const labelColor = normalizeHexColor(design.labelColor, '#0F172A');
  const eyeFrameColor = design.useCustomEyeColors
    ? normalizeHexColor(design.eyeFrameColor, fgColor)
    : fgColor;
  const eyeBallColor = design.useCustomEyeColors
    ? normalizeHexColor(design.eyeBallColor, fgColor)
    : fgColor;

  const gradId = 'qrBodyGrad';
  const shadowId = 'qrCardShadow';
  const logoClipId = 'qrLogoClip';

  const defs: string[] = [];

  if (design.gradientType === 'linear') {
    const rad = ((design.gradientAngle % 360) * Math.PI) / 180;
    const x1 = 50 - Math.cos(rad) * 50;
    const y1 = 50 - Math.sin(rad) * 50;
    const x2 = 50 + Math.cos(rad) * 50;
    const y2 = 50 + Math.sin(rad) * 50;
    defs.push(
      `<linearGradient id="${gradId}" x1="${x1.toFixed(1)}%" y1="${y1.toFixed(1)}%" x2="${x2.toFixed(1)}%" y2="${y2.toFixed(1)}%">` +
        `<stop offset="0%" stop-color="${normalizeHexColor(design.gradientStartColor, fgColor)}" />` +
        `<stop offset="100%" stop-color="${normalizeHexColor(design.gradientEndColor, '#0F172A')}" />` +
      `</linearGradient>`
    );
  } else if (design.gradientType === 'radial') {
    defs.push(
      `<radialGradient id="${gradId}" cx="50%" cy="50%" r="65%">` +
        `<stop offset="0%" stop-color="${normalizeHexColor(design.gradientStartColor, fgColor)}" />` +
        `<stop offset="100%" stop-color="${normalizeHexColor(design.gradientEndColor, '#0F172A')}" />` +
      `</radialGradient>`
    );
  }

  if (hasBorder && design.borderShadow) {
    defs.push(
      `<filter id="${shadowId}" x="-10%" y="-10%" width="120%" height="125%">` +
        `<feDropShadow dx="0" dy="${(6 * scaleFactor).toFixed(1)}" stdDeviation="${(8 * scaleFactor).toFixed(1)}" flood-color="#0F172A" flood-opacity="0.14" />` +
      `</filter>`
    );
  }

  const bodyFill = design.gradientType !== 'none' ? `url(#${gradId})` : fgColor;
  const resolvedEyeFrameFill =
    design.gradientType !== 'none' && design.applyGradientToEyes ? `url(#${gradId})` : eyeFrameColor;
  const resolvedEyeBallFill =
    design.gradientType !== 'none' && design.applyGradientToEyes ? `url(#${gradId})` : eyeBallColor;
  const eyeCutoutFill = design.transparentBg ? '#FFFFFF' : bgColor;

  // Área central reservada para a logo (evita sobreposição de módulos sob a logo)
  const qrMatrixPixelSize = moduleCount * moduleSize;
  const matrixOriginX = qrStartX + quietZone * moduleSize;
  const matrixOriginY = qrStartY + quietZone * moduleSize;
  const logoRatio = Math.min(0.32, Math.max(0.1, design.logoSizePercent / 100));
  const logoDrawSize = hasLogo ? qrMatrixPixelSize * logoRatio : 0;
  const logoMarginPx = hasLogo ? design.logoMargin * scaleFactor : 0;
  const logoBoxSize = logoDrawSize + logoMarginPx * 2;
  const logoCenterX = matrixOriginX + qrMatrixPixelSize / 2;
  const logoCenterY = matrixOriginY + qrMatrixPixelSize / 2;
  const logoBoxLeft = logoCenterX - logoBoxSize / 2;
  const logoBoxTop = logoCenterY - logoBoxSize / 2;

  const dataElements: string[] = [];
  const getMod = (r: number, c: number): boolean => {
    if (r < 0 || c < 0 || r >= moduleCount || c >= moduleCount) return false;
    return Boolean(qr.modules.get(r, c));
  };

  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (!getMod(row, col)) continue;
      if (isInFinderPattern(row, col, moduleCount)) continue;

      const x = matrixOriginX + col * moduleSize;
      const y = matrixOriginY + row * moduleSize;

      // Limpa módulos cobertos pela área segura da logo (garantido pelo nível H)
      if (hasLogo) {
        const modCx = x + moduleSize / 2;
        const modCy = y + moduleSize / 2;
        if (design.logoShape === 'circle') {
          const dist = Math.hypot(modCx - logoCenterX, modCy - logoCenterY);
          if (dist < logoBoxSize / 2 + moduleSize * 0.25) continue;
        } else if (
          modCx >= logoBoxLeft - moduleSize * 0.2 &&
          modCx <= logoBoxLeft + logoBoxSize + moduleSize * 0.2 &&
          modCy >= logoBoxTop - moduleSize * 0.2 &&
          modCy <= logoBoxTop + logoBoxSize + moduleSize * 0.2
        ) {
          continue;
        }
      }

      dataElements.push(
        renderDataModule(
          x,
          y,
          moduleSize,
          design.bodyStyle,
          design.moduleThickness,
          bodyFill,
          {
            top: !isInFinderPattern(row - 1, col, moduleCount) && getMod(row - 1, col),
            right: !isInFinderPattern(row, col + 1, moduleCount) && getMod(row, col + 1),
            bottom: !isInFinderPattern(row + 1, col, moduleCount) && getMod(row + 1, col),
            left: !isInFinderPattern(row, col - 1, moduleCount) && getMod(row, col - 1),
          }
        )
      );
    }
  }

  // Três olhos de localização (topo-esquerdo, topo-direito, inferior-esquerdo)
  const eyePositions = [
    { x: matrixOriginX, y: matrixOriginY },
    { x: matrixOriginX + (moduleCount - 7) * moduleSize, y: matrixOriginY },
    { x: matrixOriginX, y: matrixOriginY + (moduleCount - 7) * moduleSize },
  ];

  const eyeElements = eyePositions.flatMap(({ x, y }) => [
    renderEyeFrame(x, y, moduleSize, design.eyeFrameStyle, resolvedEyeFrameFill, eyeCutoutFill),
    renderEyeBall(x, y, moduleSize, design.eyeBallStyle, resolvedEyeBallFill),
  ]);

  // Camada de logo centralizada
  let logoLayer = '';
  if (hasLogo) {
    const imgX = logoCenterX - logoDrawSize / 2;
    const imgY = logoCenterY - logoDrawSize / 2;
    const backdropRx =
      design.logoShape === 'circle'
        ? logoBoxSize / 2
        : design.logoShape === 'rounded'
          ? Math.round(logoBoxSize * 0.22)
          : 0;
    const imgRx =
      design.logoShape === 'circle'
        ? logoDrawSize / 2
        : design.logoShape === 'rounded'
          ? Math.round(logoDrawSize * 0.2)
          : 0;

    defs.push(
      `<clipPath id="${logoClipId}">` +
        `<rect x="${imgX.toFixed(2)}" y="${imgY.toFixed(2)}" width="${logoDrawSize.toFixed(2)}" height="${logoDrawSize.toFixed(2)}" rx="${imgRx.toFixed(2)}" />` +
      `</clipPath>`
    );

    const backdropRect = design.logoWhiteBackdrop
      ? `<rect x="${logoBoxLeft.toFixed(2)}" y="${logoBoxTop.toFixed(2)}" width="${logoBoxSize.toFixed(2)}" height="${logoBoxSize.toFixed(2)}" rx="${backdropRx.toFixed(2)}" fill="#FFFFFF" />`
      : '';

    logoLayer =
      backdropRect +
      `<image href="${escapeXml(design.logoUrl)}" x="${imgX.toFixed(2)}" y="${imgY.toFixed(2)}" width="${logoDrawSize.toFixed(2)}" height="${logoDrawSize.toFixed(2)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${logoClipId})" />`;
  }

  // Moldura / Borda externa
  const cardX = outerShadowPad + borderThickness / 2;
  const cardY = outerShadowPad + borderThickness / 2;
  const cardW = renderPixelWidth - outerShadowPad * 2 - borderThickness;
  const cardH = totalHeight - outerShadowPad * 2 - borderThickness;
  const opacity = Math.min(1, Math.max(0.2, design.borderOpacity));

  const backgroundLayer = design.transparentBg
    ? hasBorder && borderThickness > 0
      ? `<rect x="${cardX.toFixed(2)}" y="${cardY.toFixed(2)}" width="${cardW.toFixed(2)}" height="${cardH.toFixed(2)}" rx="${borderRadius.toFixed(2)}" fill="none" stroke="${borderColor}" stroke-width="${borderThickness.toFixed(2)}" stroke-opacity="${opacity.toFixed(2)}" />`
      : ''
    : `<rect x="${cardX.toFixed(2)}" y="${cardY.toFixed(2)}" width="${cardW.toFixed(2)}" height="${cardH.toFixed(2)}" rx="${borderRadius.toFixed(2)}" fill="${borderBgColor}" stroke="${hasBorder && borderThickness > 0 ? borderColor : 'none'}" stroke-width="${borderThickness.toFixed(2)}" stroke-opacity="${opacity.toFixed(2)}" ${hasBorder && design.borderShadow ? `filter="url(#${shadowId})"` : ''} />`;

  // Fundo dedicado do QR caso borderBgColor difira de bgColor
  const qrBgLayer =
    !design.transparentBg && bgColor !== borderBgColor
      ? `<rect x="${qrStartX.toFixed(2)}" y="${qrStartY.toFixed(2)}" width="${actualQrBox.toFixed(2)}" height="${actualQrBox.toFixed(2)}" rx="${Math.round(8 * scaleFactor)}" fill="${bgColor}" />`
      : '';

  // Rótulo de texto (CTA)
  let labelLayer = '';
  if (labelEnabled) {
    const labelY =
      design.labelPosition === 'top'
        ? outerShadowPad + borderThickness + borderPadding + labelFontSize * 1.15
        : qrStartY + actualQrBox + labelFontSize * 1.45;
    labelLayer = `<text x="${(renderPixelWidth / 2).toFixed(2)}" y="${labelY.toFixed(2)}" text-anchor="middle" fill="${labelColor}" font-family="'DM Sans', system-ui, -apple-system, sans-serif" font-size="${labelFontSize}" font-weight="${design.labelBold ? '700' : '500'}">${escapeXml(design.labelText.trim().slice(0, 48))}</text>`;
  }

  const svgMarkup = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${renderPixelWidth} ${totalHeight}" width="${renderPixelWidth}" height="${totalHeight}" role="img" aria-label="QR Code">`,
    defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '',
    backgroundLayer,
    qrBgLayer,
    `<g>${dataElements.join('')}</g>`,
    `<g>${eyeElements.join('')}</g>`,
    logoLayer,
    labelLayer,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('');

  return {
    svgMarkup,
    width: renderPixelWidth,
    height: totalHeight,
    moduleCount,
    effectiveEcc,
  };
}

// ============================================================================
// CONVERSÃO PARA RASTER (PNG / WebP) E EXPORTAÇÃO (PNG / SVG / PDF / WebP)
// ============================================================================

async function inlineExternalLogoIfNeeded(design: QrDesignConfig): Promise<QrDesignConfig> {
  if (!design.logoUrl || design.logoSource === 'none' || design.logoUrl.startsWith('data:')) {
    return design;
  }
  try {
    const response = await fetch(design.logoUrl, { mode: 'cors' });
    if (!response.ok) return design;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao converter logo'));
      reader.readAsDataURL(blob);
    });
    if (dataUrl.startsWith('data:')) {
      return { ...design, logoUrl: dataUrl };
    }
  } catch {
    // Se CORS impedir fetch direto, mantém a URL original no SVG
  }
  return design;
}

export async function renderQrToCanvasBlob(
  content: string,
  design: QrDesignConfig,
  sizePx: number,
  mimeType: 'image/png' | 'image/webp'
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const safeSize = Math.max(200, Math.min(4000, Math.round(sizePx)));
  const preparedDesign = await inlineExternalLogoIfNeeded(design);
  const rendered = buildQrSvg(content, preparedDesign, safeSize);

  const svgBlob = new Blob([rendered.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível rasterizar o QR Code.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexto gráfico indisponível.');

    if (!design.transparentBg) {
      ctx.fillStyle = normalizeHexColor(design.borderBgColor || design.bgColor, '#FFFFFF');
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (!b) reject(new Error('Falha ao gerar arquivo de imagem.'));
          else resolve(b);
        },
        mimeType,
        0.95
      );
    });
    const dataUrl = canvas.toDataURL(mimeType, 0.95);
    return { blob, dataUrl, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportQrCodeFile(input: {
  content: string;
  design: QrDesignConfig;
  format: QrExportFormat;
  sizePx: number;
  fileName: string;
  storeName?: string;
  title?: string;
  subtitle?: string;
}): Promise<void> {
  const baseName = sanitizeFileSlug(input.fileName || 'qrcode-loja');

  if (input.format === 'svg') {
    const preparedDesign = await inlineExternalLogoIfNeeded(input.design);
    const rendered = buildQrSvg(input.content, preparedDesign, Math.max(200, Math.min(4000, input.sizePx)));
    const blob = new Blob([rendered.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBrowserDownload(blob, `${baseName}.svg`);
    return;
  }

  if (input.format === 'png' || input.format === 'webp') {
    const mime = input.format === 'webp' ? 'image/webp' : 'image/png';
    const { blob } = await renderQrToCanvasBlob(input.content, input.design, input.sizePx, mime);
    triggerBrowserDownload(blob, `${baseName}.${input.format}`);
    return;
  }

  // PDF pronto para impressão A4 centralizado com título e alta resolução
  const pdfRenderSize = Math.max(1200, Math.min(2000, input.sizePx));
  const { dataUrl, width, height } = await renderQrToCanvasBlob(
    input.content,
    { ...input.design, transparentBg: false },
    pdfRenderSize,
    'image/png'
  );

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  if (input.storeName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(input.storeName, pageWidth / 2, 28, { align: 'center' });
  }

  if (input.title) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(71, 85, 105);
    doc.text(input.title, pageWidth / 2, 37, { align: 'center' });
  }

  const maxImgWidthMm = 140;
  const aspect = height / width;
  const imgWidthMm = maxImgWidthMm;
  const imgHeightMm = imgWidthMm * aspect;
  const imgX = (pageWidth - imgWidthMm) / 2;
  const imgY = Math.max(48, (pageHeight - imgHeightMm) / 2 - 6);

  doc.addImage(dataUrl, 'PNG', imgX, imgY, imgWidthMm, imgHeightMm, undefined, 'FAST');

  if (input.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(input.subtitle.slice(0, 96), pageWidth / 2, Math.min(pageHeight - 16, imgY + imgHeightMm + 14), {
      align: 'center',
    });
  }

  doc.save(`${baseName}.pdf`);
}

export async function copyQrImageToClipboard(
  content: string,
  design: QrDesignConfig,
  sizePx = 1000
): Promise<{ copied: boolean; message: string }> {
  if (typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return {
      copied: false,
      message: 'Este navegador não permite copiar imagem diretamente. Use o botão Baixar PNG.',
    };
  }
  const { blob } = await renderQrToCanvasBlob(content, design, sizePx, 'image/png');
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  return { copied: true, message: 'Imagem do QR Code copiada para a área de transferência.' };
}

export async function shareQrCodeImage(input: {
  content: string;
  design: QrDesignConfig;
  title: string;
  text: string;
  fileName: string;
}): Promise<{ shared: boolean; message: string }> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return {
      shared: false,
      message: 'Compartilhamento nativo não suportado neste navegador. Use Baixar ou Copiar imagem.',
    };
  }
  try {
    const { blob } = await renderQrToCanvasBlob(input.content, input.design, 1000, 'image/png');
    const file = new File([blob], `${sanitizeFileSlug(input.fileName)}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: input.title,
        text: input.text,
        files: [file],
      });
      return { shared: true, message: 'QR Code compartilhado.' };
    }
    await navigator.share({
      title: input.title,
      text: input.text,
      url: input.content.startsWith('http') ? input.content : undefined,
    });
    return { shared: true, message: 'Link compartilhado.' };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { shared: false, message: '' };
    }
    return { shared: false, message: 'Não foi possível compartilhar agora.' };
  }
}
