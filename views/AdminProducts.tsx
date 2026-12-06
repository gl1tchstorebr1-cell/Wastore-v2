import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ImagePlus,
  ChevronLeft,
  Tag,
  Package,
  AlertCircle,
  CheckCircle2,
  Palette,
} from 'lucide-react';
import { useAppContext } from '../store';
import { Product } from '../types';
import {
  Card,
  PageHeader,
  Button,
  Badge,
  IconButton,
  Input,
  Textarea,
  Select,
  Field,
} from '../components/admin/AdminUI';
import { ProductVariationsEditor } from '../components/admin/ProductVariationsEditor';

const EMPTY_PRODUCT: Partial<Product> = {
  name: '',
  description: '',
  price: 0,
  promotionPrice: 0,
  active: true,
  inStock: true,
  onOffer: false,
  isIntegrated: false,
  category: '',
  brand: '',
  manufacturer: '',
  badgeText: '',
  modifiers: [],
  galleryUrls: [],
  ref: '',
};

export const AdminProducts: React.FC = () => {
  const { products, categories, saveProduct, deleteProduct: apiDeleteProduct } = useAppContext();
  const [view, setView] = useState<'list' | 'form'>('list');
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [editingProduct, setEditingProduct] = useState<Partial<Product>>(EMPTY_PRODUCT);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'new') {
      setEditingProduct({
        ...EMPTY_PRODUCT,
        category: categories[0]?.name || '',
      });
      setFormError(null);
      setView('form');
    } else if (view !== 'form' || !editingProduct.id) {
      setView('list');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const showSuccess = (msg: string) => {
    setFeedbackToast(msg);
    window.setTimeout(() => {
      setFeedbackToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = (editingProduct.name || '').trim();
    const numericPrice = Number(editingProduct.price || 0);

    if (!trimmedName || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Informe um nome válido e um preço maior que R$ 0,00.');
      return;
    }

    if (
      editingProduct.onOffer &&
      (!editingProduct.promotionPrice || editingProduct.promotionPrice >= numericPrice)
    ) {
      setFormError('O preço promocional deve ser maior que zero e menor que o preço original.');
      return;
    }

    // Limpa variações/opções sem nome antes de salvar
    const cleanedModifiers = (editingProduct.modifiers || [])
      .map((g) => ({
        ...g,
        name: g.name.trim() || 'Variação',
        options: g.options.filter((o) => o.name.trim().length > 0).map((o) => ({
          ...o,
          name: o.name.trim(),
          price: Number.isFinite(o.price) && o.price >= 0 ? o.price : 0,
        })),
      }))
      .filter((g) => g.options.length > 0);

    setIsSaving(true);
    try {
      const payload: Partial<Product> = {
        ...editingProduct,
        name: trimmedName,
        price: numericPrice,
        promotionPrice: editingProduct.onOffer ? editingProduct.promotionPrice : undefined,
        category: editingProduct.category || categories[0]?.name || 'Geral',
        brand: (editingProduct.brand || '').trim() || undefined,
        manufacturer: (editingProduct.manufacturer || '').trim() || undefined,
        badgeText: (editingProduct.badgeText || '').trim() || undefined,
        inStock: editingProduct.inStock !== false,
        modifiers: cleanedModifiers,
      };

      await saveProduct(payload);
      showSuccess(editingProduct.id ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.');
      setView('list');
      navigate('/admin/products');
    } catch {
      setFormError('Não foi possível salvar o produto. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () =>
        setEditingProduct((prev) => ({ ...prev, imageUrl: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          setEditingProduct((prev) => ({
            ...prev,
            galleryUrls: [...(prev.galleryUrls || []), reader.result as string],
          }));
        reader.readAsDataURL(file);
      });
    }
  };

  const removeGalleryImage = (index: number) => {
    setEditingProduct((prev) => ({
      ...prev,
      galleryUrls: prev.galleryUrls?.filter((_, i) => i !== index),
    }));
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.ref || '').toLowerCase().includes(q);
      const matchCat = filterCat === 'all' || p.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, search, filterCat]);

  if (view === 'form') {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto animate-in fade-in duration-300">
        {isSaving && (
          <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center">
            <div className="bg-white rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-3">
              <svg className="animate-spin h-10 w-10 text-blue-700" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-sm font-semibold text-gray-700">Salvando produto…</p>
            </div>
          </div>
        )}

        <div className="mb-6">
          <button
            type="button"
            onClick={() => {
              setView('list');
              navigate('/admin/products');
            }}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3"
          >
            <ChevronLeft className="w-4 h-4" /> Voltar para produtos
          </button>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {editingProduct.id ? 'Editar produto' : 'Novo produto'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Cadastre imagens, preço, marca, variações e cores disponíveis para sua loja.
          </p>
        </div>

        {formError && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Coluna lateral: Imagens e Status */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Capa do produto</h3>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={coverInputRef}
                onChange={handleCoverUpload}
              />
              <div
                onClick={() => coverInputRef.current?.click()}
                className="aspect-square bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer overflow-hidden group hover:border-blue-300 transition-colors"
              >
                {editingProduct.imageUrl ? (
                  <img
                    src={editingProduct.imageUrl}
                    alt={editingProduct.name || 'Capa'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <ImagePlus className="w-8 h-8" />
                    <span className="text-xs font-medium">Clique para enviar</span>
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs text-gray-400">Recomendado: 800×800px (fundo limpo)</p>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Galeria de fotos</h3>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                ref={galleryInputRef}
                onChange={handleGalleryUpload}
              />
              <div className="grid grid-cols-3 gap-2">
                {editingProduct.galleryUrls?.map((url, i) => (
                  <div
                    key={i}
                    className="relative aspect-square rounded-lg overflow-hidden border border-gray-100 group"
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(i)}
                      className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="aspect-square bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-300 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900">Disponibilidade & Destaque</h3>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-800">Em estoque</p>
                  <p className="text-[11px] text-gray-400">Aparece no filtro “Em estoque”</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProduct({
                      ...editingProduct,
                      inStock: editingProduct.inStock === false ? true : false,
                    })
                  }
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    editingProduct.inStock !== false ? 'bg-emerald-600' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${
                      editingProduct.inStock !== false ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              <Field label="Selo opcional no card">
                <Input
                  type="text"
                  placeholder="Ex: Últimas unidades, Novo"
                  value={editingProduct.badgeText || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, badgeText: e.target.value })
                  }
                />
              </Field>
            </Card>
          </div>

          {/* Coluna principal: Dados, Oferta e Variações/Cores */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Nome do produto *">
                  <Input
                    required
                    type="text"
                    placeholder="Ex: Camiseta Oversized Heavy, Whey Isolado 900g"
                    value={editingProduct.name || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                  />
                </Field>
                <Field label="Categoria">
                  <Select
                    value={editingProduct.category || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Preço (R$) *">
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0,00"
                    value={editingProduct.price || ''}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setEditingProduct({
                        ...editingProduct,
                        price: Number.isFinite(val) ? val : 0,
                      });
                    }}
                  />
                </Field>
                <Field label="Marca (opcional)">
                  <Input
                    type="text"
                    placeholder="Ex: Studio Pro, Nike, Pure Line"
                    value={editingProduct.brand || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                  />
                </Field>
                <Field label="Referência / SKU">
                  <Input
                    type="text"
                    placeholder="Ex: PRD-001"
                    value={editingProduct.ref || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, ref: e.target.value })
                    }
                  />
                </Field>
              </div>

              <Field label="Fabricante / Linha (opcional — usado nos filtros da loja)">
                <Input
                  type="text"
                  placeholder="Ex: Coleção Essentials, Indústria Nacional"
                  value={editingProduct.manufacturer || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, manufacturer: e.target.value })
                  }
                />
              </Field>

              <Field label="Descrição">
                <Textarea
                  rows={4}
                  placeholder="Descreva materiais, medidas, benefícios ou composição do produto…"
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                />
              </Field>
            </Card>

            {/* Oferta especial */}
            <Card className="p-5">
              <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      editingProduct.onOffer
                        ? 'bg-red-50 text-red-600'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Oferta especial</p>
                    <p className="text-xs text-gray-500">
                      Exibe o preço anterior riscado e calcula o selo de % OFF automaticamente
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto">
                  {editingProduct.onOffer && (
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="R$ 0,00"
                      value={editingProduct.promotionPrice || ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setEditingProduct({
                          ...editingProduct,
                          promotionPrice: Number.isFinite(val) ? val : 0,
                        });
                      }}
                      className="w-32"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({ ...editingProduct, onOffer: !editingProduct.onOffer })
                    }
                    className={`w-12 h-7 rounded-full transition-colors relative ${
                      editingProduct.onOffer ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${
                        editingProduct.onOffer ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </Card>

            {/* Editor Visual de Variações & Cores */}
            <ProductVariationsEditor
              groups={editingProduct.modifiers || []}
              onChange={(nextGroups) =>
                setEditingProduct((prev) => ({ ...prev, modifiers: nextGroups }))
              }
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setView('list');
                  navigate('/admin/products');
                }}
              >
                Cancelar
              </Button>
              <Button type="submit">Salvar produto</Button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      {feedbackToast && (
        <div className="fixed bottom-5 right-5 z-[140] px-4 py-3 rounded-xl bg-emerald-700 text-white shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[150] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-gray-900">Excluir produto?</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              O produto <span className="font-semibold text-gray-900">“{deleteTarget.name}”</span>{' '}
              será removido do catálogo da loja.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  await apiDeleteProduct(deleteTarget.id);
                  setDeleteTarget(null);
                  showSuccess('Produto excluído.');
                }}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Excluir
              </Button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="Produtos"
        description={`${products.length} item(s) no catálogo`}
        icon={<Package className="w-5 h-5" />}
        actions={
          <Button onClick={() => navigate('/admin/products?action=new')}>
            <Plus className="w-4 h-4" /> Novo produto
          </Button>
        }
      />

      <Card className="p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Buscar por nome, marca ou SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="sm:w-56">
          <option value="all">Todas categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </Select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3 hidden md:table-cell">Categoria</th>
                <th className="px-4 py-3 hidden lg:table-cell">Variações / Cores</th>
                <th className="px-4 py-3 text-right">Preço</th>
                <th className="px-4 py-3 hidden sm:table-cell text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredProducts.map((p) => {
                const swatches = (p.modifiers || [])
                  .flatMap((g) => g.options)
                  .filter((o) => Boolean(o.colorHex));
                const totalOptions = (p.modifiers || []).reduce(
                  (acc, g) => acc + g.options.length,
                  0
                );

                return (
                  <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                          {p.imageUrl && (
                            <img src={p.imageUrl} className="w-full h-full object-cover" alt="" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{p.name}</p>
                          <p className="text-xs text-gray-400 truncate">
                            {[p.brand, p.ref ? `SKU: ${p.ref}` : ''].filter(Boolean).join(' · ') ||
                              'Sem marca'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-600">
                      {p.category || '—'}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {totalOptions > 0 ? (
                        <div className="flex items-center gap-2">
                          {swatches.length > 0 && (
                            <div className="flex items-center -space-x-1">
                              {swatches.slice(0, 5).map((sw) => (
                                <span
                                  key={sw.id}
                                  title={sw.name}
                                  style={{ backgroundColor: sw.colorHex }}
                                  className="w-4 h-4 rounded-full border border-white ring-1 ring-black/15"
                                />
                              ))}
                            </div>
                          )}
                          <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                            <Palette className="w-3 h-3 text-gray-400" />
                            {p.modifiers.length} grupo(s) · {totalOptions} opç.
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">Simples</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {p.onOffer && p.promotionPrice ? (
                        <div>
                          <span className="text-xs text-gray-400 line-through mr-1">
                            R$ {p.price.toFixed(2).replace('.', ',')}
                          </span>
                          <span className="font-bold text-emerald-700">
                            R$ {p.promotionPrice.toFixed(2).replace('.', ',')}
                          </span>
                        </div>
                      ) : (
                        <span className="font-semibold text-gray-900">
                          R$ {p.price.toFixed(2).replace('.', ',')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-center">
                      {p.inStock === false ? (
                        <Badge tone="neutral">Esgotado</Badge>
                      ) : p.onOffer ? (
                        <Badge tone="danger">Oferta</Badge>
                      ) : (
                        <Badge tone="success">Ativo</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <IconButton
                          tone="primary"
                          onClick={() => {
                            setEditingProduct({
                              ...EMPTY_PRODUCT,
                              ...p,
                              modifiers: p.modifiers || [],
                              galleryUrls: p.galleryUrls || [],
                            });
                            setFormError(null);
                            setView('form');
                          }}
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </IconButton>
                        <IconButton
                          tone="danger"
                          onClick={() => setDeleteTarget(p)}
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Package className="w-8 h-8 opacity-40" />
                      <p className="text-sm">Nenhum produto encontrado</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
