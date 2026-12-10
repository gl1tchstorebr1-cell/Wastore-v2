import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import {
  AlertCircle,
  Box,
  CheckCircle2,
  Eye,
  Layers,
  Monitor,
  Palette,
  Sliders,
  Smartphone,
  Tablet,
  Wand2,
  X,
} from 'lucide-react';
import type {
  BuilderDesignTokens,
  BuilderDeviceMode,
  BuilderElementNode,
  BuilderElementType,
  BuilderSaveState,
  BuilderSectionNode,
  BuilderSelectionTarget,
  StoreBuilderDocument,
  StoreBuilderVersionSummary,
} from '@shared';
import { normalizeSlug } from '@validation';
import { BuilderInspectorPanel } from '../components/builder/BuilderInspectorPanel';
import { BuilderLeftPanel, type BuilderLeftTab } from '../components/builder/BuilderLeftPanel';
import { BuilderRenderer } from '../components/builder/BuilderRenderer';
import { BuilderTopBar } from '../components/builder/BuilderTopBar';
import { BuilderVersionHistoryModal } from '../components/builder/BuilderVersionHistoryModal';
import { TemplatesStoreModal } from '../components/builder/TemplatesStoreModal';
import {
  createCustomBuilderPage,
  createElementNode,
  createSectionFromElement,
  duplicateSectionNode,
  generateBuilderId,
} from '../src/builder/elementCatalog';
import { getTemplateDemoCatalog } from '../src/builder/templateCatalogs';
import { createDefaultBuilderDocument, getBuilderTemplateById } from '../src/builder/templates';
import { useAuth } from '../src/contexts/AuthContext';
import { useStoreContext } from '../src/contexts/StoreContext';
import { frontendBuilderService, localBuilderStorage } from '../src/services/builder/builderService';
import { sanitizeStoreLogoUrl, useAppContext } from '../store';

const MAX_UNDO_HISTORY = 35;

export const VisualEditor: React.FC = () => {
  const navigate = useNavigate();
  const { settings, products, saveSettings, replaceCatalogFromTemplate } = useAppContext();
  const { authMode, accessToken, activeStoreId } = useAuth();
  const { activeStore, storeSettings } = useStoreContext();

  const isRemoteMode = authMode === 'supabase' && Boolean(accessToken) && Boolean(activeStoreId);
  const storeName = activeStore?.commercial_name || activeStore?.name || settings.name;
  const effectiveLogoUrl = sanitizeStoreLogoUrl(
    isRemoteMode ? storeSettings?.logo_url : settings.logoUrl
  );

  // Estado principal do documento + histórico Undo/Redo
  const [builderDoc, setBuilderDoc] = useState<StoreBuilderDocument>(() =>
    createDefaultBuilderDocument({
      storeName,
      logoUrl: effectiveLogoUrl,
      tagline: settings.description,
    })
  );
  const [publishedDoc, setPublishedDoc] = useState<StoreBuilderDocument | null>(null);
  const [versions, setVersions] = useState<StoreBuilderVersionSummary[]>([]);
  const [undoStack, setUndoStack] = useState<StoreBuilderDocument[]>([]);
  const [redoStack, setRedoStack] = useState<StoreBuilderDocument[]>([]);

  // Estado de navegação, seleção, viewport e painéis
  const [activePageId, setActivePageId] = useState<string>('page-home');
  const [leftTab, setLeftTab] = useState<BuilderLeftTab>('elements');
  const [device, setDevice] = useState<BuilderDeviceMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'mobile' : 'desktop'
  );
  const [selection, setSelection] = useState<BuilderSelectionTarget>(null);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  // Modais e estados de persistência
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [saveState, setSaveState] = useState<BuilderSaveState>('saved');
  const [hasUnsavedDraftChanges, setHasUnsavedDraftChanges] = useState(false);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Estado de Drag-and-Drop e replay de efeitos
  const [activeDragInfo, setActiveDragInfo] = useState<{
    kind: 'catalog' | 'section';
    label: string;
  } | null>(null);
  const [effectsReplayKey, setEffectsReplayKey] = useState(0);
  const [sectionDropNonces, setSectionDropNonces] = useState<Record<string, number>>({});

  const triggerSectionReveal = useCallback((sectionId: string) => {
    setSectionDropNonces((prev) => ({
      ...prev,
      [sectionId]: (prev[sectionId] || 0) + 1,
    }));
  }, []);

  const handleReplayEffects = useCallback(() => {
    setEffectsReplayKey((k) => k + 1);
  }, []);

  const autosaveTimerRef = useRef<number | null>(null);
  const isInitialLoadRef = useRef(true);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  // Sensores DnD otimizados para mouse, toque e teclado (evitando movimentos acidentais)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Carrega rascunho/publicado inicial do backend (Supabase) ou storage local legado
  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      setIsLoading(true);
      try {
        const state = isRemoteMode
          ? await frontendBuilderService.getState(accessToken!, activeStoreId!)
          : localBuilderStorage.getState(settings.id || 'local-store');

        if (!active) return;

        const loadedDoc =
          state.draftConfig ??
          state.publishedConfig ??
          createDefaultBuilderDocument({
            storeName,
            logoUrl: effectiveLogoUrl,
            tagline: settings.description,
          });

        setBuilderDoc(loadedDoc);
        setPublishedDoc(state.publishedConfig);
        setVersions(state.versions || []);
        setActivePageId(loadedDoc.pages[0]?.id || 'page-home');
        setHasUnpublishedChanges(state.hasUnpublishedChanges);
        setSaveState(state.publishedConfig && !state.hasUnpublishedChanges ? 'published' : 'saved');
        setHasUnsavedDraftChanges(false);
      } catch (err) {
        if (!active) return;
        showToast(
          'error',
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar o rascunho. Iniciando com o template padrão.'
        );
      } finally {
        if (active) {
          setIsLoading(false);
          window.setTimeout(() => {
            isInitialLoadRef.current = false;
          }, 100);
        }
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, [isRemoteMode, accessToken, activeStoreId, settings.id, effectiveLogoUrl, settings.description, storeName, showToast]);

  // Aviso ao tentar fechar a aba com alterações pendentes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedDraftChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedDraftChanges]);

  // Helper central que registra histórico Undo/Redo e marca alterações pendentes
  const commitDocChange = useCallback(
    (updater: (prev: StoreBuilderDocument) => StoreBuilderDocument) => {
      setBuilderDoc((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        setUndoStack((stack) => [...stack.slice(-(MAX_UNDO_HISTORY - 1)), prev]);
        setRedoStack([]);
        setHasUnsavedDraftChanges(true);
        setHasUnpublishedChanges(true);
        setSaveState('pending');
        return { ...next, updatedAt: new Date().toISOString() };
      });
    },
    []
  );

  // Salvar rascunho (manual ou autosave com debounce)
  const handleSaveDraft = useCallback(
    async (silent = false) => {
      setSaveState('saving');
      try {
        const state = isRemoteMode
          ? await frontendBuilderService.saveDraft(accessToken!, activeStoreId!, builderDoc)
          : localBuilderStorage.saveDraft(settings.id || 'local-store', builderDoc);

        setPublishedDoc(state.publishedConfig);
        setVersions(state.versions);
        setHasUnsavedDraftChanges(false);
        setHasUnpublishedChanges(state.hasUnpublishedChanges);
        setSaveState('saved');
        if (!silent) showToast('success', 'Rascunho salvo com segurança.');
      } catch (err) {
        setSaveState('error');
        showToast('error', err instanceof Error ? err.message : 'Erro ao salvar rascunho.');
      }
    },
    [isRemoteMode, accessToken, activeStoreId, builderDoc, settings.id, showToast]
  );

  // Autosave com debounce de 2.4s após alterações
  useEffect(() => {
    if (isInitialLoadRef.current || !hasUnsavedDraftChanges) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      void handleSaveDraft(true);
    }, 2400);

    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [builderDoc, hasUnsavedDraftChanges, handleSaveDraft]);

  // Undo / Redo + atalhos de teclado Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  const handleUndo = useCallback(() => {
    setUndoStack((prevStack) => {
      if (prevStack.length === 0) return prevStack;
      const previous = prevStack[prevStack.length - 1];
      setBuilderDoc((current) => {
        setRedoStack((r) => [...r, current]);
        return previous;
      });
      setHasUnsavedDraftChanges(true);
      setHasUnpublishedChanges(true);
      setSaveState('pending');
      return prevStack.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevStack) => {
      if (prevStack.length === 0) return prevStack;
      const next = prevStack[prevStack.length - 1];
      setBuilderDoc((current) => {
        setUndoStack((u) => [...u, current]);
        return next;
      });
      setHasUnsavedDraftChanges(true);
      setHasUnpublishedChanges(true);
      setSaveState('pending');
      return prevStack.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileLeftOpen(false);
        setMobileRightOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleUndo();
      } else if (
        (e.metaKey || e.ctrlKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Publicar alterações na loja pública
  const handlePublish = async () => {
    setIsBusy(true);
    setSaveState('saving');
    try {
      const state = isRemoteMode
        ? await frontendBuilderService.publish(accessToken!, activeStoreId!, builderDoc)
        : localBuilderStorage.publish(settings.id || 'local-store', builderDoc);

      setPublishedDoc(state.publishedConfig);
      setVersions(state.versions);
      setHasUnsavedDraftChanges(false);
      setHasUnpublishedChanges(false);
      setSaveState('published');

      // Mantém AppContext local sincronizado com cor primária e raios publicados
      await saveSettings({
        ...settings,
        primaryColor: builderDoc.tokens.colors.primary,
        buttonRadius: Math.min(24, builderDoc.tokens.buttons.radius),
        cardRadius: builderDoc.tokens.layout.cardRadius,
      });

      showToast('success', 'Alterações publicadas! Sua loja pública já está atualizada.');
    } catch (err) {
      setSaveState('error');
      showToast('error', err instanceof Error ? err.message : 'Erro ao publicar alterações.');
    } finally {
      setIsBusy(false);
    }
  };

  // Aplicar template da Loja de Templates (com opção de importar catálogo de exemplo do nicho)
  const handleApplyTemplate = async (
    templateId: string,
    publishImmediately: boolean,
    importDemoCatalog = false
  ) => {
    setIsBusy(true);
    try {
      const state = isRemoteMode
        ? await frontendBuilderService.applyTemplate(
            accessToken!,
            activeStoreId!,
            templateId,
            publishImmediately
          )
        : localBuilderStorage.applyTemplate(
            settings.id || 'local-store',
            templateId,
            storeName,
            publishImmediately
          );

      const nextDoc = state.draftConfig ?? state.publishedConfig;
      if (nextDoc) {
        setUndoStack((u) => [...u.slice(-(MAX_UNDO_HISTORY - 1)), builderDoc]);
        setRedoStack([]);
        setBuilderDoc(nextDoc);
        setActivePageId(nextDoc.pages[0]?.id || 'page-home');
        setSelection(null);
      }

      if (importDemoCatalog) {
        const demoCatalog = getTemplateDemoCatalog(templateId);
        await replaceCatalogFromTemplate({
          categories: demoCatalog.categories,
          products: demoCatalog.products,
          banners: demoCatalog.banners,
          segment: demoCatalog.nicheLabel,
          reviews: demoCatalog.reviews,
        });
      }

      if (publishImmediately && nextDoc) {
        await saveSettings({
          ...settings,
          primaryColor: nextDoc.tokens.colors.primary,
          buttonRadius: Math.min(24, nextDoc.tokens.buttons.radius),
          cardRadius: nextDoc.tokens.layout.cardRadius,
          ...(importDemoCatalog
            ? (() => {
                const demoCatalog = getTemplateDemoCatalog(templateId);
                return {
                  segment: demoCatalog.nicheLabel,
                  banners: demoCatalog.banners,
                };
              })()
            : {}),
        });
      }

      setPublishedDoc(state.publishedConfig);
      setVersions(state.versions);
      setHasUnsavedDraftChanges(false);
      setHasUnpublishedChanges(state.hasUnpublishedChanges);
      setSaveState(publishImmediately ? 'published' : 'saved');
      showToast(
        'success',
        publishImmediately
          ? importDemoCatalog
            ? 'Template e catálogo de exemplo do nicho aplicados e publicados!'
            : 'Novo template aplicado e publicado com sucesso! Backup salvo no histórico.'
          : importDemoCatalog
            ? 'Template e catálogo de exemplo carregados no rascunho. Personalize e clique em Publicar.'
            : 'Template carregado no rascunho. Personalize à vontade e clique em Publicar quando estiver pronto.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao aplicar template.');
    } finally {
      setIsBusy(false);
    }
  };

  // Restaurar versão do histórico
  const handleRestoreVersion = async (versionId: string, publishImmediately: boolean) => {
    setIsBusy(true);
    try {
      const state = isRemoteMode
        ? await frontendBuilderService.restoreVersion(
            accessToken!,
            activeStoreId!,
            versionId,
            publishImmediately
          )
        : localBuilderStorage.restoreVersion(
            settings.id || 'local-store',
            versionId,
            publishImmediately
          );

      const nextDoc = state.draftConfig ?? state.publishedConfig;
      if (nextDoc) {
        setBuilderDoc(nextDoc);
        setActivePageId(nextDoc.pages[0]?.id || 'page-home');
        setSelection(null);
      }
      setPublishedDoc(state.publishedConfig);
      setVersions(state.versions);
      setHasUnsavedDraftChanges(false);
      setHasUnpublishedChanges(state.hasUnpublishedChanges);
      setSaveState(publishImmediately ? 'published' : 'saved');
      showToast(
        'success',
        publishImmediately ? 'Versão restaurada e publicada!' : 'Versão restaurada no rascunho.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao restaurar versão.');
    } finally {
      setIsBusy(false);
    }
  };

  // Upload de imagem (Supabase Storage isolado por tenant ou Data URL no modo local legado)
  const handleUploadImage = async (file: File): Promise<string> => {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('A imagem deve ter no máximo 2 MB.');
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new Error('Formato não suportado. Use PNG, JPEG ou WebP.');
    }

    if (isRemoteMode) {
      const asset = await frontendBuilderService.uploadBuilderImage(
        accessToken!,
        activeStoreId!,
        file
      );
      return asset.publicUrl;
    }

    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler imagem local.'));
      reader.readAsDataURL(file);
    });
  };

  const activePage = useMemo(() => {
    return (
      builderDoc.pages.find((p) => p.id === activePageId) ||
      builderDoc.pages[0]
    );
  }, [builderDoc.pages, activePageId]);

  // Helpers de edição de seções e elementos na página ativa
  const updateActivePageSections = useCallback(
    (updater: (sections: BuilderSectionNode[]) => BuilderSectionNode[]) => {
      commitDocChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id ? { ...p, sections: updater(p.sections) } : p
        ),
      }));
    },
    [commitDocChange, activePage.id]
  );

  const handleInsertElementAt = useCallback(
    (type: BuilderElementType, insertIndex?: number) => {
      const newSec = createSectionFromElement(type);
      updateActivePageSections((sections) => {
        const footerIdx = sections.findIndex((s) => s.kind === 'store_footer');
        const targetIdx =
          insertIndex !== undefined
            ? insertIndex
            : footerIdx >= 0
              ? footerIdx
              : sections.length;
        const copy = [...sections];
        copy.splice(targetIdx, 0, newSec);
        return copy;
      });
      triggerSectionReveal(newSec.id);
      setSelection({
        kind: 'element',
        pageId: activePage.id,
        sectionId: newSec.id,
        elementId: newSec.elements[0].id,
      });
    },
    [updateActivePageSections, activePage.id, triggerSectionReveal]
  );

  const handleMoveSection = useCallback(
    (sectionId: string, direction: 'up' | 'down') => {
      updateActivePageSections((sections) => {
        const idx = sections.findIndex((s) => s.id === sectionId);
        if (idx < 0) return sections;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= sections.length) return sections;
        return arrayMove(sections, idx, targetIdx);
      });
      triggerSectionReveal(sectionId);
    },
    [updateActivePageSections, triggerSectionReveal]
  );

  const handleDuplicateSection = useCallback(
    (sectionId: string) => {
      const source = activePage.sections.find((s) => s.id === sectionId);
      if (!source) return;
      const cloned = duplicateSectionNode(source);
      updateActivePageSections((sections) => {
        const idx = sections.findIndex((s) => s.id === sectionId);
        if (idx < 0) return sections;
        const copy = [...sections];
        copy.splice(idx + 1, 0, cloned);
        return copy;
      });
      triggerSectionReveal(cloned.id);
    },
    [activePage.sections, updateActivePageSections, triggerSectionReveal]
  );

  const handleToggleSectionHidden = useCallback(
    (sectionId: string) => {
      updateActivePageSections((sections) =>
        sections.map((s) => (s.id === sectionId ? { ...s, hidden: !s.hidden } : s))
      );
    },
    [updateActivePageSections]
  );

  const handleToggleSectionLocked = useCallback(
    (sectionId: string) => {
      updateActivePageSections((sections) =>
        sections.map((s) => (s.id === sectionId ? { ...s, locked: !s.locked } : s))
      );
    },
    [updateActivePageSections]
  );

  const handleDeleteSection = useCallback(
    (sectionId: string) => {
      updateActivePageSections((sections) => sections.filter((s) => s.id !== sectionId));
      setSelection((sel) => (sel?.sectionId === sectionId ? null : sel));
    },
    [updateActivePageSections]
  );

  const handleDeleteElement = useCallback(
    (sectionId: string, elementId: string) => {
      updateActivePageSections((sections) =>
        sections.map((s) =>
          s.id === sectionId
            ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
            : s
        )
      );
      setSelection({ kind: 'section', pageId: activePage.id, sectionId });
    },
    [updateActivePageSections, activePage.id]
  );

  const handleUpdateSection = useCallback(
    (sectionId: string, updater: (prev: BuilderSectionNode) => BuilderSectionNode) => {
      updateActivePageSections((sections) =>
        sections.map((s) => (s.id === sectionId ? updater(s) : s))
      );
    },
    [updateActivePageSections]
  );

  const handleUpdateElement = useCallback(
    (
      sectionId: string,
      elementId: string,
      updater: (prev: BuilderElementNode) => BuilderElementNode
    ) => {
      updateActivePageSections((sections) =>
        sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                elements: s.elements.map((el) => (el.id === elementId ? updater(el) : el)),
              }
            : s
        )
      );
    },
    [updateActivePageSections]
  );

  const handleAddElementToSection = useCallback(
    (sectionId: string, type: BuilderElementType) => {
      const newEl = createElementNode(type);
      updateActivePageSections((sections) =>
        sections.map((s) =>
          s.id === sectionId ? { ...s, elements: [...s.elements, newEl] } : s
        )
      );
      triggerSectionReveal(sectionId);
      setSelection({
        kind: 'element',
        pageId: activePage.id,
        sectionId,
        elementId: newEl.id,
      });
    },
    [updateActivePageSections, activePage.id, triggerSectionReveal]
  );

  // Handlers de páginas
  const handleCreatePage = (title: string, slug: string) => {
    const existingSlugs = new Set(builderDoc.pages.map((p) => p.slug));
    let finalSlug = slug;
    let counter = 2;
    while (existingSlugs.has(finalSlug)) {
      finalSlug = `${slug}-${counter}`;
      counter += 1;
    }
    const newPage = createCustomBuilderPage(title, finalSlug);
    commitDocChange((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setSelection(null);
  };

  const handleDuplicatePage = (pageId: string) => {
    const source = builderDoc.pages.find((p) => p.id === pageId);
    if (!source) return;
    const copySlug = `${source.slug}-copia-${Date.now().toString(36).slice(-3)}`;
    const cloned = {
      ...JSON.parse(JSON.stringify(source)),
      id: generateBuilderId('page'),
      title: `${source.title} (cópia)`,
      slug: copySlug,
      isSystem: false,
      systemKey: undefined,
    };
    commitDocChange((prev) => ({
      ...prev,
      pages: [...prev.pages, cloned],
    }));
    setActivePageId(cloned.id);
  };

  const handleRenamePage = (pageId: string, newTitle: string) => {
    const cleaned = newTitle.trim();
    if (cleaned.length < 2) return;
    commitDocChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === pageId && !p.isSystem
          ? { ...p, title: cleaned, slug: normalizeSlug(cleaned) || p.slug }
          : p
      ),
    }));
  };

  const handleDeletePage = (pageId: string) => {
    const target = builderDoc.pages.find((p) => p.id === pageId);
    if (!target || target.isSystem) return;
    commitDocChange((prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => p.id !== pageId),
    }));
    if (activePageId === pageId) {
      setActivePageId(builderDoc.pages[0]?.id || 'page-home');
    }
  };

  // Handlers de Design Tokens globais
  const handleUpdateTokens = (updater: (prev: BuilderDesignTokens) => BuilderDesignTokens) => {
    commitDocChange((prev) => ({
      ...prev,
      tokens: updater(prev.tokens),
    }));
  };

  const handleResetTokensToTemplateDefault = () => {
    const tpl = getBuilderTemplateById(builderDoc.templateId) || getBuilderTemplateById('default-zapstore');
    if (!tpl) return;
    const fresh = tpl.createDocument({ storeName });
    commitDocChange((prev) => ({
      ...prev,
      tokens: fresh.tokens,
    }));
    showToast('success', 'Tokens globais restaurados para o padrão do template.');
  };

  // Drag-and-Drop handlers (@dnd-kit)
  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as
      | { kind: 'catalog'; elementType: BuilderElementType; label: string }
      | { kind: 'section'; sectionId: string }
      | undefined;

    if (data?.kind === 'catalog') {
      setActiveDragInfo({ kind: 'catalog', label: data.label });
    } else if (data?.kind === 'section') {
      const sec = activePage.sections.find((s) => s.id === data.sectionId);
      setActiveDragInfo({ kind: 'section', label: sec?.name || 'Seção' });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragInfo(null);
    if (!over) return;

    const activeData = active.data.current as
      | { kind: 'catalog'; elementType: BuilderElementType }
      | { kind: 'section'; sectionId: string }
      | undefined;

    // 1) Arrastando novo elemento da Biblioteca para uma linha de inserção ou seção
    if (activeData?.kind === 'catalog') {
      const overId = String(over.id);
      if (overId.startsWith('drop-index-')) {
        const idx = Number(overId.replace('drop-index-', ''));
        handleInsertElementAt(activeData.elementType, Number.isFinite(idx) ? idx : undefined);
      } else {
        const overSectionIdx = activePage.sections.findIndex((s) => s.id === overId);
        handleInsertElementAt(
          activeData.elementType,
          overSectionIdx >= 0 ? overSectionIdx : undefined
        );
      }
      return;
    }

    // 2) Reordenando seções existentes no canvas
    if (activeData?.kind === 'section' && active.id !== over.id) {
      updateActivePageSections((sections) => {
        const oldIndex = sections.findIndex((s) => s.id === active.id);
        const newIndex = sections.findIndex((s) => s.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return sections;
        return arrayMove(sections, oldIndex, newIndex);
      });
      triggerSectionReveal(String(active.id));
    }
  };

  const handleBackToAdmin = () => {
    if (hasUnsavedDraftChanges) {
      setConfirmExitOpen(true);
    } else {
      navigate('/admin');
    }
  };

  const handleDiscardToPublished = () => {
    if (!publishedDoc) return;
    setBuilderDoc(publishedDoc);
    setActivePageId(publishedDoc.pages[0]?.id || 'page-home');
    setSelection(null);
    setHasUnsavedDraftChanges(false);
    setHasUnpublishedChanges(false);
    setSaveState('published');
    setConfirmDiscardOpen(false);
    showToast('success', 'Rascunho restaurado para a última versão publicada.');
  };

  const canvasWidthStyle =
    device === 'mobile'
      ? { width: '390px', maxWidth: '100%' }
      : device === 'tablet'
        ? { width: '768px', maxWidth: '100%' }
        : { width: '100%', maxWidth: '1360px' };

  const effectiveStore: typeof settings = useMemo(
    () => ({
      ...settings,
      name: storeName,
      logoUrl: effectiveLogoUrl,
      primaryColor: builderDoc.tokens.colors.primary,
    }),
    [settings, storeName, effectiveLogoUrl, builderDoc.tokens.colors.primary]
  );

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center space-y-2.5">
          <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">
            Carregando Editor Visual da Loja...
          </p>
        </div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDragInfo(null)}
    >
      <div className="h-screen w-screen bg-slate-100 flex flex-col overflow-hidden select-none">
        {/* Barra Superior */}
        <BuilderTopBar
          storeName={storeName}
          logoUrl={effectiveLogoUrl}
          activePage={activePage}
          pages={builderDoc.pages}
          onSelectPage={(id) => {
            setActivePageId(id);
            setSelection(null);
          }}
          saveState={saveState}
          hasUnpublishedChanges={hasUnpublishedChanges}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          device={device}
          onDeviceChange={setDevice}
          onSaveDraft={() => void handleSaveDraft(false)}
          onPublish={() => void handlePublish()}
          onOpenPreview={() => setIsPreviewOpen(true)}
          onOpenTemplates={() => setIsTemplatesOpen(true)}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onDiscardToPublished={() => setConfirmDiscardOpen(true)}
          onBackToAdmin={handleBackToAdmin}
          publicStoreUrl="/"
          isBusy={isBusy}
          hasPublishedVersion={Boolean(publishedDoc)}
        />

        {/* Toast flutuante */}
        {toast && (
          <div
            className={`fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-[160] max-w-[calc(100vw-1.5rem)] px-4 py-2.5 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-red-600 text-white border-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-white shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
        )}

        {/* Backdrop para sheets/drawers em mobile e tablet (< lg) */}
        {(mobileLeftOpen || mobileRightOpen) && (
          <div
            aria-hidden="true"
            onClick={() => {
              setMobileLeftOpen(false);
              setMobileRightOpen(false);
            }}
            className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]"
          />
        )}

        {/* Workspace principal 3 colunas (Desktop fixo | Tablet drawer | Mobile bottom sheet) */}
        <div className="flex-1 flex min-h-0 relative overflow-hidden">
          {/* Painel Esquerdo */}
          <div
            className={`${
              mobileLeftOpen
                ? 'fixed inset-x-0 bottom-0 z-[55] h-[82dvh] md:inset-y-14 md:left-0 md:right-auto md:h-auto md:w-[360px] bg-white rounded-t-3xl md:rounded-none shadow-2xl border-t md:border-t-0 md:border-r border-slate-200 flex flex-col overflow-hidden'
                : 'hidden'
            } lg:static lg:block lg:h-full lg:w-auto lg:rounded-none lg:shadow-none lg:border-0`}
          >
            {/* Cabeçalho do bottom sheet / drawer (< lg) */}
            <div className="lg:hidden px-4 pt-2 pb-2.5 border-b border-slate-200 bg-white shrink-0">
              <div className="md:hidden w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Construir & Estilizar
                </span>
                <button
                  type="button"
                  onClick={() => setMobileLeftOpen(false)}
                  aria-label="Fechar painel"
                  className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden lg:h-full">
              <BuilderLeftPanel
                activeTab={leftTab}
                onTabChange={setLeftTab}
                document={builderDoc}
                activePage={activePage}
                selection={selection}
                onSelect={(t) => {
                  setSelection(t);
                  setMobileLeftOpen(false);
                }}
                onInsertElement={(type) => {
                  handleInsertElementAt(type);
                  setMobileLeftOpen(false);
                }}
                onMoveSection={handleMoveSection}
                onDuplicateSection={handleDuplicateSection}
                onToggleSectionHidden={handleToggleSectionHidden}
                onToggleSectionLocked={handleToggleSectionLocked}
                onDeleteSection={handleDeleteSection}
                onSelectPage={(id) => {
                  setActivePageId(id);
                  setSelection(null);
                  setMobileLeftOpen(false);
                }}
                onCreatePage={handleCreatePage}
                onDuplicatePage={handleDuplicatePage}
                onRenamePage={handleRenamePage}
                onDeletePage={handleDeletePage}
                onUpdateTokens={handleUpdateTokens}
                onResetTokensToTemplateDefault={handleResetTokensToTemplateDefault}
                onReplayEffects={handleReplayEffects}
                onOpenTemplatesStore={() => {
                  setMobileLeftOpen(false);
                  setIsTemplatesOpen(true);
                }}
              />
            </div>
          </div>

          {/* Canvas Visual Central */}
          <main className="flex-1 overflow-auto bg-[#E8ECF2] p-2 sm:p-4 lg:p-6 pb-[84px] lg:pb-6 flex justify-center items-start">
            <div
              style={canvasWidthStyle}
              className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-300/70 overflow-hidden transition-all duration-300 min-h-[640px] sm:min-h-[760px]"
            >
              {/* Barra de endereço discreta do frame */}
              <div className="h-8 bg-slate-50 border-b border-slate-200 px-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                </div>
                <span className="font-mono text-[10px] truncate max-w-[180px] sm:max-w-[260px]">
                  /{activeStore?.slug || 'sua-loja'}/{activePage.slug}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  {device}
                </span>
              </div>

              <BuilderRenderer
                document={builderDoc}
                storeOverride={effectiveStore}
                mode="editor"
                device={device}
                activePageId={activePage.id}
                onActivePageChange={(id) => {
                  setActivePageId(id);
                  setSelection(null);
                }}
                selection={selection}
                onSelect={(target) => {
                  setSelection(target);
                }}
                onMoveSection={handleMoveSection}
                onDuplicateSection={handleDuplicateSection}
                onToggleSectionHidden={handleToggleSectionHidden}
                onDeleteSection={handleDeleteSection}
                onDeleteElement={handleDeleteElement}
                onInlineUpdateElementProps={(sectionId, elementId, patch) =>
                  handleUpdateElement(sectionId, elementId, (prev) => ({
                    ...prev,
                    props: { ...prev.props, ...patch },
                  }))
                }
                onResizeSectionHeight={(sectionId, elementId, nextHeight) =>
                  handleUpdateElement(sectionId, elementId, (prev) => ({
                    ...prev,
                    style: { ...prev.style, height: nextHeight },
                  }))
                }
                isDraggingFromCatalog={activeDragInfo?.kind === 'catalog'}
                effectsReplayKey={effectsReplayKey}
                sectionDropNonces={sectionDropNonces}
              />
            </div>
          </main>

          {/* Painel Direito Contextual (Propriedades) */}
          <div
            className={`${
              mobileRightOpen
                ? 'fixed inset-x-0 bottom-0 z-[55] h-[82dvh] md:inset-y-14 md:right-0 md:left-auto md:h-auto md:w-[360px] bg-white rounded-t-3xl md:rounded-none shadow-2xl border-t md:border-t-0 md:border-l border-slate-200 flex flex-col overflow-hidden'
                : 'hidden'
            } lg:static lg:block lg:h-full lg:w-auto lg:rounded-none lg:shadow-none lg:border-0`}
          >
            {/* Cabeçalho do bottom sheet / drawer (< lg) */}
            <div className="lg:hidden px-4 pt-2 pb-2.5 border-b border-slate-200 bg-white shrink-0">
              <div className="md:hidden w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Propriedades
                </span>
                <button
                  type="button"
                  onClick={() => setMobileRightOpen(false)}
                  aria-label="Fechar propriedades"
                  className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden lg:h-full">
              <BuilderInspectorPanel
                activePage={activePage}
                selection={selection}
                store={effectiveStore}
                products={products}
                onUpdateSection={handleUpdateSection}
                onUpdateElement={handleUpdateElement}
                onAddElementToSection={handleAddElementToSection}
                onUploadImage={handleUploadImage}
              />
            </div>
          </div>
        </div>

        {/* Barra inferior fixa (Thumb-Zone) para Mobile & Tablet (< lg) */}
        <nav
          aria-label="Controles do editor visual"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-safe"
        >
          <div className="grid grid-cols-6 h-[60px] max-w-2xl mx-auto px-1">
            {(
              [
                { id: 'elements', label: 'Blocos', icon: Box },
                { id: 'sections', label: 'Seções', icon: Layers },
                { id: 'design', label: 'Design', icon: Palette },
                { id: 'effects', label: 'Efeitos', icon: Wand2 },
              ] as const
            ).map((btn) => {
              const isOpenHere = mobileLeftOpen && leftTab === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    if (isOpenHere) {
                      setMobileLeftOpen(false);
                    } else {
                      setLeftTab(btn.id);
                      setMobileLeftOpen(true);
                      setMobileRightOpen(false);
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                    isOpenHere ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
                  }`}
                >
                  <btn.icon className="w-5 h-5" />
                  <span className="text-[10px] leading-none">{btn.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setMobileRightOpen((o) => !o);
                setMobileLeftOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                mobileRightOpen ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
              }`}
            >
              <span className="relative">
                <Sliders className="w-5 h-5" />
                {selection && !mobileRightOpen && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </span>
              <span className="text-[10px] leading-none">Editar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileLeftOpen(false);
                setMobileRightOpen(false);
                setIsPreviewOpen(true);
              }}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl text-slate-600 font-medium hover:text-blue-700 transition-colors"
            >
              <Eye className="w-5 h-5" />
              <span className="text-[10px] leading-none">Prévia</span>
            </button>
          </div>
        </nav>
      </div>

      {/* DragOverlay visual suave durante o arraste */}
      <DragOverlay>
        {activeDragInfo && (
          <div className="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold shadow-2xl border border-blue-500 flex items-center gap-2 pointer-events-none">
            <span>{activeDragInfo.label}</span>
          </div>
        )}
      </DragOverlay>

      {/* Modal: LOJA DE TEMPLATES */}
      <TemplatesStoreModal
        open={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        activeTemplateId={builderDoc.templateId}
        store={effectiveStore}
        onApplyTemplate={handleApplyTemplate}
      />

      {/* Modal: HISTÓRICO DE VERSÕES */}
      <BuilderVersionHistoryModal
        open={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        versions={versions}
        onRestoreVersion={handleRestoreVersion}
      />

      {/* Modal: PRÉ-VISUALIZAÇÃO EM TEMPO REAL */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-[140] bg-slate-950/90 flex flex-col">
          <header className="min-h-14 py-2 bg-slate-900 border-b border-slate-800 px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs sm:text-sm font-bold truncate">Prévia — {storeName}</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
              {(
                [
                  { id: 'desktop', icon: Monitor },
                  { id: 'tablet', icon: Tablet },
                  { id: 'mobile', icon: Smartphone },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDevice(d.id)}
                  className={`p-2 sm:p-1.5 rounded-md ${
                    device === d.id ? 'bg-white text-slate-900' : 'text-slate-300'
                  }`}
                >
                  <d.icon className="w-4 h-4" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsPreviewOpen(false)}
              className="h-9 sm:h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>Fechar</span>
            </button>
          </header>

          <div className="flex-1 overflow-auto p-2 sm:p-6 flex justify-center">
            <div
              style={canvasWidthStyle}
              className="bg-white rounded-xl sm:rounded-2xl shadow-2xl overflow-y-auto overflow-x-hidden"
            >
              <BuilderRenderer
                document={builderDoc}
                storeOverride={effectiveStore}
                mode="preview"
                device={device}
                activePageId={activePage.id}
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirmação ao sair com alterações não salvas */}
      {confirmExitOpen && (
        <div className="fixed inset-0 z-[155] bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 sm:p-6 pb-safe space-y-4">
            <h3 className="text-base font-bold text-slate-900">Alterações não salvas</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Você possui alterações pendentes no rascunho. Deseja salvar antes de voltar ao painel?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={async () => {
                  await handleSaveDraft(true);
                  setConfirmExitOpen(false);
                  navigate('/admin');
                }}
                className="w-full min-h-[44px] sm:h-9 rounded-xl bg-blue-700 text-white text-xs font-bold"
              >
                Salvar rascunho e sair
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmExitOpen(false);
                  navigate('/admin');
                }}
                className="w-full min-h-[44px] sm:h-9 rounded-xl border border-red-200 text-red-600 text-xs font-semibold"
              >
                Sair sem salvar
              </button>
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="w-full min-h-[40px] sm:h-8 text-slate-500 text-xs font-semibold"
              >
                Continuar editando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação ao descartar rascunho */}
      {confirmDiscardOpen && (
        <div className="fixed inset-0 z-[155] bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 sm:p-6 pb-safe space-y-4">
            <h3 className="text-base font-bold text-slate-900">Descartar rascunho atual?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Todas as edições não publicadas serão substituídas pela última versão publicada da sua
              loja.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="flex-1 min-h-[44px] sm:h-9 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDiscardToPublished}
                className="flex-1 min-h-[44px] sm:h-9 rounded-xl bg-amber-600 text-white text-xs font-bold"
              >
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}
    </DndContext>
  );
};
