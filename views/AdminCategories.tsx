import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Pencil, Trash2, ChevronLeft, AlertCircle } from 'lucide-react';
import { useAppContext } from '../store';
import { Category } from '../types';
import { Card, PageHeader, Button, Badge, IconButton, Input, Field } from '../components/admin/AdminUI';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

export const AdminCategories: React.FC = () => {
  const { categories, saveCategory, deleteCategory } = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();

  const [view, setView] = useState<'list' | 'form'>('list');
  const [editingCategory, setEditingCategory] = useState<Partial<Category>>({ name: '', order_index: 0, active: true });
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'new') {
      setEditingCategory({ name: '', order_index: categories.length + 1, active: true });
      setFormError(null);
      setView('form');
    } else {
      setView('list');
    }
  }, [location, categories.length]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!(editingCategory?.name || '').trim()) {
      setFormError('O nome da categoria é obrigatório.');
      return;
    }
    await saveCategory({ ...editingCategory, name: editingCategory.name!.trim() });
    navigate('/admin/categories');
    setView('list');
  };

  if (view === 'form') {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto animate-in fade-in duration-300">
        <button
          type="button"
          onClick={() => {
            setView('list');
            navigate('/admin/categories');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 min-h-[40px] mb-1"
        >
          <ChevronLeft className="w-4 h-4" /> Voltar
        </button>
        <h1 className="zs-title-page text-gray-900 mb-1">
          {editingCategory.id ? 'Editar categoria' : 'Nova categoria'}
        </h1>
        <p className="text-sm text-gray-500 mb-5">Organize seus produtos em categorias na vitrine.</p>

        {formError && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <Card className="p-4 sm:p-6">
          <form onSubmit={handleSave} className="space-y-5">
            <Field label="Nome *">
              <Input
                required
                type="text"
                placeholder="Ex: Camisetas, Tênis, Suplementos"
                value={editingCategory.name}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
              />
            </Field>
            <Field label="Posição na loja" hint="Ordem de exibição na vitrine.">
              <Input
                type="number"
                value={editingCategory.order_index ?? 0}
                onChange={(e) =>
                  setEditingCategory({
                    ...editingCategory,
                    order_index: Number.isNaN(parseInt(e.target.value, 10)) ? 0 : parseInt(e.target.value, 10),
                  })
                }
              />
            </Field>
            <Field label="Visível na loja?">
              <div className="grid grid-cols-2 gap-2">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => setEditingCategory({ ...editingCategory, active: v })}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border transition-all ${
                      editingCategory.active === v
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {v ? 'Sim, pública' : 'Não, oculta'}
                  </button>
                ))}
              </div>
            </Field>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-gray-100">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setView('list');
                  navigate('/admin/categories');
                }}
              >
                Cancelar
              </Button>
              <Button type="submit">{editingCategory.id ? 'Atualizar' : 'Cadastrar'}</Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <ResponsiveModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Excluir categoria?"
        size="sm"
        footer={
          deleteTarget && (
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteCategory(deleteTarget.id);
                  setDeleteTarget(null);
                }}
              >
                Excluir
              </Button>
            </div>
          )
        }
      >
        {deleteTarget && (
          <p className="text-sm text-gray-600">
            Deseja excluir a categoria <span className="font-semibold text-gray-900">“{deleteTarget.name}”</span>?
          </p>
        )}
      </ResponsiveModal>

      <PageHeader
        title="Categorias"
        description={`${categories.length} categoria(s) cadastrada(s)`}
        icon={<FolderOpen className="w-5 h-5" />}
        actions={
          <Button onClick={() => navigate('/admin/categories?action=new')} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" /> Nova categoria
          </Button>
        }
      />

      {/* MOBILE (< md): Cards */}
      <div className="md:hidden space-y-2.5">
        {categories.map((c) => (
          <Card key={c.id} className="p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-gray-100 text-gray-600 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                #{c.order_index}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-gray-900 truncate">{c.name}</p>
                <div className="mt-1">
                  {c.active ? <Badge tone="success">Público</Badge> : <Badge tone="neutral">Privado</Badge>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <IconButton
                tone="primary"
                onClick={() => {
                  setEditingCategory(c);
                  setFormError(null);
                  setView('form');
                }}
                title="Editar"
              >
                <Pencil className="w-4 h-4" />
              </IconButton>
              <IconButton tone="danger" onClick={() => setDeleteTarget(c)} title="Excluir">
                <Trash2 className="w-4 h-4" />
              </IconButton>
            </div>
          </Card>
        ))}
        {categories.length === 0 && (
          <Card className="py-12 px-4 text-center text-sm text-gray-400">Nenhuma categoria cadastrada.</Card>
        )}
      </div>

      {/* TABLET & DESKTOP (md+): Tabela */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th className="px-4 py-3 w-20 text-center">#</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3 text-center text-gray-400 font-semibold tabular-nums">{c.order_index}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{c.name}</td>
                  <td className="px-4 py-3 text-center">
                    {c.active ? <Badge tone="success">Público</Badge> : <Badge tone="neutral">Privado</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <IconButton
                        tone="primary"
                        onClick={() => {
                          setEditingCategory(c);
                          setFormError(null);
                          setView('form');
                        }}
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </IconButton>
                      <IconButton tone="danger" onClick={() => setDeleteTarget(c)} title="Excluir">
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-16 text-center text-sm text-gray-400">
                    Nenhuma categoria.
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
