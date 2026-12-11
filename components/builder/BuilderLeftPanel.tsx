import React, { useMemo, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  GripVertical,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from 'lucide-react';
import type {
  AllowedStoreFont,
  BuilderDesignTokens,
  BuilderEffectsTokens,
  BuilderElementCategory,
  BuilderElementType,
  BuilderPageNode,
  BuilderScrollEffectStyle,
  BuilderSectionNode,
  BuilderSelectionTarget,
  StoreBuilderDocument,
} from '@shared';
import {
  ALLOWED_STORE_FONTS,
  DEFAULT_BUILDER_EFFECTS_TOKENS,
  normalizeSlug,
} from '@validation';
import {
  BUILDER_COLOR_PALETTES,
  BUILDER_EFFECT_PRESETS,
  BUILDER_ELEMENT_CATALOG,
  BUILDER_ELEMENT_CATEGORY_LABELS,
  BUILDER_TYPOGRAPHY_PAIRINGS,
  type ElementCatalogItem,
} from '../../src/builder/elementCatalog';
import { BUILDER_TEMPLATES } from '../../src/builder/templates';
import { RevealElement, RevealText } from '../../src/components/ui/reveal-text';

export type BuilderLeftTab =
  | 'elements'
  | 'sections'
  | 'pages'
  | 'design'
  | 'effects'
  | 'templates';

interface BuilderLeftPanelProps {
  activeTab: BuilderLeftTab;
  onTabChange: (tab: BuilderLeftTab) => void;
  document: StoreBuilderDocument;
  activePage: BuilderPageNode;
  selection: BuilderSelectionTarget;
  onSelect: (target: BuilderSelectionTarget) => void;
  onInsertElement: (type: BuilderElementType) => void;
  onMoveSection: (sectionId: string, direction: 'up' | 'down') => void;
  onDuplicateSection: (sectionId: string) => void;
  onToggleSectionHidden: (sectionId: string) => void;
  onToggleSectionLocked: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (title: string, slug: string) => void;
  onDuplicatePage: (pageId: string) => void;
  onRenamePage: (pageId: string, newTitle: string) => void;
  onDeletePage: (pageId: string) => void;
  onUpdateTokens: (updater: (prev: BuilderDesignTokens) => BuilderDesignTokens) => void;
  onResetTokensToTemplateDefault: () => void;
  onOpenTemplatesStore: () => void;
  onReplayEffects?: () => void;
}

const DraggableCatalogCard: React.FC<{
  item: ElementCatalogItem;
  onInsert: (type: BuilderElementType) => void;
}> = ({ item, onInsert }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `catalog-${item.type}`,
    data: { kind: 'catalog', elementType: item.type, label: item.name },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`group flex items-start justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-40 ring-2 ring-blue-500' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-500 shrink-0" />
          <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
        </div>
        <p className="text-[11px] text-slate-500 leading-snug mt-0.5 pl-5 line-clamp-2">
          {item.description}
        </p>
      </div>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onInsert(item.type);
        }}
        title={`Adicionar ${item.name}`}
        className="w-8 h-8 lg:w-6 lg:h-6 rounded-lg lg:rounded-md bg-slate-100 group-hover:bg-blue-600 group-hover:text-white text-slate-600 flex items-center justify-center shrink-0 transition-colors"
      >
        <Plus className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
      </button>
    </div>
  );
};

const COLOR_TOKEN_FIELDS: Array<{ key: keyof BuilderDesignTokens['colors']; label: string }> = [
  { key: 'primary', label: 'Cor primária' },
  { key: 'secondary', label: 'Cor secundária' },
  { key: 'accent', label: 'Cor de destaque' },
  { key: 'background', label: 'Cor de fundo' },
  { key: 'surface', label: 'Cor de superfície' },
  { key: 'textPrimary', label: 'Texto principal' },
  { key: 'textSecondary', label: 'Texto secundário' },
  { key: 'border', label: 'Cor das bordas' },
  { key: 'success', label: 'Sucesso' },
  { key: 'warning', label: 'Alerta' },
  { key: 'error', label: 'Erro' },
];

export const BuilderLeftPanel: React.FC<BuilderLeftPanelProps> = ({
  activeTab,
  onTabChange,
  document: builderDoc,
  activePage,
  selection,
  onSelect,
  onInsertElement,
  onMoveSection,
  onDuplicateSection,
  onToggleSectionHidden,
  onToggleSectionLocked,
  onDeleteSection,
  onSelectPage,
  onCreatePage,
  onDuplicatePage,
  onRenamePage,
  onDeletePage,
  onUpdateTokens,
  onResetTokensToTemplateDefault,
  onOpenTemplatesStore,
  onReplayEffects,
}) => {
  const [elementSearch, setElementSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<BuilderElementCategory | 'all'>('all');
  const [designSubTab, setDesignSubTab] = useState<'colors' | 'typography' | 'buttons' | 'layout'>('colors');
  const [effectPreviewKey, setEffectPreviewKey] = useState(0);

  // Estado para criação/renomeação de páginas
  const [newPageTitle, setNewPageTitle] = useState('');
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [renamingPageId, setRenamingPageId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const filteredCatalog = useMemo(() => {
    const q = elementSearch.trim().toLowerCase();
    return BUILDER_ELEMENT_CATALOG.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [elementSearch, activeCategory]);

  const groupedCatalog = useMemo(() => {
    const categories: BuilderElementCategory[] = [
      'structure',
      'commerce',
      'content',
      'marketing',
      'organization',
    ];
    return categories
      .map((cat) => ({
        category: cat,
        label: BUILDER_ELEMENT_CATEGORY_LABELS[cat],
        items: filteredCatalog.filter((i) => i.category === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredCatalog]);

  const tabs: Array<{ id: BuilderLeftTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'elements', label: 'Elementos', icon: Box },
    { id: 'sections', label: 'Seções', icon: Layers },
    { id: 'pages', label: 'Páginas', icon: FileText },
    { id: 'design', label: 'Design', icon: Palette },
    { id: 'effects', label: 'Efeitos', icon: Wand2 },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  ];

  const handleSubmitNewPage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPageTitle.trim();
    if (cleaned.length < 2) return;
    const slug = normalizeSlug(cleaned) || `pagina-${Date.now().toString(36)}`;
    onCreatePage(cleaned, slug);
    setNewPageTitle('');
    setIsCreatingPage(false);
  };

  const { tokens } = builderDoc;
  const activeEffects: BuilderEffectsTokens = {
    ...DEFAULT_BUILDER_EFFECTS_TOKENS,
    ...(tokens.effects ?? {}),
  };

  const updateEffects = (
    updater: (prev: BuilderEffectsTokens) => BuilderEffectsTokens,
    replayPreview = true
  ) => {
    onUpdateTokens((prev) => ({
      ...prev,
      effects: updater({
        ...DEFAULT_BUILDER_EFFECTS_TOKENS,
        ...(prev.effects ?? {}),
      }),
    }));
    if (replayPreview) {
      setEffectPreviewKey((k) => k + 1);
    }
  };

  const revealTextCatalogItem = BUILDER_ELEMENT_CATALOG.find(
    (item) => item.type === 'reveal_text'
  );

  return (
    <aside className="w-full lg:w-[310px] bg-white lg:border-r border-slate-200 flex flex-col lg:flex-row h-full shrink-0 overflow-hidden">
      {/* Navegação horizontal no mobile/tablet (< lg) para aproveitar 100% da largura do bottom sheet */}
      <nav
        aria-label="Abas do editor"
        className="lg:hidden grid grid-cols-6 gap-1 p-2 border-b border-slate-200 bg-slate-50/80 shrink-0"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[44px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                isActive
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <tab.icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] font-bold tracking-tight leading-none truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Rail vertical de navegação no desktop (lg+) */}
      <nav className="hidden lg:flex w-[62px] border-r border-slate-200 bg-slate-50/70 py-2.5 flex-col items-center gap-1 shrink-0">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`w-12 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                isActive
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="text-[9px] font-bold tracking-tight leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Conteúdo da aba ativa */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* ABA 1: ELEMENTOS */}
        {activeTab === 'elements' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 space-y-2.5">
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Biblioteca de Elementos
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Arraste para o canvas ou clique no + para adicionar.
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={elementSearch}
                  onChange={(e) => setElementSearch(e.target.value)}
                  placeholder="Buscar componente..."
                  className="w-full h-10 lg:h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-sm lg:text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${
                    activeCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Todos
                </button>
                {(Object.keys(BUILDER_ELEMENT_CATEGORY_LABELS) as BuilderElementCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${
                        activeCategory === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {BUILDER_ELEMENT_CATEGORY_LABELS[cat].split(' ')[0]}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {groupedCatalog.map((group) => (
                <div key={group.category} className="space-y-2">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                    {group.label}
                  </h3>
                  <div className="space-y-1.5">
                    {group.items.map((item) => (
                      <DraggableCatalogCard
                        key={item.type}
                        item={item}
                        onInsert={onInsertElement}
                      />
                    ))}
                  </div>
                </div>
              ))}
              {groupedCatalog.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">
                  Nenhum componente encontrado.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ABA 2: SEÇÕES */}
        {activeTab === 'sections' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Seções da Página
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {activePage.title} ({activePage.sections.length} seções)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTabChange('elements')}
                className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold hover:bg-blue-100"
              >
                + Nova
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {activePage.sections.map((section: BuilderSectionNode, index) => {
                const isSelected =
                  selection?.sectionId === section.id && selection?.pageId === activePage.id;
                return (
                  <div
                    key={section.id}
                    onClick={() =>
                      onSelect({ kind: 'section', pageId: activePage.id, sectionId: section.id })
                    }
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-bold truncate ${
                            section.hidden ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {section.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {section.elements.length}{' '}
                          {section.elements.length === 1 ? 'elemento' : 'elementos'}
                          {section.locked ? ' • bloqueada' : ''}
                        </p>
                      </div>
                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={section.locked || index === 0}
                          onClick={() => onMoveSection(section.id, 'up')}
                          title="Subir"
                          className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-25"
                        >
                          <ArrowUp className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={section.locked || index === activePage.sections.length - 1}
                          onClick={() => onMoveSection(section.id, 'down')}
                          title="Descer"
                          className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-25"
                        >
                          <ArrowDown className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSectionHidden(section.id)}
                          title={section.hidden ? 'Exibir' : 'Ocultar'}
                          className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-slate-200/70 text-slate-500"
                        >
                          {section.hidden ? (
                            <EyeOff className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-amber-600" />
                          ) : (
                            <Eye className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSectionLocked(section.id)}
                          title={section.locked ? 'Desbloquear posição' : 'Bloquear posição'}
                          className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-slate-200/70 text-slate-500"
                        >
                          {section.locked ? (
                            <Lock className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-blue-600" />
                          ) : (
                            <Unlock className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateSection(section.id)}
                          title="Duplicar"
                          className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-slate-200/70 text-slate-500"
                        >
                          <Copy className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                        </button>
                        {!section.locked && (
                          <button
                            type="button"
                            onClick={() => onDeleteSection(section.id)}
                            title="Excluir"
                            className="p-2 lg:p-1 rounded-lg lg:rounded hover:bg-red-100 text-slate-500 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA 3: PÁGINAS */}
        {activeTab === 'pages' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Páginas da Loja
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Sistema e páginas personalizadas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingPage((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 hover:bg-blue-800"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Nova
              </button>
            </div>

            {isCreatingPage && (
              <form
                onSubmit={handleSubmitNewPage}
                className="p-3 bg-blue-50/70 border-b border-blue-100 space-y-2"
              >
                <input
                  type="text"
                  autoFocus
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="Ex.: Promoções de Verão"
                  className="w-full h-8 px-2.5 rounded-lg border border-blue-200 bg-white text-xs outline-none focus:border-blue-500"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsCreatingPage(false)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-[11px] font-bold"
                  >
                    Criar página
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {builderDoc.pages.map((page) => {
                const isCurrent = page.id === activePage.id;
                const isRenaming = renamingPageId === page.id;

                return (
                  <div
                    key={page.id}
                    onClick={() => !isRenaming && onSelectPage(page.id)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isCurrent
                        ? 'border-blue-500 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {isRenaming ? (
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              onRenamePage(page.id, renameDraft);
                              setRenamingPageId(null);
                            }
                            if (e.key === 'Escape') setRenamingPageId(null);
                          }}
                          className="flex-1 h-7 px-2 rounded border border-blue-400 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onRenamePage(page.id, renameDraft);
                            setRenamingPageId(null);
                          }}
                          className="p-1 rounded bg-blue-600 text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {page.title}
                            </p>
                            {page.isSystem && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                Sistema
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-mono text-slate-400">/{page.slug}</p>
                        </div>

                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onDuplicatePage(page.id)}
                            title="Duplicar página"
                            className="p-1 rounded hover:bg-slate-200/70 text-slate-500"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!page.isSystem && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingPageId(page.id);
                                  setRenameDraft(page.title);
                                }}
                                title="Renomear página"
                                className="p-1 rounded hover:bg-slate-200/70 text-slate-500"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePage(page.id)}
                                title="Excluir página"
                                className="p-1 rounded hover:bg-red-100 text-slate-500 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA 4: DESIGN TOKENS GLOBAIS */}
        {activeTab === 'design' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Design Global
                </h2>
                <button
                  type="button"
                  onClick={onResetTokensToTemplateDefault}
                  title="Restaurar padrão do template"
                  className="text-[10px] font-bold text-slate-500 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restaurar
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 bg-slate-100 p-0.5 rounded-lg">
                {(
                  [
                    { id: 'colors', label: 'Cores' },
                    { id: 'typography', label: 'Fontes' },
                    { id: 'buttons', label: 'Botões' },
                    { id: 'layout', label: 'Layout' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setDesignSubTab(sub.id)}
                    className={`py-1.5 rounded-md text-[10px] font-bold transition-all ${
                      designSubTab === sub.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {designSubTab === 'colors' && (
                <>
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Paletas sugeridas
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {BUILDER_COLOR_PALETTES.map((palette) => (
                        <button
                          key={palette.id}
                          type="button"
                          onClick={() =>
                            onUpdateTokens((prev) => ({
                              ...prev,
                              colors: { ...palette.colors },
                              buttons: {
                                ...prev.buttons,
                                backgroundColor: palette.colors.primary,
                                borderColor: palette.colors.primary,
                              },
                            }))
                          }
                          className="p-2 rounded-lg border border-slate-200 hover:border-blue-400 text-left space-y-1.5 transition-colors"
                        >
                          <div className="flex items-center gap-1">
                            {[
                              palette.colors.primary,
                              palette.colors.secondary,
                              palette.colors.accent,
                              palette.colors.background,
                            ].map((hex, i) => (
                              <span
                                key={i}
                                style={{ backgroundColor: hex }}
                                className="w-4 h-4 rounded-full border border-slate-300"
                              />
                            ))}
                          </div>
                          <p className="text-[11px] font-bold text-slate-800 truncate">
                            {palette.name}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Tokens de cor
                    </p>
                    {COLOR_TOKEN_FIELDS.map(({ key, label }) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-700 font-medium">{label}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={tokens.colors[key]}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              onUpdateTokens((prev) => ({
                                ...prev,
                                colors: { ...prev.colors, [key]: val },
                                buttons:
                                  key === 'primary'
                                    ? { ...prev.buttons, backgroundColor: val, borderColor: val }
                                    : prev.buttons,
                              }));
                            }}
                            className="w-7 h-7 rounded cursor-pointer border border-slate-200 p-0.5 bg-white"
                          />
                          <input
                            type="text"
                            value={tokens.colors[key] || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                                onUpdateTokens((prev) => ({
                                  ...prev,
                                  colors: { ...prev.colors, [key]: val.toUpperCase() },
                                }));
                              }
                            }}
                            className="w-[74px] h-7 px-2 rounded border border-slate-200 font-mono text-[11px] uppercase"
                          />
                        </div>
                      </div>
                    ))}

                    {/* Cor personalizada da Scrollbar (por padrão neutra e discreta) */}
                    <div className="pt-2.5 mt-2.5 border-t border-slate-100 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-700 font-medium block">
                            Barra de rolagem
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {tokens.colors.scrollbarColor
                              ? 'Cor personalizada'
                              : 'Neutro padrão (automático)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={tokens.colors.scrollbarColor || '#64748B'}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              onUpdateTokens((prev) => ({
                                ...prev,
                                colors: { ...prev.colors, scrollbarColor: val },
                              }));
                            }}
                            className="w-7 h-7 rounded cursor-pointer border border-slate-200 p-0.5 bg-white"
                          />
                          <input
                            type="text"
                            value={tokens.colors.scrollbarColor || ''}
                            placeholder="Padrão"
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                onUpdateTokens((prev) => {
                                  const nextColors = { ...prev.colors };
                                  delete nextColors.scrollbarColor;
                                  return { ...prev, colors: nextColors };
                                });
                              } else if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                                onUpdateTokens((prev) => ({
                                  ...prev,
                                  colors: { ...prev.colors, scrollbarColor: val.toUpperCase() },
                                }));
                              }
                            }}
                            className="w-[74px] h-7 px-2 rounded border border-slate-200 font-mono text-[11px] uppercase"
                          />
                        </div>
                      </div>
                      {tokens.colors.scrollbarColor && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTokens((prev) => {
                              const nextColors = { ...prev.colors };
                              delete nextColors.scrollbarColor;
                              return { ...prev, colors: nextColors };
                            })
                          }
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                        >
                          Voltar para o padrão neutro
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              {designSubTab === 'typography' && (
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Combinações prontas
                    </p>
                    <div className="space-y-1">
                      {BUILDER_TYPOGRAPHY_PAIRINGS.map((pair) => (
                        <button
                          key={pair.id}
                          type="button"
                          onClick={() =>
                            onUpdateTokens((prev) => ({
                              ...prev,
                              typography: {
                                ...prev.typography,
                                headingFont: pair.headingFont,
                                bodyFont: pair.bodyFont,
                                buttonFont: pair.buttonFont,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 hover:border-blue-400 text-left text-xs font-semibold text-slate-800"
                        >
                          {pair.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(
                    [
                      { key: 'headingFont', label: 'Fonte dos títulos' },
                      { key: 'bodyFont', label: 'Fonte dos textos' },
                      { key: 'buttonFont', label: 'Fonte dos botões' },
                    ] as const
                  ).map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600">{label}</label>
                      <select
                        value={tokens.typography[key]}
                        onChange={(e) =>
                          onUpdateTokens((prev) => ({
                            ...prev,
                            typography: {
                              ...prev.typography,
                              [key]: e.target.value as AllowedStoreFont,
                            },
                          }))
                        }
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        {ALLOWED_STORE_FONTS.map((font) => (
                          <option key={font} value={font}>
                            {font}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}

                  <div className="space-y-2.5 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Tamanho dos títulos</span>
                        <span className="font-mono text-slate-500">{tokens.typography.headingSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={24}
                        max={58}
                        value={tokens.typography.headingSize}
                        onChange={(e) =>
                          onUpdateTokens((prev) => ({
                            ...prev,
                            typography: { ...prev.typography, headingSize: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Tamanho dos subtítulos</span>
                        <span className="font-mono text-slate-500">{tokens.typography.subtitleSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={30}
                        value={tokens.typography.subtitleSize}
                        onChange={(e) =>
                          onUpdateTokens((prev) => ({
                            ...prev,
                            typography: { ...prev.typography, subtitleSize: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Tamanho dos textos</span>
                        <span className="font-mono text-slate-500">{tokens.typography.bodySize}px</span>
                      </div>
                      <input
                        type="range"
                        min={13}
                        max={19}
                        value={tokens.typography.bodySize}
                        onChange={(e) =>
                          onUpdateTokens((prev) => ({
                            ...prev,
                            typography: { ...prev.typography, bodySize: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Altura das linhas</span>
                        <span className="font-mono text-slate-500">{tokens.typography.lineHeight}</span>
                      </div>
                      <input
                        type="range"
                        min={1.2}
                        max={1.9}
                        step={0.05}
                        value={tokens.typography.lineHeight}
                        onChange={(e) =>
                          onUpdateTokens((prev) => ({
                            ...prev,
                            typography: { ...prev.typography, lineHeight: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {designSubTab === 'buttons' && (
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-600">Formato</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'square', label: 'Reto', radius: 4 },
                          { id: 'rounded', label: 'Suave', radius: 12 },
                          { id: 'pill', label: 'Pílula', radius: 999 },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateTokens((prev) => ({
                              ...prev,
                              buttons: { ...prev.buttons, shape: opt.id, radius: opt.radius },
                            }))
                          }
                          className={`py-2 rounded-lg border text-xs font-bold ${
                            tokens.buttons.shape === opt.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Altura</span>
                      <span className="font-mono text-slate-500">{tokens.buttons.height}px</span>
                    </div>
                    <input
                      type="range"
                      min={36}
                      max={58}
                      value={tokens.buttons.height}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          buttons: { ...prev.buttons, height: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Espaçamento interno</span>
                      <span className="font-mono text-slate-500">{tokens.buttons.paddingX}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={40}
                      value={tokens.buttons.paddingX}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          buttons: { ...prev.buttons, paddingX: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">Cor do botão</span>
                    <input
                      type="color"
                      value={tokens.buttons.backgroundColor}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          buttons: { ...prev.buttons, backgroundColor: e.target.value.toUpperCase() },
                        }))
                      }
                      className="w-8 h-8 rounded border border-slate-200 p-0.5"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">Cor do texto</span>
                    <input
                      type="color"
                      value={tokens.buttons.textColor}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          buttons: { ...prev.buttons, textColor: e.target.value.toUpperCase() },
                        }))
                      }
                      className="w-8 h-8 rounded border border-slate-200 p-0.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">
                      Efeito ao passar o mouse
                    </label>
                    <select
                      value={tokens.buttons.hoverEffect}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          buttons: {
                            ...prev.buttons,
                            hoverEffect: e.target.value as BuilderDesignTokens['buttons']['hoverEffect'],
                          },
                        }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="lift">Elevação suave</option>
                      <option value="darken">Escurecer</option>
                      <option value="glow">Brilho destaque</option>
                      <option value="outline">Suavizar opacidade</option>
                    </select>
                  </div>
                </div>
              )}

              {designSubTab === 'layout' && (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Largura máxima</span>
                      <span className="font-mono text-slate-500">{tokens.layout.maxWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min={1024}
                      max={1440}
                      step={20}
                      value={tokens.layout.maxWidth}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: { ...prev.layout, maxWidth: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Espaço entre seções</span>
                      <span className="font-mono text-slate-500">{tokens.layout.sectionGap}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={64}
                      step={4}
                      value={tokens.layout.sectionGap}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: { ...prev.layout, sectionGap: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Arredondamento dos cards</span>
                      <span className="font-mono text-slate-500">{tokens.layout.cardRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      value={tokens.layout.cardRadius}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: { ...prev.layout, cardRadius: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Espaçamento dos produtos</span>
                      <span className="font-mono text-slate-500">{tokens.layout.productGap}px</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={36}
                      step={2}
                      value={tokens.layout.productGap}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: { ...prev.layout, productGap: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">
                      Colunas de produtos (Desktop)
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {([2, 3, 4, 5] as const).map((cols) => (
                        <button
                          key={cols}
                          type="button"
                          onClick={() =>
                            onUpdateTokens((prev) => ({
                              ...prev,
                              layout: { ...prev.layout, productColumnsDesktop: cols },
                            }))
                          }
                          className={`py-1.5 rounded-lg border text-xs font-bold ${
                            tokens.layout.productColumnsDesktop === cols
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {cols}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">
                      Estilo do cabeçalho
                    </label>
                    <select
                      value={tokens.layout.headerVariant}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: {
                            ...prev.layout,
                            headerVariant: e.target.value as BuilderDesignTokens['layout']['headerVariant'],
                          },
                        }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="classic">Clássico</option>
                      <option value="minimal">Minimalista</option>
                      <option value="centered">Centralizado</option>
                      <option value="editorial">Editorial</option>
                      <option value="bold">Destaque colorido</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">
                      Estilo do rodapé
                    </label>
                    <select
                      value={tokens.layout.footerVariant}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: {
                            ...prev.layout,
                            footerVariant: e.target.value as BuilderDesignTokens['layout']['footerVariant'],
                          },
                        }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="classic">Clássico claro</option>
                      <option value="columns">Colunas amplas</option>
                      <option value="minimal">Minimalista</option>
                      <option value="dark">Escuro premium</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600">Altura do cabeçalho</span>
                      <span className="font-mono text-slate-500">{tokens.layout.headerHeight}px</span>
                    </div>
                    <input
                      type="range"
                      min={56}
                      max={100}
                      step={2}
                      value={tokens.layout.headerHeight}
                      onChange={(e) =>
                        onUpdateTokens((prev) => ({
                          ...prev,
                          layout: { ...prev.layout, headerHeight: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-blue-700"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 5: EFEITOS & ANIMAÇÕES */}
        {activeTab === 'effects' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-blue-600" />
                    Efeitos & Movimento
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fade in em textos e elementos ao rolar e ao arrastar.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800">Efeitos ativos na loja</p>
                  <p className="text-[10px] text-slate-500">
                    {activeEffects.enabled
                      ? 'Animações ativadas ao rolar e arrastar'
                      : 'Todos os blocos aparecem estáticos'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeEffects.enabled}
                  onClick={() =>
                    updateEffects((prev) => ({
                      ...prev,
                      enabled: !prev.enabled,
                      preset: !prev.enabled && prev.preset === 'off' ? 'editorial-blur' : prev.preset,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    activeEffects.enabled ? 'bg-blue-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      activeEffects.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* Prévia interativa ao vivo */}
              <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#09090b] text-white p-3.5 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    Prévia ao vivo
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEffectPreviewKey((k) => k + 1)}
                      className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      <Play className="w-2.5 h-2.5" />
                      Reproduzir
                    </button>
                    {onReplayEffects && (
                      <button
                        type="button"
                        onClick={() => {
                          setEffectPreviewKey((k) => k + 1);
                          onReplayEffects();
                        }}
                        title="Reproduzir efeitos nas seções do canvas"
                        className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        No canvas
                      </button>
                    )}
                  </div>
                </div>

                <div
                  key={`preview-${effectPreviewKey}-${activeEffects.preset}-${activeEffects.elementEffect}-${activeEffects.enabled}`}
                  className="py-2 space-y-2.5 min-h-[108px] flex flex-col justify-center"
                >
                  {activeEffects.enabled && activeEffects.textRevealEnabled ? (
                    <RevealText
                      as="p"
                      size="15px"
                      align="left"
                      inheritStyle
                      immediate
                      blur={activeEffects.blur}
                      yOffset={Math.min(28, activeEffects.yOffset)}
                      duration={activeEffects.duration}
                      stagger={activeEffects.stagger}
                      delay={0}
                      className="font-bold text-white leading-snug"
                    >
                      Texto surgindo com fade e desfoque suave
                    </RevealText>
                  ) : (
                    <p className="text-[15px] font-bold text-white leading-snug">
                      Texto exibido sem animação de palavras
                    </p>
                  )}

                  <RevealElement
                    variant={activeEffects.elementEffect}
                    enabled={activeEffects.enabled && activeEffects.elementRevealEnabled}
                    immediate
                    blur={activeEffects.blur}
                    yOffset={Math.min(28, activeEffects.yOffset)}
                    duration={activeEffects.duration}
                    delay={0.14}
                  >
                    <div className="rounded-lg bg-white/[0.07] border border-white/10 px-2.5 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                          <Sparkles className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-white truncate">
                            Bloco / Card de produto
                          </p>
                          <p className="text-[9px] text-neutral-400 truncate">
                            Entrada suave ao aparecer na tela
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-neutral-300 shrink-0">
                        {activeEffects.enabled ? `${activeEffects.duration.toFixed(2)}s` : 'off'}
                      </span>
                    </div>
                  </RevealElement>
                </div>
              </div>

              {/* Arraste o bloco de Texto Animado direto da aba Efeitos */}
              {revealTextCatalogItem && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Arraste para o canvas
                  </p>
                  <DraggableCatalogCard
                    item={revealTextCatalogItem}
                    onInsert={onInsertElement}
                  />
                </div>
              )}

              {/* Presets prontos */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Estilos prontos (1 clique)
                </p>
                <div className="space-y-1.5">
                  {BUILDER_EFFECT_PRESETS.map((preset) => {
                    const isActive = activeEffects.preset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          updateEffects(() => ({ ...preset.config }));
                          onReplayEffects?.();
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{preset.name}</span>
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              isActive
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {preset.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Controles de Texto e Elementos */}
              {activeEffects.enabled && (
                <>
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Onde aplicar
                    </p>
                    <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white cursor-pointer">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-slate-800 block">
                          Fade In em textos (palavra por palavra)
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Títulos, hero, chamadas e textos animados
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={activeEffects.textRevealEnabled}
                        onChange={(e) =>
                          updateEffects((prev) => ({
                            ...prev,
                            textRevealEnabled: e.target.checked,
                          }))
                        }
                        className="accent-blue-700 w-4 h-4 shrink-0"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-white cursor-pointer">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-slate-800 block">
                          Fade In em seções e elementos
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Banners, cards, grades, imagens e botões
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={activeEffects.elementRevealEnabled}
                        onChange={(e) =>
                          updateEffects((prev) => ({
                            ...prev,
                            elementRevealEnabled: e.target.checked,
                          }))
                        }
                        className="accent-blue-700 w-4 h-4 shrink-0"
                      />
                    </label>
                  </div>

                  {/* Tipo de animação dos elementos */}
                  {activeEffects.elementRevealEnabled && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Animação dos elementos
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'fade-blur-up', label: 'Fade + Blur' },
                            { id: 'fade-up', label: 'Subir suave' },
                            { id: 'fade-in', label: 'Fade puro' },
                            { id: 'zoom-soft', label: 'Zoom suave' },
                            { id: 'slide-left', label: 'Da direita' },
                            { id: 'slide-right', label: 'Da esquerda' },
                          ] as Array<{ id: BuilderScrollEffectStyle; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updateEffects((prev) => ({
                                ...prev,
                                elementEffect: opt.id,
                              }));
                              onReplayEffects?.();
                            }}
                            className={`py-2 px-2 rounded-lg border text-[11px] font-bold transition-colors ${
                              activeEffects.elementEffect === opt.id
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ajustes finos */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Ajuste fino do movimento
                    </p>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Desfoque (Blur)</span>
                        <span className="font-mono text-slate-500">{activeEffects.blur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={1}
                        value={activeEffects.blur}
                        onChange={(e) =>
                          updateEffects((prev) => ({ ...prev, blur: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Deslocamento vertical</span>
                        <span className="font-mono text-slate-500">{activeEffects.yOffset}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        step={2}
                        value={activeEffects.yOffset}
                        onChange={(e) =>
                          updateEffects((prev) => ({ ...prev, yOffset: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Duração</span>
                        <span className="font-mono text-slate-500">
                          {activeEffects.duration.toFixed(2)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={1.4}
                        step={0.05}
                        value={activeEffects.duration}
                        onChange={(e) =>
                          updateEffects((prev) => ({
                            ...prev,
                            duration: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Ritmo entre palavras</span>
                        <span className="font-mono text-slate-500">
                          {Math.round(activeEffects.stagger * 1000)}ms
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.015}
                        max={0.1}
                        step={0.005}
                        value={activeEffects.stagger}
                        onChange={(e) =>
                          updateEffects((prev) => ({
                            ...prev,
                            stagger: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-slate-600">Atraso inicial</span>
                        <span className="font-mono text-slate-500">
                          {activeEffects.delay.toFixed(2)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.6}
                        step={0.05}
                        value={activeEffects.delay}
                        onChange={(e) =>
                          updateEffects((prev) => ({ ...prev, delay: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-700"
                      />
                    </div>
                  </div>

                  {/* Comportamento ao rolar / editor */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Comportamento
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateEffects((prev) => ({ ...prev, once: true }), false)}
                        className={`py-2 px-2 rounded-lg border text-[11px] font-bold ${
                          activeEffects.once
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        1x ao aparecer
                      </button>
                      <button
                        type="button"
                        onClick={() => updateEffects((prev) => ({ ...prev, once: false }), false)}
                        className={`py-2 px-2 rounded-lg border text-[11px] font-bold ${
                          !activeEffects.once
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        Sempre ao rolar
                      </button>
                    </div>

                    <label className="flex items-center justify-between gap-2 py-1 cursor-pointer">
                      <span className="text-[11px] font-medium text-slate-700">
                        Animar ao arrastar e rolar no editor
                      </span>
                      <input
                        type="checkbox"
                        checked={activeEffects.previewInEditor}
                        onChange={(e) =>
                          updateEffects(
                            (prev) => ({ ...prev, previewInEditor: e.target.checked }),
                            false
                          )
                        }
                        className="accent-blue-700"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ABA 6: TEMPLATES */}
        {activeTab === 'templates' && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-3 border-b border-slate-100 space-y-2.5">
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Loja de Templates
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Modelo ativo: <strong className="text-slate-800">{builderDoc.templateName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenTemplatesStore}
                className="w-full py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Explorar Loja de Templates ({BUILDER_TEMPLATES.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {BUILDER_TEMPLATES.map((tpl) => {
                const isCurrent = tpl.id === builderDoc.templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={onOpenTemplatesStore}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                      isCurrent
                        ? 'border-blue-500 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-slate-900 truncate">{tpl.name}</span>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                        {tpl.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      {[
                        tpl.previewBackground,
                        tpl.previewSurface,
                        tpl.previewAccent,
                        tpl.previewSecondary,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          style={{ backgroundColor: hex }}
                          className="w-4 h-4 rounded-full border border-slate-300"
                        />
                      ))}
                      {isCurrent && (
                        <span className="ml-auto text-[10px] font-bold text-blue-700">Em uso</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{tpl.shortDescription}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
