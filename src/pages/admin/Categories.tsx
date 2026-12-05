import React, { useState } from 'react';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';
import { useAppContext } from '@/store';
import { Category } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';

const Categories: React.FC = () => {
  const { categories, products, settings, addCategory, updateCategory, deleteCategory } = useAppContext();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', icon: '' });

  const openDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setForm({ name: category.name, icon: category.icon });
    } else {
      setEditingCategory(null);
      setForm({ name: '', icon: '' });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingCategory) {
      updateCategory(editingCategory.id, form);
    } else {
      addCategory({ ...form, order: categories.length });
    }
    setIsDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    const hasProducts = products.some(p => p.categoryId === id);
    if (hasProducts) {
      alert('Não é possível excluir uma categoria que possui produtos!');
      return;
    }
    if (confirm('Tem certeza que deseja excluir esta categoria?')) {
      deleteCategory(id);
    }
  };

  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Categorias</h1>
          <p className="text-gray-500">Organize seus produtos em categorias</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={() => openDialog()}
              className="gap-2"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="w-4 h-4" />
              Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Nome *</label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Nome da categoria"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Ícone (emoji) *</label>
                <Input
                  value={form.icon}
                  onChange={e => setForm({ ...form, icon: e.target.value })}
                  placeholder="🍔"
                />
              </div>
              <Button 
                onClick={handleSubmit} 
                className="w-full"
                style={{ backgroundColor: settings.primaryColor }}
                disabled={!form.name || !form.icon}
              >
                {editingCategory ? 'Salvar Alterações' : 'Criar Categoria'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {sortedCategories.map(category => {
          const productCount = products.filter(p => p.categoryId === category.id).length;
          return (
            <Card key={category.id} className="border-none shadow-lg">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="text-gray-300 cursor-grab">
                  <GripVertical className="w-5 h-5" />
                </div>
                <div 
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                  style={{ backgroundColor: `${settings.primaryColor}20` }}
                >
                  {category.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">{category.name}</h3>
                  <p className="text-sm text-gray-500">{productCount} produto(s)</p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => openDialog(category)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(category.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {categories.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">Nenhuma categoria ainda</p>
          <p className="text-sm">Crie sua primeira categoria para organizar os produtos</p>
        </div>
      )}
    </div>
  );
};

export default Categories;
