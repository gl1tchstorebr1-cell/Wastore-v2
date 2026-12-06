import React, { useState } from 'react';
import {
  Check,
  Copy,
  Layers,
  Palette,
  Plus,
  Ruler,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ModifierGroup, ModifierOption } from '../../types';
import { Card, Input } from './AdminUI';

interface ProductVariationsEditorProps {
  groups: ModifierGroup[];
  onChange: (nextGroups: ModifierGroup[]) => void;
}

const CURATED_SWATCH_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Preto', hex: '#111827' },
  { name: 'Branco', hex: '#F8FAFC' },
  { name: 'Cinza', hex: '#64748B' },
  { name: 'Chocolate', hex: '#5C3A21' },
  { name: 'Baunilha', hex: '#E6D5B8' },
  { name: 'Morango', hex: '#D86C7A' },
  { name: 'Verde Musgo', hex: '#166534' },
  { name: 'Azul Marinho', hex: '#1E3A8A' },
  { name: 'Vermelho', hex: '#DC2626' },
  { name: 'Dourado', hex: '#C2932F' },
  { name: 'Roxo', hex: '#7C3AED' },
  { name: 'Laranja', hex: '#EA580C' },
];

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const ProductVariationsEditor: React.FC<ProductVariationsEditorProps> = ({
  groups,
  onChange,
}) => {
  const [openPaletteOptionId, setOpenPaletteOptionId] = useState<string | null>(null);

  const addPresetGroup = (preset: 'color' | 'size' | 'flavor' | 'weight' | 'custom') => {
    let newGroup: ModifierGroup;
    if (preset === 'color') {
      newGroup = {
        id: uid('grp'),
        name: 'Cor',
        min: 1,
        max: 1,
        displayType: 'color_swatch',
        options: [
          { id: uid('opt'), name: 'Preto', price: 0, colorHex: '#111827', inStock: true },
          { id: uid('opt'), name: 'Branco', price: 0, colorHex: '#F8FAFC', inStock: true },
          { id: uid('opt'), name: 'Azul Marinho', price: 0, colorHex: '#1E3A8A', inStock: true },
        ],
      };
    } else if (preset === 'size') {
      newGroup = {
        id: uid('grp'),
        name: 'Tamanho',
        min: 1,
        max: 1,
        displayType: 'buttons',
        options: [
          { id: uid('opt'), name: 'P', price: 0, inStock: true },
          { id: uid('opt'), name: 'M', price: 0, inStock: true },
          { id: uid('opt'), name: 'G', price: 0, inStock: true },
          { id: uid('opt'), name: 'GG', price: 0, inStock: true },
        ],
      };
    } else if (preset === 'flavor') {
      newGroup = {
        id: uid('grp'),
        name: 'Sabor',
        min: 1,
        max: 1,
        displayType: 'color_swatch',
        options: [
          { id: uid('opt'), name: 'Chocolate', price: 0, colorHex: '#5C3A21', inStock: true },
          { id: uid('opt'), name: 'Baunilha', price: 0, colorHex: '#E6D5B8', inStock: true },
          { id: uid('opt'), name: 'Morango', price: 0, colorHex: '#D86C7A', inStock: true },
        ],
      };
    } else if (preset === 'weight') {
      newGroup = {
        id: uid('grp'),
        name: 'Peso / Volume',
        min: 1,
        max: 1,
        displayType: 'buttons',
        options: [
          { id: uid('opt'), name: '300g', price: 0, inStock: true },
          { id: uid('opt'), name: '900g', price: 45, inStock: true },
          { id: uid('opt'), name: '1,8kg', price: 95, inStock: true },
        ],
      };
    } else {
      newGroup = {
        id: uid('grp'),
        name: 'Nova Variação',
        min: 0,
        max: 1,
        displayType: 'buttons',
        options: [{ id: uid('opt'), name: 'Opção 1', price: 0, inStock: true }],
      };
    }

    onChange([...groups, newGroup]);
  };

  const updateGroup = (groupId: string, patch: Partial<ModifierGroup>) => {
    onChange(
      groups.map((g) => {
        if (g.id !== groupId) return g;
        const next = { ...g, ...patch };
        // Ao alternar para bolinhas de cor, garante um hex inicial nas opções sem cor
        if (patch.displayType === 'color_swatch') {
          next.options = next.options.map((opt, idx) => ({
            ...opt,
            colorHex:
              opt.colorHex ||
              CURATED_SWATCH_COLORS[idx % CURATED_SWATCH_COLORS.length].hex,
          }));
        }
        return next;
      })
    );
  };

  const duplicateGroup = (group: ModifierGroup) => {
    const copy: ModifierGroup = {
      ...group,
      id: uid('grp'),
      name: `${group.name} (cópia)`,
      options: group.options.map((opt) => ({ ...opt, id: uid('opt') })),
    };
    onChange([...groups, copy]);
  };

  const removeGroup = (groupId: string) => {
    onChange(groups.filter((g) => g.id !== groupId));
  };

  const addOption = (groupId: string) => {
    onChange(
      groups.map((g) => {
        if (g.id !== groupId) return g;
        const isColor = g.displayType === 'color_swatch';
        const nextColor =
          CURATED_SWATCH_COLORS[g.options.length % CURATED_SWATCH_COLORS.length].hex;
        const nextOpt: ModifierOption = {
          id: uid('opt'),
          name: '',
          price: 0,
          inStock: true,
          ...(isColor ? { colorHex: nextColor } : {}),
        };
        return { ...g, options: [...g.options, nextOpt] };
      })
    );
  };

  const updateOption = (
    groupId: string,
    optionId: string,
    patch: Partial<ModifierOption>
  ) => {
    onChange(
      groups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          options: g.options.map((opt) =>
            opt.id === optionId ? { ...opt, ...patch } : opt
          ),
        };
      })
    );
  };

  const removeOption = (groupId: string, optionId: string) => {
    onChange(
      groups.map((g) => {
        if (g.id !== groupId) return g;
        return { ...g, options: g.options.filter((o) => o.id !== optionId) };
      })
    );
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Variações, Cores e Opções do Produto
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Adicione cores com bolinhas visuais, tamanhos, sabores, pesos ou modelos. Elas aparecem
              automaticamente nos cards, nos filtros e na página do produto.
            </p>
          </div>
        </div>
      </div>

      {/* Atalhos rápidos de 1 clique */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => addPresetGroup('color')}
          className="h-9 px-3 rounded-lg border border-gray-200 bg-white hover:border-emerald-500 hover:text-emerald-700 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
        >
          <Palette className="w-3.5 h-3.5 text-emerald-600" />
          + Cor (com bolinhas)
        </button>
        <button
          type="button"
          onClick={() => addPresetGroup('size')}
          className="h-9 px-3 rounded-lg border border-gray-200 bg-white hover:border-blue-500 hover:text-blue-700 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
        >
          <Ruler className="w-3.5 h-3.5 text-blue-600" />
          + Tamanho (P/M/G/GG)
        </button>
        <button
          type="button"
          onClick={() => addPresetGroup('flavor')}
          className="h-9 px-3 rounded-lg border border-gray-200 bg-white hover:border-amber-500 hover:text-amber-700 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          + Sabor (com cor)
        </button>
        <button
          type="button"
          onClick={() => addPresetGroup('weight')}
          className="h-9 px-3 rounded-lg border border-gray-200 bg-white hover:border-slate-500 hover:text-slate-900 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-slate-600" />
          + Peso / Volume
        </button>
        <button
          type="button"
          onClick={() => addPresetGroup('custom')}
          className="h-9 px-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Grupo personalizado
        </button>
      </div>

      {/* Lista de grupos de variação */}
      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-8 text-center">
          <p className="text-xs font-semibold text-gray-600">
            Este produto ainda não possui variações cadastradas.
          </p>
          <p className="text-[11px] text-gray-400 mt-1">
            Use um dos botões acima se este item tiver cores, tamanhos, sabores ou modelos.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const isColorMode = group.displayType === 'color_swatch';
            const isRequired = group.min >= 1;
            const isMultiple = group.max > 1;

            return (
              <div
                key={group.id}
                className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-4"
              >
                {/* Cabeçalho do grupo */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                      Nome da variação (ex: Cor, Tamanho, Sabor, Voltagem)
                    </label>
                    <Input
                      type="text"
                      value={group.name}
                      onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                      placeholder="Ex: Cor"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-5">
                    {/* Tipo de exibição */}
                    <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => updateGroup(group.id, { displayType: 'color_swatch' })}
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          isColorMode
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Cores
                      </button>
                      <button
                        type="button"
                        onClick={() => updateGroup(group.id, { displayType: 'buttons' })}
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          !isColorMode
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Botões
                      </button>
                    </div>

                    {/* Obrigatório / Opcional */}
                    <button
                      type="button"
                      onClick={() => updateGroup(group.id, { min: isRequired ? 0 : 1 })}
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                        isRequired
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-gray-200 text-gray-500'
                      }`}
                    >
                      {isRequired ? 'Obrigatório' : 'Opcional'}
                    </button>

                    {/* Única / Múltipla */}
                    <button
                      type="button"
                      onClick={() =>
                        updateGroup(group.id, {
                          max: isMultiple ? 1 : Math.max(2, group.options.length || 3),
                        })
                      }
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                        isMultiple
                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-white border-gray-200 text-gray-500'
                      }`}
                    >
                      {isMultiple ? 'Múltipla' : 'Escolha única'}
                    </button>

                    <button
                      type="button"
                      onClick={() => duplicateGroup(group)}
                      title="Duplicar grupo"
                      className="w-8 h-8 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-500 flex items-center justify-center"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGroup(group.id)}
                      title="Remover grupo"
                      className="w-8 h-8 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Lista de opções do grupo */}
                <div className="space-y-2">
                  {group.options.map((opt) => (
                    <div
                      key={opt.id}
                      className="rounded-lg border border-gray-200 bg-white p-2.5 space-y-2"
                    >
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        {/* Seletor visual de cor */}
                        {isColorMode && (
                          <div className="relative flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenPaletteOptionId(
                                  openPaletteOptionId === opt.id ? null : opt.id
                                )
                              }
                              title="Escolher cor na paleta"
                              style={{ backgroundColor: opt.colorHex || '#111827' }}
                              className="w-8 h-8 rounded-full border-2 border-gray-300 shadow-inner shrink-0 hover:scale-105 transition-transform"
                            />
                            <input
                              type="color"
                              value={opt.colorHex || '#111827'}
                              onChange={(e) =>
                                updateOption(group.id, opt.id, { colorHex: e.target.value })
                              }
                              title="Cor personalizada"
                              className="w-7 h-7 rounded border border-gray-200 cursor-pointer p-0 bg-transparent shrink-0"
                            />
                          </div>
                        )}

                        {/* Nome da opção */}
                        <Input
                          type="text"
                          value={opt.name}
                          onChange={(e) =>
                            updateOption(group.id, opt.id, { name: e.target.value })
                          }
                          placeholder={isColorMode ? 'Ex: Preto, Chocolate, Azul' : 'Ex: M, 900g, 220V'}
                          className="flex-1 min-w-[130px]"
                        />

                        {/* Adicional de preço */}
                        <div className="relative w-28 shrink-0">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-gray-400">
                            +R$
                          </span>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={opt.price || ''}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateOption(group.id, opt.id, {
                                price: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                              });
                            }}
                            placeholder="0,00"
                            className="pl-9 text-right tabular-nums"
                          />
                        </div>

                        {/* SKU opcional da variação */}
                        <Input
                          type="text"
                          value={opt.sku || ''}
                          onChange={(e) =>
                            updateOption(group.id, opt.id, { sku: e.target.value })
                          }
                          placeholder="SKU (opc.)"
                          className="w-24 hidden md:block"
                        />

                        {/* Em estoque */}
                        <button
                          type="button"
                          onClick={() =>
                            updateOption(group.id, opt.id, {
                              inStock: opt.inStock === false ? true : false,
                            })
                          }
                          className={`h-9 px-2.5 rounded-lg border text-[11px] font-semibold shrink-0 transition-colors ${
                            opt.inStock !== false
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-gray-100 border-gray-200 text-gray-400 line-through'
                          }`}
                        >
                          {opt.inStock !== false ? 'Ativo' : 'Esgotado'}
                        </button>

                        {/* Remover opção */}
                        <button
                          type="button"
                          onClick={() => removeOption(group.id, opt.id)}
                          disabled={group.options.length <= 1}
                          title="Remover opção"
                          className="w-8 h-8 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Paleta rápida de cores ao clicar na bolinha */}
                      {isColorMode && openPaletteOptionId === opt.id && (
                        <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-1.5">
                          {CURATED_SWATCH_COLORS.map((swatch) => {
                            const selected =
                              (opt.colorHex || '').toLowerCase() === swatch.hex.toLowerCase();
                            return (
                              <button
                                key={swatch.hex}
                                type="button"
                                onClick={() => {
                                  updateOption(group.id, opt.id, {
                                    colorHex: swatch.hex,
                                    name: opt.name.trim() ? opt.name : swatch.name,
                                  });
                                  setOpenPaletteOptionId(null);
                                }}
                                title={swatch.name}
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                                  selected
                                    ? 'border-gray-900 bg-gray-900 text-white'
                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                                }`}
                              >
                                <span
                                  style={{ backgroundColor: swatch.hex }}
                                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                                />
                                <span>{swatch.name}</span>
                                {selected && <Check className="w-3 h-3" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Rodapé do grupo: adicionar opção + prévia ao vivo */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => addOption(group.id)}
                    className="h-8 px-3 rounded-lg bg-white border border-gray-200 hover:border-gray-400 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 w-fit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar opção em “{group.name || 'Variação'}”
                  </button>

                  {/* Prévia visual na loja */}
                  {group.options.some((o) => o.name.trim()) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] text-gray-400 font-medium">Na loja:</span>
                      {group.options
                        .filter((o) => o.name.trim())
                        .map((o) => (
                          <span
                            key={o.id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                              o.inStock === false
                                ? 'border-gray-200 bg-gray-100 text-gray-400 line-through'
                                : 'border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            {isColorMode && (
                              <span
                                style={{ backgroundColor: o.colorHex || '#111827' }}
                                className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              />
                            )}
                            <span>{o.name}</span>
                            {o.price > 0 && (
                              <span className="text-emerald-700 font-semibold">
                                +R$ {o.price.toFixed(2).replace('.', ',')}
                              </span>
                            )}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
