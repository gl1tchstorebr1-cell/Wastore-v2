import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Star, Package } from 'lucide-react';
import { useAppContext } from '@/store';
import { Product, VariationGroup } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { VariationsEditor } from '@/components/admin/VariationsEditor';

const Products: React.FC = () => {
  const { products, categories, settings, addProduct, updateProduct, deleteProduct } = useAppContext();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    image: '',
    categoryId: '',
    isAvailable: true,
    isFeatured: false,
    variations: [] as VariationGroup[],
  });

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const openDialog = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setForm({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        originalPrice: product.originalPrice?.toString() || '',
        image: product.image,
        categoryId: product.categoryId,
        isAvailable: product.isAvailable,
        isFeatured: product.isFeatured,
        variations: product.variations || [],
      });
    } else {
      setEditingProduct(null);
      setForm({
        name: '',
        description: '',
        price: '',
        originalPrice: '',
        image: '',
        categoryId: categories[0]?.id || '',
        isAvailable: true,
        isFeatured: false,
        variations: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const productData = {
      name: form.name,
      description: form.description,
      price: parseFloat(form.price),
      originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : undefined,
      image: form.image,
      categoryId: form.categoryId,
      isAvailable: form.isAvailable,
      isFeatured: form.isFeatured,
      variations: form.variations.length > 0 ? form.variations : undefined,
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, productData);
    } else {
      addProduct(productData);
    }
    setIsDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      deleteProduct(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Produtos</h1>
          <p className="text-gray-500">Gerencie os produtos da sua loja</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={() => openDialog()}
              className="gap-2"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="w-4 h-4" />
              Novo Produto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingProduct ? 'Editar Produto' : 'Novo Produto'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Nome *</label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Nome do produto"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Descrição</label>
                <Textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição do produto"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Preço *</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Preço Original</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.originalPrice}
                    onChange={e => setForm({ ...form, originalPrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">URL da Imagem *</label>
                <Input
                  value={form.image}
                  onChange={e => setForm({ ...form, image: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Categoria *</label>
                <Select 
                  value={form.categoryId} 
                  onValueChange={value => setForm({ ...form, categoryId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Disponível</label>
                <Switch 
                  checked={form.isAvailable}
                  onCheckedChange={checked => setForm({ ...form, isAvailable: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Destaque</label>
                <Switch 
                  checked={form.isFeatured}
                  onCheckedChange={checked => setForm({ ...form, isFeatured: checked })}
                />
              </div>
              <div className="pt-2 border-t">
                <VariationsEditor
                  value={form.variations}
                  onChange={variations => setForm({ ...form, variations })}
                />
              </div>
              <Button 
                onClick={handleSubmit} 
                className="w-full"
                style={{ backgroundColor: settings.primaryColor }}
                disabled={!form.name || !form.price || !form.image || !form.categoryId}
              >
                {editingProduct ? 'Salvar Alterações' : 'Criar Produto'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar produtos..."
          className="pl-10"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map(product => {
          const category = categories.find(c => c.id === product.categoryId);
          return (
            <Card key={product.id} className="overflow-hidden border-none shadow-lg">
              <div className="relative aspect-video">
                <img 
                  src={product.image} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                {product.isFeatured && (
                  <span 
                    className="absolute top-2 left-2 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    <Star className="w-3 h-3" /> Destaque
                  </span>
                )}
                <span className={`absolute top-2 right-2 text-xs px-2 py-1 rounded-full ${
                  product.isAvailable ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'
                }`}>
                  {product.isAvailable ? 'Disponível' : 'Indisponível'}
                </span>
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-bold">{product.name}</h3>
                    <p className="text-xs text-gray-500">{category?.icon} {category?.name}</p>
                  </div>
                  <p className="font-black" style={{ color: settings.primaryColor }}>
                    R$ {product.price.toFixed(2)}
                  </p>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2 mb-4">{product.description}</p>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => openDialog(product)}
                  >
                    <Pencil className="w-4 h-4 mr-1" /> Editar
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(product.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg">Nenhum produto encontrado</p>
        </div>
      )}
    </div>
  );
};

export default Products;
