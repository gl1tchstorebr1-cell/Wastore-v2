
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Pencil, Trash2, ChevronLeft } from 'lucide-react';
import { useAppContext } from '../store';
import { Category } from '../types';
import { Card, PageHeader, Button, Badge, IconButton, Input, Field } from '../components/admin/AdminUI';

export const AdminCategories: React.FC = () => {
  const { categories, saveCategory, deleteCategory } = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();

  const [view, setView] = useState<'list' | 'form'>('list');
  const [editingCategory, setEditingCategory] = useState<Partial<Category>>({ name: '', order_index: 0, active: true });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'new') {
      setEditingCategory({ name: '', order_index: categories.length + 1, active: true });
      setView('form');
    } else {
      setView('list');
    }
  }, [location, categories.length]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory?.name) return alert('O nome é obrigatório.');
    await saveCategory(editingCategory);
    navigate('/admin/categories');
    setView('list');
  };

  if (view === 'form') {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto animate-in fade-in duration-300">
        <button
          onClick={() => { setView('list'); navigate('/admin/categories'); }}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3"
        >
          <ChevronLeft className="w-4 h-4" /> Voltar
        </button>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">{editingCategory.id ? 'Editar categoria' : 'Nova categoria'}</h1>
        <p className="text-sm text-gray-500 mb-6">Organize seus produtos em categorias.</p>

        <Card className="p-5 sm:p-6">
          <form onSubmit={handleSave} className="space-y-5">
            <Field label="Nome *">
              <Input required type="text" placeholder="Ex: Lanches"
                value={editingCategory.name}
                onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })} />
            </Field>
            <Field label="Posição na loja" hint="Ordem de exibição na vitrine.">
              <Input type="number"
                value={editingCategory.order_index}
                onChange={e => setEditingCategory({ ...editingCategory, order_index: parseInt(e.target.value) })} />
            </Field>
            <Field label="Visível na loja?">
              <div className="flex gap-2">
                {[true, false].map(v => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => setEditingCategory({ ...editingCategory, active: v })}
                    className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-all ${
                      editingCategory.active === v
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {v ? 'Sim' : 'Não'}
                  </button>
                ))}
              </div>
            </Field>
            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
              <Button type="button" variant="secondary" onClick={() => { setView('list'); navigate('/admin/categories'); }}>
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
      <PageHeader
        title="Categorias"
        description={`${categories.length} categoria(s) cadastrada(s)`}
        icon={<FolderOpen className="w-5 h-5" />}
        actions={
          <Button onClick={() => navigate('/admin/categories?action=new')}>
            <Plus className="w-4 h-4" /> Nova categoria
          </Button>
        }
      />

      <Card className="overflow-hidden">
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
              {categories.map(c => (
                <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3 text-center text-gray-400 font-semibold">{c.order_index}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{c.name}</td>
                  <td className="px-4 py-3 text-center">
                    {c.active ? <Badge tone="success">Público</Badge> : <Badge tone="neutral">Privado</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <IconButton tone="primary" onClick={() => { setEditingCategory(c); setView('form'); }}>
                        <Pencil className="w-4 h-4" />
                      </IconButton>
                      <IconButton tone="danger" onClick={() => { if (confirm(`Excluir "${c.name}"?`)) deleteCategory(c.id); }}>
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-16 text-center text-sm text-gray-400">Nenhuma categoria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
