
import React, { useState } from 'react';
import { Ticket, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useAppContext } from '../store';
import { Coupon } from '../types';
import { Card, PageHeader, Button, Badge, IconButton, Input, Textarea, Select, Field } from '../components/admin/AdminUI';

export const AdminCoupons: React.FC = () => {
  const { coupons, saveCoupon, deleteCoupon } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon?.code || !editingCoupon?.discountValue) return alert('Campos obrigatórios faltando!');
    await saveCoupon(editingCoupon);
    setIsModalOpen(false);
    setEditingCoupon(null);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Cupons de desconto"
        description={`${coupons.length} cupom(s) cadastrado(s)`}
        icon={<Ticket className="w-5 h-5" />}
        actions={
          <Button onClick={() => { setEditingCoupon({ discountType: 'percentage', active: true, usedCount: 0, quantity: 100 }); setIsModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Novo cupom
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3 hidden md:table-cell">Nome</th>
                <th className="px-4 py-3 text-center">Desconto</th>
                <th className="px-4 py-3 hidden sm:table-cell text-center">Qtd</th>
                <th className="px-4 py-3 hidden sm:table-cell text-center">Usos</th>
                <th className="px-4 py-3 hidden lg:table-cell text-center">Validade</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {coupons.map(c => (
                <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-blue-700">{c.code}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-gray-700">{c.name}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-900">
                    {c.discountType === 'percentage' ? `${c.discountValue}%` : `R$ ${c.discountValue.toFixed(2)}`}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-center text-gray-600">{c.quantity}</td>
                  <td className="px-4 py-3 hidden sm:table-cell text-center"><Badge tone="info">{c.usedCount}</Badge></td>
                  <td className="px-4 py-3 hidden lg:table-cell text-center text-xs text-gray-500">
                    {c.validUntilDate ? new Date(c.validUntilDate).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <IconButton tone="primary" onClick={() => { setEditingCoupon(c); setIsModalOpen(true); }}>
                        <Pencil className="w-4 h-4" />
                      </IconButton>
                      <IconButton tone="danger" onClick={() => { if (confirm(`Excluir "${c.code}"?`)) deleteCoupon(c.id); }}>
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-16 text-center text-sm text-gray-400">Nenhum cupom cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">{editingCoupon?.id ? 'Editar cupom' : 'Novo cupom'}</h2>
              <IconButton onClick={() => setIsModalOpen(false)}><X className="w-4 h-4" /></IconButton>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Nome">
                  <Input type="text" value={editingCoupon?.name || ''} onChange={e => setEditingCoupon(p => ({ ...p!, name: e.target.value }))} />
                </Field>
                <Field label="Código *">
                  <Input required type="text" value={editingCoupon?.code || ''}
                    onChange={e => setEditingCoupon(p => ({ ...p!, code: e.target.value.toUpperCase() }))}
                    className="font-mono uppercase" />
                </Field>
              </div>
              <Field label="Descrição">
                <Textarea rows={2} value={editingCoupon?.description || ''}
                  onChange={e => setEditingCoupon(p => ({ ...p!, description: e.target.value }))} />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Tipo de desconto">
                  <Select value={editingCoupon?.discountType || 'percentage'}
                    onChange={e => setEditingCoupon(p => ({ ...p!, discountType: e.target.value as any }))}>
                    <option value="percentage">Porcentagem (%)</option>
                    <option value="fixed">Valor fixo (R$)</option>
                  </Select>
                </Field>
                <Field label="Valor *">
                  <Input required type="number" step="0.01" value={editingCoupon?.discountValue || ''}
                    onChange={e => setEditingCoupon(p => ({ ...p!, discountValue: parseFloat(e.target.value) }))} />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Quantidade">
                  <Input type="number" value={editingCoupon?.quantity || 0}
                    onChange={e => setEditingCoupon(p => ({ ...p!, quantity: parseInt(e.target.value) }))} />
                </Field>
                <Field label="Validade (data)">
                  <Input type="date" value={editingCoupon?.validUntilDate || ''}
                    onChange={e => setEditingCoupon(p => ({ ...p!, validUntilDate: e.target.value }))} />
                </Field>
                <Field label="Hora">
                  <Input type="time" value={editingCoupon?.validUntilTime || ''}
                    onChange={e => setEditingCoupon(p => ({ ...p!, validUntilTime: e.target.value }))} />
                </Field>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                <Button type="submit">Salvar cupom</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
