import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Image as ImageIcon,
  Layers,
  Loader2,
  Monitor,
  Plus,
  Sliders,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import type {
  AllowedStoreFont,
  BuilderAnimationOverride,
  BuilderElementNode,
  BuilderElementType,
  BuilderPageNode,
  BuilderSectionNode,
  BuilderSelectionTarget,
} from '@shared';
import { ALLOWED_STORE_FONTS } from '@validation';
import type { Product, StoreSettings } from '../../types';

interface BuilderInspectorPanelProps {
  activePage: BuilderPageNode;
  selection: BuilderSelectionTarget;
  store: StoreSettings;
  products: Product[];
  onUpdateSection: (
    sectionId: string,
    updater: (prev: BuilderSectionNode) => BuilderSectionNode
  ) => void;
  onUpdateElement: (
    sectionId: string,
    elementId: string,
    updater: (prev: BuilderElementNode) => BuilderElementNode
  ) => void;
  onAddElementToSection: (sectionId: string, type: BuilderElementType) => void;
  onUploadImage: (file: File) => Promise<string>;
}

export const BuilderInspectorPanel: React.FC<BuilderInspectorPanelProps> = ({
  activePage,
  selection,
  store,
  products,
  onUpdateSection,
  onUpdateElement,
  onAddElementToSection,
  onUploadImage,
}) => {
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showGalleryFor, setShowGalleryFor] = useState<string | null>(null);

  const selectedSection = selection
    ? activePage.sections.find((s) => s.id === selection.sectionId)
    : undefined;

  const selectedElement =
    selection?.kind === 'element' && selectedSection
      ? selectedSection.elements.find((e) => e.id === selection.elementId)
      : undefined;

  const storeGalleryImages = [
    ...store.banners.map((b) => b.imageUrl),
    ...products.map((p) => p.imageUrl),
  ].filter((url, idx, arr) => Boolean(url) && arr.indexOf(url) === idx);

  const handleFileUpload = async (
    fieldKey: string,
    file: File | undefined,
    onUrlReady: (url: string) => void
  ) => {
    if (!file) return;
    setUploadError(null);
    setUploadingField(fieldKey);
    try {
      const url = await onUploadImage(file);
      onUrlReady(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Falha ao enviar imagem.');
    } finally {
      setUploadingField(null);
    }
  };

  if (!selection || !selectedSection) {
    return (
      <aside className="w-full lg:w-[300px] h-full bg-white lg:border-l border-slate-200 p-5 flex flex-col items-center justify-center text-center shrink-0">
        <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <Sliders className="w-5 h-5" />
        </div>
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Propriedades
        </h3>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          Clique em qualquer seção ou elemento no canvas central para personalizar textos, imagens,
          cores, espaçamentos e visibilidade.
        </p>
      </aside>
    );
  }

  // =========================================================================
  // PAINEL CONTEXTUAL DE SEÇÃO
  // =========================================================================
  if (selection.kind === 'section' || !selectedElement) {
    const { settings } = selectedSection;
    return (
      <aside className="w-full lg:w-[300px] bg-white lg:border-l border-slate-200 flex flex-col h-full shrink-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seção</p>
            <p className="text-xs font-bold text-slate-900 truncate">{selectedSection.name}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {uploadError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px]">
              {uploadError}
            </div>
          )}

          {/* Nome da seção */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">Nome da seção</label>
            <input
              type="text"
              value={selectedSection.name}
              onChange={(e) =>
                onUpdateSection(selectedSection.id, (prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 outline-none focus:border-blue-500"
            />
          </div>

          {/* Fundo */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fundo</p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-700 font-medium">Cor de fundo</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSection(selectedSection.id, (prev) => ({
                      ...prev,
                      settings: { ...prev.settings, backgroundColor: 'transparent' },
                    }))
                  }
                  className="px-2 py-1 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Limpar
                </button>
                <input
                  type="color"
                  value={
                    settings.backgroundColor === 'transparent' ? '#FFFFFF' : settings.backgroundColor
                  }
                  onChange={(e) =>
                    onUpdateSection(selectedSection.id, (prev) => ({
                      ...prev,
                      settings: { ...prev.settings, backgroundColor: e.target.value.toUpperCase() },
                    }))
                  }
                  className="w-7 h-7 rounded border border-slate-200 p-0.5"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-600">Imagem de fundo</label>
              <div className="flex gap-1.5">
                <label className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                  {uploadingField === 'sec-bg' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Enviar</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      void handleFileUpload('sec-bg', e.target.files?.[0], (url) =>
                        onUpdateSection(selectedSection.id, (prev) => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            backgroundImageUrl: url,
                            backgroundOverlayOpacity: prev.settings.backgroundOverlayOpacity || 0.35,
                          },
                        }))
                      )
                    }
                  />
                </label>
                {settings.backgroundImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSection(selectedSection.id, (prev) => ({
                        ...prev,
                        settings: { ...prev.settings, backgroundImageUrl: null },
                      }))
                    }
                    className="h-8 px-2.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Largura, Layout & Alinhamento */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Estrutura & Espaçamento
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Largura</label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'narrow', label: 'Estreita' },
                    { id: 'contained', label: 'Padrão' },
                    { id: 'full', label: 'Total' },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      onUpdateSection(selectedSection.id, (prev) => ({
                        ...prev,
                        settings: { ...prev.settings, width: w.id },
                      }))
                    }
                    className={`py-1.5 rounded-lg border font-bold text-[11px] ${
                      settings.width === w.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Organização interna
              </label>
              <select
                value={settings.layout}
                onChange={(e) =>
                  onUpdateSection(selectedSection.id, (prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      layout: e.target.value as BuilderSectionNode['settings']['layout'],
                    },
                  }))
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="stack">Empilhado (1 coluna)</option>
                <option value="grid-2">Grade 2 colunas</option>
                <option value="grid-3">Grade 3 colunas</option>
                <option value="grid-4">Grade 4 colunas</option>
              </select>
            </div>

            {(
              [
                { key: 'paddingTop', label: 'Espaço superior', max: 100 },
                { key: 'paddingBottom', label: 'Espaço inferior', max: 100 },
                { key: 'paddingX', label: 'Margem lateral', max: 60 },
                { key: 'gap', label: 'Espaço entre blocos', max: 48 },
              ] as const
            ).map(({ key, label, max }) => (
              <div key={key}>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">{label}</span>
                  <span className="font-mono text-slate-500">{settings[key]}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={max}
                  step={2}
                  value={settings[key]}
                  onChange={(e) =>
                    onUpdateSection(selectedSection.id, (prev) => ({
                      ...prev,
                      settings: { ...prev.settings, [key]: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-blue-700"
                />
              </div>
            ))}
          </div>

          {/* Visibilidade por dispositivo */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Visibilidade por dispositivo
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { key: 'desktop', label: 'Desktop', icon: Monitor },
                  { key: 'tablet', label: 'Tablet', icon: Tablet },
                  { key: 'mobile', label: 'Celular', icon: Smartphone },
                ] as const
              ).map(({ key, label, icon: Icon }) => {
                const visible = selectedSection.visibility[key] !== false;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onUpdateSection(selectedSection.id, (prev) => ({
                        ...prev,
                        visibility: { ...prev.visibility, [key]: !visible },
                      }))
                    }
                    className={`py-2 rounded-lg border flex flex-col items-center gap-1 text-[10px] font-bold ${
                      visible
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-400 bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Efeito de entrada ao rolar / arrastar */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Wand2 className="w-3 h-3 text-blue-600" />
              Efeito de Entrada (Scroll)
            </p>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Estilo da seção</label>
              <select
                value={settings.animation?.effect || 'inherit'}
                onChange={(e) => {
                  const nextEffect = e.target.value as BuilderAnimationOverride['effect'];
                  onUpdateSection(selectedSection.id, (prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      animation: {
                        ...prev.settings.animation,
                        effect: nextEffect,
                      },
                    },
                  }));
                }}
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="inherit">Herdar configuração global</option>
                <option value="none">Sem efeito</option>
                <option value="fade-blur-up">Fade + Blur + Subir</option>
                <option value="fade-up">Fade + Subir suave</option>
                <option value="fade-in">Fade puro</option>
                <option value="zoom-soft">Zoom suave</option>
                <option value="slide-left">Entrar da direita</option>
                <option value="slide-right">Entrar da esquerda</option>
              </select>
            </div>
            {(settings.animation?.effect || 'inherit') !== 'none' && (
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Atraso da seção</span>
                  <span className="font-mono text-slate-500">
                    {(settings.animation?.delay ?? 0).toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.2}
                  step={0.05}
                  value={settings.animation?.delay ?? 0}
                  onChange={(e) =>
                    onUpdateSection(selectedSection.id, (prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        animation: {
                          ...prev.settings.animation,
                          effect: prev.settings.animation?.effect || 'inherit',
                          delay: Number(e.target.value),
                        },
                      },
                    }))
                  }
                  className="w-full accent-blue-700"
                />
              </div>
            )}
          </div>

          {/* Adicionar elemento dentro desta seção */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Adicionar elemento nesta seção
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { type: 'reveal_text', label: 'Texto Animado' },
                  { type: 'heading', label: 'Título' },
                  { type: 'text', label: 'Texto' },
                  { type: 'image', label: 'Imagem' },
                  { type: 'buy_button', label: 'Botão' },
                  { type: 'divider', label: 'Divisor' },
                  { type: 'spacer', label: 'Espaçador' },
                ] as const
              ).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onAddElementToSection(selectedSection.id, item.type)}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-blue-600" />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // =========================================================================
  // PAINEL CONTEXTUAL DE ELEMENTO SELECIONADO
  // =========================================================================
  const updateProps = (patch: Record<string, unknown>) =>
    onUpdateElement(selectedSection.id, selectedElement.id, (prev) => ({
      ...prev,
      props: { ...prev.props, ...patch },
    }));

  const updateStyle = (patch: Partial<BuilderElementNode['style']>) =>
    onUpdateElement(selectedSection.id, selectedElement.id, (prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));

  const renderImagePickerControls = (propKey: string, currentUrl: string) => (
    <div className="space-y-2">
      <label className="text-[11px] font-semibold text-slate-600">Imagem</label>
      {currentUrl && (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-50">
          <img src={currentUrl} alt="" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => updateProps({ [propKey]: '' })}
            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <label className="h-8 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
          {uploadingField === propKey ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>Upload</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) =>
              void handleFileUpload(propKey, e.target.files?.[0], (url) =>
                updateProps({ [propKey]: url })
              )
            }
          />
        </label>
        <button
          type="button"
          onClick={() => setShowGalleryFor(showGalleryFor === propKey ? null : propKey)}
          className="h-8 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-1.5 font-semibold text-slate-700"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Biblioteca</span>
        </button>
      </div>

      {showGalleryFor === propKey && (
        <div className="p-2 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
          <p className="text-[10px] font-bold text-slate-500">Imagens da loja</p>
          {storeGalleryImages.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
              {storeGalleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    updateProps({ [propKey]: imgUrl });
                    setShowGalleryFor(null);
                  }}
                  className="aspect-square rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-blue-500"
                >
                  <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-slate-400">Nenhuma imagem cadastrada na loja.</p>
          )}
        </div>
      )}

      <input
        type="url"
        value={currentUrl}
        onChange={(e) => updateProps({ [propKey]: e.target.value })}
        placeholder="https://... (URL segura)"
        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-xs outline-none focus:border-blue-500"
      />
    </div>
  );

  return (
    <aside className="w-full lg:w-[300px] bg-white lg:border-l border-slate-200 flex flex-col h-full shrink-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Elemento</p>
        <p className="text-xs font-bold text-slate-900 truncate">{selectedElement.label}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {uploadError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px]">
            {uploadError}
          </div>
        )}

        {/* TÍTULO / TEXTO */}
        {(selectedElement.type === 'heading' || selectedElement.type === 'text') && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Texto</label>
              <textarea
                rows={selectedElement.type === 'heading' ? 2 : 4}
                value={String(selectedElement.props.text || '')}
                onChange={(e) => updateProps({ text: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-200 outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Fonte</label>
              <select
                value={selectedElement.style.fontFamily || ''}
                onChange={(e) =>
                  updateStyle({
                    fontFamily: (e.target.value || undefined) as AllowedStoreFont | undefined,
                  })
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="">Padrão global</option>
                {ALLOWED_STORE_FONTS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Tamanho</span>
                <span className="font-mono text-slate-500">
                  {selectedElement.style.fontSize || (selectedElement.type === 'heading' ? 30 : 15)}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={64}
                value={selectedElement.style.fontSize || (selectedElement.type === 'heading' ? 30 : 15)}
                onChange={(e) => updateStyle({ fontSize: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Peso</label>
              <div className="grid grid-cols-4 gap-1">
                {([400, 500, 600, 700] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateStyle({ fontWeight: w })}
                    className={`py-1.5 rounded-lg border font-bold ${
                      selectedElement.style.fontWeight === w
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Cor</span>
              <input
                type="color"
                value={selectedElement.style.textColor || '#0F172A'}
                onChange={(e) => updateStyle({ textColor: e.target.value.toUpperCase() })}
                className="w-8 h-8 rounded border border-slate-200 p-0.5"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Alinhamento</label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => updateStyle({ textAlign: a.id })}
                    className={`py-1.5 rounded-lg border flex justify-center ${
                      (selectedElement.style.textAlign || 'left') === a.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <a.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* TEXTO ANIMADO (REVEAL TEXT — FADE IN + BLUR) */}
        {selectedElement.type === 'reveal_text' && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Selo superior (opcional)
              </label>
              <input
                type="text"
                value={String(selectedElement.props.eyebrow || '')}
                onChange={(e) => updateProps({ eyebrow: e.target.value })}
                placeholder="Ex: NOVIDADE • DESTAQUE"
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Frase principal (palavra por palavra)
              </label>
              <textarea
                rows={3}
                value={String(selectedElement.props.text || '')}
                onChange={(e) => updateProps({ text: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-200 outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Subtítulo (opcional)
              </label>
              <textarea
                rows={2}
                value={String(selectedElement.props.subtitle || '')}
                onChange={(e) => updateProps({ subtitle: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-200 outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Escala tipográfica</label>
              <select
                value={String(selectedElement.props.size || 'display')}
                onChange={(e) => updateProps({ size: e.target.value })}
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="sm">Pequena (sm)</option>
                <option value="base">Base (base)</option>
                <option value="lg">Grande (lg)</option>
                <option value="xl">Extra grande (xl)</option>
                <option value="display">Display editorial (display)</option>
                <option value="huge">Impacto máximo (huge)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Fonte</label>
              <select
                value={selectedElement.style.fontFamily || ''}
                onChange={(e) =>
                  updateStyle({
                    fontFamily: (e.target.value || undefined) as AllowedStoreFont | undefined,
                  })
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="">Padrão global</option>
                {ALLOWED_STORE_FONTS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Alinhamento</label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      updateProps({ align: a.id });
                      updateStyle({ textAlign: a.id });
                    }}
                    className={`py-1.5 rounded-lg border flex justify-center ${
                      String(selectedElement.props.align || selectedElement.style.textAlign || 'center') ===
                      a.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <a.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cores</p>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Cor da frase</span>
                <input
                  type="color"
                  value={selectedElement.style.textColor || '#0F172A'}
                  onChange={(e) => updateStyle({ textColor: e.target.value.toUpperCase() })}
                  className="w-8 h-8 rounded border border-slate-200 p-0.5"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Cor do selo</span>
                <input
                  type="color"
                  value={String(selectedElement.props.eyebrowColor || '#10B981')}
                  onChange={(e) => updateProps({ eyebrowColor: e.target.value.toUpperCase() })}
                  className="w-8 h-8 rounded border border-slate-200 p-0.5"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">Fundo do bloco</span>
                <div className="flex items-center gap-1.5">
                  {selectedElement.style.backgroundColor && (
                    <button
                      type="button"
                      onClick={() => updateStyle({ backgroundColor: undefined })}
                      className="px-2 py-1 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:bg-slate-50"
                    >
                      Limpar
                    </button>
                  )}
                  <input
                    type="color"
                    value={selectedElement.style.backgroundColor || '#09090B'}
                    onChange={(e) =>
                      updateStyle({ backgroundColor: e.target.value.toUpperCase() })
                    }
                    className="w-8 h-8 rounded border border-slate-200 p-0.5"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ajustes do Efeito Fade In
              </p>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Desfoque (Blur)</span>
                  <span className="font-mono text-slate-500">
                    {Number(selectedElement.props.blur ?? 10)}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={Number(selectedElement.props.blur ?? 10)}
                  onChange={(e) => updateProps({ blur: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Deslocamento vertical</span>
                  <span className="font-mono text-slate-500">
                    {Number(selectedElement.props.yOffset ?? 24)}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={2}
                  value={Number(selectedElement.props.yOffset ?? 24)}
                  onChange={(e) => updateProps({ yOffset: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Duração</span>
                  <span className="font-mono text-slate-500">
                    {Number(selectedElement.props.duration ?? 0.8).toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.6}
                  step={0.05}
                  value={Number(selectedElement.props.duration ?? 0.8)}
                  onChange={(e) => updateProps({ duration: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Ritmo entre palavras</span>
                  <span className="font-mono text-slate-500">
                    {Math.round(Number(selectedElement.props.stagger ?? 0.045) * 1000)}ms
                  </span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.12}
                  step={0.005}
                  value={Number(selectedElement.props.stagger ?? 0.045)}
                  onChange={(e) => updateProps({ stagger: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Atraso inicial</span>
                  <span className="font-mono text-slate-500">
                    {Number(selectedElement.props.delay ?? 0).toFixed(2)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.2}
                  step={0.05}
                  value={Number(selectedElement.props.delay ?? 0)}
                  onChange={(e) => updateProps({ delay: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
              </div>
            </div>
          </>
        )}

        {/* IMAGEM */}
        {selectedElement.type === 'image' && (
          <>
            {renderImagePickerControls('imageUrl', String(selectedElement.props.imageUrl || ''))}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Proporção</label>
              <select
                value={selectedElement.style.aspectRatio || '16/9'}
                onChange={(e) =>
                  updateStyle({
                    aspectRatio: e.target.value as BuilderElementNode['style']['aspectRatio'],
                  })
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="16/9">16:9 (Widescreen)</option>
                <option value="4/3">4:3 (Clássica)</option>
                <option value="1/1">1:1 (Quadrada)</option>
                <option value="3/4">3:4 (Vertical)</option>
                <option value="21/9">21:9 (Banner largo)</option>
                <option value="auto">Automática</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Ajuste da imagem</label>
              <select
                value={selectedElement.style.objectFit || 'cover'}
                onChange={(e) =>
                  updateStyle({
                    objectFit: e.target.value as BuilderElementNode['style']['objectFit'],
                  })
                }
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="cover">Preencher (cover)</option>
                <option value="contain">Conter inteira (contain)</option>
                <option value="fill">Esticar (fill)</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Arredondamento</span>
                <span className="font-mono text-slate-500">
                  {selectedElement.style.borderRadius ?? 16}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                value={selectedElement.style.borderRadius ?? 16}
                onChange={(e) => updateStyle({ borderRadius: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Legenda (opcional)</label>
              <input
                type="text"
                value={String(selectedElement.props.caption || '')}
                onChange={(e) => updateProps({ caption: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </>
        )}

        {/* HERO BANNER / PROMO BANNER */}
        {(selectedElement.type === 'hero_banner' || selectedElement.type === 'promo_banner') && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Selo / Chamada superior</label>
              <input
                type="text"
                value={String(selectedElement.props.eyebrow || '')}
                onChange={(e) => updateProps({ eyebrow: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Título principal</label>
              <input
                type="text"
                value={String(selectedElement.props.title || '')}
                onChange={(e) => updateProps({ title: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Subtítulo</label>
              <textarea
                rows={3}
                value={String(selectedElement.props.subtitle || selectedElement.props.description || '')}
                onChange={(e) =>
                  updateProps(
                    selectedElement.type === 'hero_banner'
                      ? { subtitle: e.target.value }
                      : { description: e.target.value }
                  )
                }
                className="w-full p-2.5 rounded-lg border border-slate-200 resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Texto do botão</label>
              <input
                type="text"
                value={String(selectedElement.props.ctaText || '')}
                onChange={(e) => updateProps({ ctaText: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            {selectedElement.type === 'hero_banner' && (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600">Layout do Hero</label>
                  <select
                    value={String(selectedElement.props.layout || 'split')}
                    onChange={(e) => updateProps({ layout: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="split">Dividido (Texto + Imagem)</option>
                    <option value="centered">Centralizado</option>
                    <option value="banner">Banner em largura total</option>
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-semibold text-slate-600">Altura mínima</span>
                    <span className="font-mono text-slate-500">
                      {selectedElement.style.height || 380}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={220}
                    max={620}
                    step={10}
                    value={selectedElement.style.height || 380}
                    onChange={(e) => updateStyle({ height: Number(e.target.value) })}
                    className="w-full accent-blue-700"
                  />
                </div>
              </>
            )}
            {renderImagePickerControls('imageUrl', String(selectedElement.props.imageUrl || ''))}
          </>
        )}

        {/* BOTÃO DE COMPRA */}
        {selectedElement.type === 'buy_button' && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Texto do botão</label>
              <input
                type="text"
                value={String(selectedElement.props.text || '')}
                onChange={(e) => updateProps({ text: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Link de destino</label>
              <input
                type="text"
                value={String(selectedElement.props.linkUrl || '#produtos')}
                onChange={(e) => updateProps({ linkUrl: e.target.value })}
                placeholder="#produtos ou https://..."
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Cor de fundo</span>
              <input
                type="color"
                value={selectedElement.style.backgroundColor || '#1D4ED8'}
                onChange={(e) => updateStyle({ backgroundColor: e.target.value.toUpperCase() })}
                className="w-8 h-8 rounded border border-slate-200 p-0.5"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Cor do texto</span>
              <input
                type="color"
                value={selectedElement.style.textColor || '#FFFFFF'}
                onChange={(e) => updateStyle({ textColor: e.target.value.toUpperCase() })}
                className="w-8 h-8 rounded border border-slate-200 p-0.5"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Tamanho</label>
              <div className="grid grid-cols-3 gap-1">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateStyle({ buttonSize: sz })}
                    className={`py-1.5 rounded-lg border font-bold uppercase ${
                      (selectedElement.style.buttonSize || 'md') === sz
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* PRODUTOS & VITRINES COMERCIAIS */}
        {(selectedElement.type === 'product_grid' ||
          selectedElement.type === 'product_list' ||
          selectedElement.type === 'bestsellers' ||
          selectedElement.type === 'deals_showcase' ||
          selectedElement.type === 'promo_products' ||
          selectedElement.type === 'new_arrivals') && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Título da vitrine</label>
              <input
                type="text"
                value={String(selectedElement.props.title || '')}
                onChange={(e) => updateProps({ title: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Subtítulo</label>
              <input
                type="text"
                value={String(selectedElement.props.subtitle || '')}
                onChange={(e) => updateProps({ subtitle: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Máximo de itens</span>
                <span className="font-mono text-slate-500">
                  {Number(selectedElement.props.maxItems || 12)}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={Number(selectedElement.props.maxItems || 12)}
                onChange={(e) => updateProps({ maxItems: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </div>
            {selectedElement.type === 'product_grid' && (
              <>
                <label className="flex items-center justify-between py-1">
                  <span className="font-medium text-slate-700">Exibir filtro de categorias</span>
                  <input
                    type="checkbox"
                    checked={selectedElement.props.showCategoryFilter !== false}
                    onChange={(e) => updateProps({ showCategoryFilter: e.target.checked })}
                    className="accent-blue-700"
                  />
                </label>
                <label className="flex items-center justify-between py-1">
                  <span className="font-medium text-slate-700">Exibir barra de busca</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedElement.props.showSearchFilter)}
                    onChange={(e) => updateProps({ showSearchFilter: e.target.checked })}
                    className="accent-blue-700"
                  />
                </label>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600">Estilo do card</label>
                  <select
                    value={String(selectedElement.props.cardStyle || 'standard')}
                    onChange={(e) => updateProps({ cardStyle: e.target.value })}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="standard">Padrão</option>
                    <option value="minimal">Minimalista</option>
                    <option value="editorial">Editorial (4:5)</option>
                    <option value="tech">Técnico compacto</option>
                  </select>
                </div>
              </>
            )}
          </>
        )}

        {/* PRODUTO EM DESTAQUE (seleciona produto real da loja) */}
        {selectedElement.type === 'featured_product' && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Produto real em destaque</label>
              <select
                value={String(selectedElement.props.productId || '')}
                onChange={(e) => updateProps({ productId: e.target.value })}
                className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="">Automático (1º produto em oferta ou ativo)</option>
                {products
                  .filter((p) => p.active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — R$ {p.price.toFixed(2).replace('.', ',')}
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Selo superior</label>
              <input
                type="text"
                value={String(selectedElement.props.eyebrow || '')}
                onChange={(e) => updateProps({ eyebrow: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Texto do botão</label>
              <input
                type="text"
                value={String(selectedElement.props.ctaText || 'Comprar agora')}
                onChange={(e) => updateProps({ ctaText: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </>
        )}

        {/* BARRA DE ANÚNCIOS / FAIXA PROMOCIONAL / CTA / CONTADOR / ESPAÇADOR */}
        {(selectedElement.type === 'announcement_bar' ||
          selectedElement.type === 'promo_strip') && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Mensagem</label>
              <textarea
                rows={2}
                value={String(selectedElement.props.text || '')}
                onChange={(e) => updateProps({ text: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-200 resize-none"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600">Cor de fundo</span>
              <input
                type="color"
                value={selectedElement.style.backgroundColor || '#0F172A'}
                onChange={(e) => updateStyle({ backgroundColor: e.target.value.toUpperCase() })}
                className="w-8 h-8 rounded border border-slate-200 p-0.5"
              />
            </div>
          </>
        )}

        {selectedElement.type === 'cta_block' && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Título</label>
              <input
                type="text"
                value={String(selectedElement.props.title || '')}
                onChange={(e) => updateProps({ title: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Subtítulo</label>
              <textarea
                rows={2}
                value={String(selectedElement.props.subtitle || '')}
                onChange={(e) => updateProps({ subtitle: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-200 resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Texto do botão</label>
              <input
                type="text"
                value={String(selectedElement.props.ctaText || '')}
                onChange={(e) => updateProps({ ctaText: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </>
        )}

        {selectedElement.type === 'spacer' && (
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-semibold text-slate-600">Altura do espaçador</span>
              <span className="font-mono text-slate-500">{selectedElement.style.height || 40}px</span>
            </div>
            <input
              type="range"
              min={12}
              max={200}
              step={4}
              value={selectedElement.style.height || 40}
              onChange={(e) => updateStyle({ height: Number(e.target.value) })}
              className="w-full accent-blue-700"
            />
          </div>
        )}

        {selectedElement.type === 'store_header' && (
          <div className="space-y-2">
            <label className="flex items-center justify-between py-1">
              <span className="font-medium text-slate-700">Mostrar barra de busca</span>
              <input
                type="checkbox"
                checked={selectedElement.props.showSearch !== false}
                onChange={(e) => updateProps({ showSearch: e.target.checked })}
                className="accent-blue-700"
              />
            </label>
            <label className="flex items-center justify-between py-1">
              <span className="font-medium text-slate-700">Mostrar links de páginas</span>
              <input
                type="checkbox"
                checked={selectedElement.props.showNavigation !== false}
                onChange={(e) => updateProps({ showNavigation: e.target.checked })}
                className="accent-blue-700"
              />
            </label>
            <label className="flex items-center justify-between py-1">
              <span className="font-medium text-slate-700">Mostrar botão da sacola</span>
              <input
                type="checkbox"
                checked={selectedElement.props.showCart !== false}
                onChange={(e) => updateProps({ showCart: e.target.checked })}
                className="accent-blue-700"
              />
            </label>
          </div>
        )}

        {/* Fallback genérico de título/descrição para demais elementos */}
        {['about_store', 'contact_block', 'category_showcase', 'coupon_card', 'reviews_showcase', 'faq', 'testimonials', 'gallery'].includes(
          selectedElement.type
        ) && (
          <>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">Título</label>
              <input
                type="text"
                value={String(selectedElement.props.title || '')}
                onChange={(e) => updateProps({ title: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            {'subtitle' in selectedElement.props && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Subtítulo</label>
                <input
                  type="text"
                  value={String(selectedElement.props.subtitle || '')}
                  onChange={(e) => updateProps({ subtitle: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
                />
              </div>
            )}
            {'body' in selectedElement.props && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Texto principal</label>
                <textarea
                  rows={4}
                  value={String(selectedElement.props.body || '')}
                  onChange={(e) => updateProps({ body: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-200 resize-none"
                />
              </div>
            )}
          </>
        )}

        {/* Efeito individual de entrada para qualquer elemento */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Wand2 className="w-3 h-3 text-blue-600" />
            Efeito do Elemento
          </p>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">Animação de entrada</label>
            <select
              value={selectedElement.style.animation?.effect || 'inherit'}
              onChange={(e) =>
                updateStyle({
                  animation: {
                    ...selectedElement.style.animation,
                    effect: e.target.value as BuilderAnimationOverride['effect'],
                  },
                })
              }
              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
            >
              <option value="inherit">Herdar da seção / global</option>
              <option value="none">Desativar neste elemento</option>
              <option value="fade-blur-up">Fade + Blur + Subir</option>
              <option value="fade-up">Fade + Subir suave</option>
              <option value="fade-in">Fade puro</option>
              <option value="zoom-soft">Zoom suave</option>
              <option value="slide-left">Entrar da direita</option>
              <option value="slide-right">Entrar da esquerda</option>
            </select>
          </div>
          {(selectedElement.style.animation?.effect || 'inherit') !== 'none' && (
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Atraso do elemento</span>
                <span className="font-mono text-slate-500">
                  {(selectedElement.style.animation?.delay ?? 0).toFixed(2)}s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.2}
                step={0.05}
                value={selectedElement.style.animation?.delay ?? 0}
                onChange={(e) =>
                  updateStyle({
                    animation: {
                      ...selectedElement.style.animation,
                      effect: selectedElement.style.animation?.effect || 'inherit',
                      delay: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-blue-700"
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
