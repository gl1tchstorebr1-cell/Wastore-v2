
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Plus, Pencil, Trash2, ImagePlus, ChevronLeft, Tag, Package } from 'lucide-react';
import { useAppContext } from '../store';
import { Product } from '../types';
import { Card, PageHeader, Button, Badge, IconButton, Input, Textarea, Select, Field } from '../components/admin/AdminUI';

export const AdminProducts: React.FC = () => {
  const { products, categories, saveProduct, deleteProduct: apiDeleteProduct } = useAppContext();
  const [view, setView] = useState<'list' | 'form'>('list');
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [editingProduct, setEditingProduct] = useState<Partial<Product>>({
    name: '', description: '', price: 0, promotionPrice: 0,
    active: true, onOffer: false, isIntegrated: false,
    category: '', modifiers: [], galleryUrls: [], ref: ''
  });

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'new') {
      setEditingProduct({
        category: categories[0]?.name || '', active: true, modifiers: [], galleryUrls: [],
        onOffer: false, isIntegrated: false, name: '', description: '', price: 0, promotionPrice: 0, ref: ''
      });
      setView('form');
    } else {
      setView('list');
    }
  }, [location, categories]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name || !editingProduct?.price) return alert('Preencha os campos obrigatórios.');
    setIsSaving(true);
    try {
      if (!editingProduct.category && categories.length > 0) editingProduct.category = categories[0].name;
      await saveProduct(editingProduct);
      setView('list');
      navigate('/admin/products');
    } catch {
      alert('Erro ao salvar produto.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setEditingProduct(prev => ({ ...prev!, imageUrl: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => setEditingProduct(prev => ({
          ...prev, galleryUrls: [...(prev.galleryUrls || []), reader.result as string]
        }));
        reader.readAsDataURL(file);
      });
    }
  };

  const removeGalleryImage = (index: number) => {
    setEditingProduct(prev => ({ ...prev, galleryUrls: prev.galleryUrls?.filter((_, i) => i !== index) }));
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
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
            onClick={() => { setView('list'); navigate('/admin/products'); }}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3"
          >
            <ChevronLeft className="w-4 h-4" /> Voltar
          </button>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {editingProduct.id ? 'Editar produto' : 'Novo produto'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Preencha os detalhes do item do cardápio.</p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Imagens */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Capa do produto</h3>
              <input type="file" accept="image/*" className="hidden" ref={coverInputRef} onChange={handleCoverUpload} />
              <div
                onClick={() => coverInputRef.current?.click()}
                className="aspect-square bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer overflow-hidden group hover:border-blue-300 transition-colors"
              >
                {editingProduct.imageUrl ? (
                  <img src={editingProduct.imageUrl} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <ImagePlus className="w-8 h-8" />
                    <span className="text-xs font-medium">Clique para enviar</span>
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs text-gray-400">Recomendado: 800×800px</p>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Galeria</h3>
              <input type="file" multiple accept="image/*" className="hidden" ref={galleryInputRef} onChange={handleGalleryUpload} />
              <div className="grid grid-cols-3 gap-2">
                {editingProduct.galleryUrls?.map((url, i) => (
                  <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-gray-100 group">
                    <img src={url} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(i)}
                      className="absolute top-1 right-1 bg-red-600 text-white w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >×</button>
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
          </div>

          {/* Form */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Nome *">
                  <Input required type="text" placeholder="Ex: Classic Burger"
                    value={editingProduct.name}
                    onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })} />
                </Field>
                <Field label="Categoria">
                  <Select value={editingProduct.category}
                    onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}>
                    {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </Select>
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Preço (R$) *">
                  <Input required type="number" step="0.01" placeholder="0,00"
                    value={editingProduct.price || ''}
                    onChange={e => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) })} />
                </Field>
                <Field label="Referência / SKU">
                  <Input type="text" placeholder="Ex: BUR-001"
                    value={editingProduct.ref}
                    onChange={e => setEditingProduct({ ...editingProduct, ref: e.target.value })} />
                </Field>
              </div>
              <Field label="Descrição">
                <Textarea rows={5} placeholder="Descreva o produto…"
                  value={editingProduct.description}
                  onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })} />
              </Field>
            </Card>

            <Card className="p-5">
              <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${editingProduct.onOffer ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Oferta especial</p>
                    <p className="text-xs text-gray-500">Destaque com valor promocional</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto">
                  {editingProduct.onOffer && (
                    <Input type="number" step="0.01" placeholder="R$ 0,00"
                      value={editingProduct.promotionPrice || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, promotionPrice: parseFloat(e.target.value) })}
                      className="w-32" />
                  )}
                  <button type="button"
                    onClick={() => setEditingProduct({ ...editingProduct, onOffer: !editingProduct.onOffer })}
                    className={`w-12 h-7 rounded-full transition-colors relative ${editingProduct.onOffer ? 'bg-blue-600' : 'bg-gray-300'}`}
                  >
                    <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${editingProduct.onOffer ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              </div>
            </Card>

            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => { setView('list'); navigate('/admin/products'); }}>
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
      <PageHeader
        title="Produtos"
        description={`${products.length} item(s) no cardápio`}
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
            placeholder="Buscar produto…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="sm:w-56">
          <option value="all">Todas categorias</option>
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </Select>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3 hidden md:table-cell">Categoria</th>
                <th className="px-4 py-3 text-right">Preço</th>
                <th className="px-4 py-3 hidden sm:table-cell text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredProducts.map(p => (
                <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                        {p.imageUrl && <img src={p.imageUrl} className="w-full h-full object-cover" alt="" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">{p.name}</p>
                        {p.ref && <p className="text-xs text-gray-400">SKU: {p.ref}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-gray-600">{p.category || '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {p.onOffer && p.promotionPrice ? (
                      <div>
                        <span className="text-xs text-gray-400 line-through mr-1">R$ {p.price.toFixed(2)}</span>
                        <span className="font-bold text-red-600">R$ {p.promotionPrice.toFixed(2)}</span>
                      </div>
                    ) : (
                      <span className="font-semibold text-gray-900">R$ {p.price.toFixed(2)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-center">
                    {p.onOffer ? <Badge tone="danger">Oferta</Badge> : <Badge tone="success">Ativo</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <IconButton tone="primary" onClick={() => { setEditingProduct(p); setView('form'); }} title="Editar">
                        <Pencil className="w-4 h-4" />
                      </IconButton>
                      <IconButton tone="danger" onClick={() => { if (confirm(`Excluir "${p.name}"?`)) apiDeleteProduct(p.id); }} title="Excluir">
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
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
