import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Ticket } from 'lucide-react';
import { useAppContext } from '@/store';
import { Coupon } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';

const Coupons: React.FC = () => {
  const { coupons, settings, addCoupon, updateCoupon, deleteCoupon } = useAppContext();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  
  const [form, setForm] = useState({
    code: '',
    discount: '',
    type: 'percentage' as 'percentage' | 'fixed',
    isActive: true,
    expiresAt: '',
    minOrder: '',
  });

  const openDialog = (coupon?: Coupon) => {
    if (coupon) {
      setEditingCoupon(coupon);
      setForm({
        code: coupon.code,
        discount: coupon.discount.toString(),
        type: coupon.type,
        isActive: coupon.isActive,
        expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().split('T')[0] : '',
        minOrder: coupon.minOrder?.toString() || '',
      });
    } else {
      setEditingCoupon(null);
      setForm({
        code: '',
        discount: '',
        type: 'percentage',
        isActive: true,
        expiresAt: '',
        minOrder: '',
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const couponData = {
      code: form.code.toUpperCase(),
      discount: parseFloat(form.discount),
      type: form.type,
      isActive: form.isActive,
      expiresAt: form.expiresAt ? new Date(form.expiresAt) : undefined,
      minOrder: form.minOrder ? parseFloat(form.minOrder) : undefined,
    };

    if (editingCoupon) {
      updateCoupon(editingCoupon.id, couponData);
    } else {
      addCoupon(couponData);
    }
    setIsDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este cupom?')) {
      deleteCoupon(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Cupons</h1>
          <p className="text-gray-500">Gerencie cupons de desconto</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={() => openDialog()}
              className="gap-2"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="w-4 h-4" />
              Novo Cupom
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCoupon ? 'Editar Cupom' : 'Novo Cupom'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Código *</label>
                <Input
                  value={form.code}
                  onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="DESCONTO10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Desconto *</label>
                  <Input
                    type="number"
                    value={form.discount}
                    onChange={e => setForm({ ...form, discount: e.target.value })}
                    placeholder="10"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Tipo *</label>
                  <Select 
                    value={form.type} 
                    onValueChange={(value: string) => setForm({ ...form, type: value as 'percentage' | 'fixed' })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                      <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Pedido Mínimo</label>
                <Input
                  type="number"
                  value={form.minOrder}
                  onChange={e => setForm({ ...form, minOrder: e.target.value })}
                  placeholder="R$ 50.00"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Data de Expiração</label>
                <Input
                  type="date"
                  value={form.expiresAt}
                  onChange={e => setForm({ ...form, expiresAt: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Cupom Ativo</label>
                <Switch 
                  checked={form.isActive}
                  onCheckedChange={checked => setForm({ ...form, isActive: checked })}
                />
              </div>
              <Button 
                onClick={handleSubmit} 
                className="w-full"
                style={{ backgroundColor: settings.primaryColor }}
                disabled={!form.code || !form.discount}
              >
                {editingCoupon ? 'Salvar Alterações' : 'Criar Cupom'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map(coupon => (
          <Card key={coupon.id} className="border-none shadow-lg overflow-hidden">
            <div 
              className="h-2"
              style={{ backgroundColor: coupon.isActive ? settings.primaryColor : '#9CA3AF' }}
            />
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: `${settings.primaryColor}20` }}
                  >
                    <Ticket className="w-6 h-6" style={{ color: settings.primaryColor }} />
                  </div>
                  <div>
                    <h3 className="font-black text-lg">{coupon.code}</h3>
                    <p className="text-sm text-gray-500">
                      {coupon.type === 'percentage' 
                        ? `${coupon.discount}% OFF` 
                        : `R$ ${coupon.discount.toFixed(2)} OFF`
                      }
                    </p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  coupon.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                }`}>
                  {coupon.isActive ? 'Ativo' : 'Inativo'}
                </span>
              </div>
              
              <div className="space-y-1 text-sm text-gray-500 mb-4">
                {coupon.minOrder && (
                  <p>Pedido mín: R$ {coupon.minOrder.toFixed(2)}</p>
                )}
                {coupon.expiresAt && (
                  <p>Expira: {new Date(coupon.expiresAt).toLocaleDateString('pt-BR')}</p>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => openDialog(coupon)}
                >
                  <Pencil className="w-4 h-4 mr-1" /> Editar
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-red-500 hover:text-red-600 hover:bg-red-50"
                  onClick={() => handleDelete(coupon.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {coupons.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Ticket className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg">Nenhum cupom cadastrado</p>
          <p className="text-sm">Crie seu primeiro cupom de desconto</p>
        </div>
      )}
    </div>
  );
};

export default Coupons;
