import React, { useState } from 'react';
import { Check, Package, Plus } from 'lucide-react';
import type { UpsellRecommendation } from '@rules';
import type { Product } from '../../types';

export interface UpsellShelfTheme {
  background: string;
  surface: string;
  border: string;
  primary: string;
  textPrimary: string;
  textSecondary: string;
  buttonText: string;
  headingFont: string;
  bodyFont: string;
  buttonFont: string;
  buttonRadius: string;
  cardRadius: number;
  isDark: boolean;
}

interface UpsellShelfProps {
  title: string;
  subtitle?: string;
  recommendations: UpsellRecommendation[];
  theme: UpsellShelfTheme;
  layout?: 'list' | 'grid';
  onQuickAdd: (product: Product, customUnitPrice?: number) => void;
  onSelectProduct?: (product: Product) => void;
}

function formatMoney(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export const UpsellShelf: React.FC<UpsellShelfProps> = ({
  title,
  subtitle,
  recommendations,
  theme,
  layout = 'list',
  onQuickAdd,
  onSelectProduct,
}) => {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  if (recommendations.length === 0) return null;

  const handleAdd = (rec: UpsellRecommendation) => {
    onQuickAdd(rec.product, rec.unitPrice);
    setRecentlyAddedId(rec.product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === rec.product.id ? null : prev));
    }, 1200);
  };

  const innerRadius = Math.max(8, Math.min(14, theme.cardRadius));

  if (layout === 'grid') {
    return (
      <section
        style={{ borderColor: theme.border }}
        className="pt-8 border-t space-y-4"
        aria-label={title}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1">
          <div>
            <h2
              style={{ fontFamily: theme.headingFont, color: theme.textPrimary }}
              className="text-lg sm:text-xl font-semibold tracking-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p
                style={{ fontFamily: theme.bodyFont, color: theme.textSecondary }}
                className="text-xs sm:text-sm mt-0.5"
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {recommendations.map((rec) => {
            const isAdded = recentlyAddedId === rec.product.id;
            const hasDiscount = rec.unitPrice < rec.originalPrice;

            return (
              <div
                key={rec.product.id}
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: `${innerRadius}px`,
                }}
                className="border p-3 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectProduct?.(rec.product)}
                    style={{ backgroundColor: theme.background, borderColor: theme.border }}
                    className="w-16 h-16 rounded-lg overflow-hidden border shrink-0 flex items-center justify-center"
                  >
                    {rec.product.imageUrl ? (
                      <img
                        src={rec.product.imageUrl}
                        alt={rec.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-5 h-5 opacity-40" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      style={{ color: theme.textSecondary }}
                      className="text-[11px] leading-none truncate"
                    >
                      {rec.reasonLabel}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectProduct?.(rec.product)}
                      style={{ fontFamily: theme.headingFont, color: theme.textPrimary }}
                      className="text-left text-xs sm:text-sm font-semibold line-clamp-2 leading-snug hover:opacity-80"
                    >
                      {rec.product.name}
                    </button>
                    <div className="flex items-baseline gap-1.5 tabular-nums pt-0.5">
                      <span
                        style={{ color: theme.isDark ? theme.textPrimary : theme.primary }}
                        className="text-sm font-bold"
                      >
                        {formatMoney(rec.unitPrice)}
                      </span>
                      {hasDiscount && (
                        <span
                          style={{ color: theme.textSecondary }}
                          className="text-[11px] line-through opacity-75"
                        >
                          {formatMoney(rec.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAdd(rec)}
                  style={{
                    backgroundColor: isAdded ? '#16A34A' : theme.primary,
                    color: isAdded ? '#FFFFFF' : theme.buttonText,
                    borderRadius: theme.buttonRadius,
                    fontFamily: theme.buttonFont,
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:brightness-95 active:scale-[0.99] transition-all whitespace-nowrap"
                >
                  {isAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Adicionado</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar ao pedido</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div
      style={{ borderColor: theme.border }}
      className="pt-4 mt-2 border-t space-y-2.5"
      aria-label={title}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p
          style={{ fontFamily: theme.headingFont, color: theme.textPrimary }}
          className="text-xs font-bold tracking-tight"
        >
          {title}
        </p>
        {subtitle && (
          <span
            style={{ color: theme.textSecondary }}
            className="text-[11px] truncate opacity-85"
          >
            {subtitle}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {recommendations.map((rec) => {
          const isAdded = recentlyAddedId === rec.product.id;
          const hasDiscount = rec.unitPrice < rec.originalPrice;

          return (
            <div
              key={rec.product.id}
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: `${innerRadius}px`,
              }}
              className="p-2.5 border flex items-center gap-2.5"
            >
              <div
                style={{ backgroundColor: theme.background, borderColor: theme.border }}
                className="w-12 h-12 rounded-lg overflow-hidden border shrink-0 flex items-center justify-center"
              >
                {rec.product.imageUrl ? (
                  <img
                    src={rec.product.imageUrl}
                    alt={rec.product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="w-4 h-4 opacity-40" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  style={{ fontFamily: theme.headingFont, color: theme.textPrimary }}
                  className="text-xs font-semibold truncate leading-snug"
                >
                  {rec.product.name}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] mt-0.5 tabular-nums flex-wrap">
                  <span
                    style={{ color: theme.isDark ? theme.textPrimary : theme.primary }}
                    className="font-bold"
                  >
                    {formatMoney(rec.unitPrice)}
                  </span>
                  {hasDiscount && (
                    <span
                      style={{ color: theme.textSecondary }}
                      className="line-through opacity-70"
                    >
                      {formatMoney(rec.originalPrice)}
                    </span>
                  )}
                  <span aria-hidden="true" style={{ color: theme.textSecondary }} className="opacity-50">
                    ·
                  </span>
                  <span style={{ color: theme.textSecondary }} className="truncate opacity-85">
                    {rec.reasonLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleAdd(rec)}
                style={{
                  backgroundColor: isAdded ? '#16A34A' : theme.primary,
                  color: isAdded ? '#FFFFFF' : theme.buttonText,
                  borderRadius: theme.buttonRadius,
                  fontFamily: theme.buttonFont,
                }}
                className="min-h-[34px] px-3 py-1.5 text-[11px] font-semibold inline-flex items-center justify-center gap-1 shrink-0 hover:brightness-95 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                {isAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>OK</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Levar</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
