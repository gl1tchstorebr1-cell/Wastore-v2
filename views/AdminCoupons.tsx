import React, { useState } from 'react';
import { Ticket, Plus, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { useAppContext } from '../store';
import { Coupon } from '../types';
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
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

export const AdminCoupons: React.FC = () => {
  const { coupons, saveCoupon, deleteCoupon } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);

  const openNewModal = () => {
    setFormError(null);
    setEditingCoupon({ discountType: 'percentage', active: true, usedCount: 0, quantity: 100 });
    setIsModalOpen(true);
  };

  const openEditModal = (c: Coupon) => {
    setFormError(null);
    setEditingCoupon(c);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!(editingCoupon?.code || '').trim() || !editingCoupon?.discountValue || editingCoupon.discountValue <= 0) {
      setFormError('Informe um código válido e um valor de desconto maior que zero.');
      return;
    }
    await saveCoupon({ ...editingCoupon, code: editingCoupon.code!.trim().toUpperCase() });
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
          <Button onClick={openNewModal} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" /> Novo cupom
          </Button>
        }
      />

      {/* MOBILE (< md): Cards */}
      <div className="md:hidden space-y-2.5">
        {coupons.map((c) => (
          <Card key={c.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono font-bold text-base text-blue-700 tracking-tight truncate">{c.code}</p>
                {c.name && <p className="text-xs text-gray-600 truncate mt-0.5">{c.name}</p>}
              </div>
              <Badge tone="info">
                {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `R$ ${c.discountValue.toFixed(2).replace('.', ',')}`}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
              <span>
                Usos: <strong className="text-gray-800">{c.usedCount}</strong> / {c.quantity}
              </span>
              <span>
                Validade:{' '}
                <strong className="text-gray-800">
                  {c.validUntilDate ? new Date(c.validUntilDate).toLocaleDateString('pt-BR') : 'Sem limite'}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2.5 border-t border-gray-100">
              <Button variant="secondary" size="sm" onClick={() => openEditModal(c)} className="flex-1">
                <Pencil className="w-3.5 h-3.5" /> Editar
              </Button>
              <IconButton tone="danger" onClick={() => setDeleteTarget(c)} title="Excluir">
                <Trash2 className="w-4 h-4" />
              </IconButton>
            </div>
          </Card>
        ))}
        {coupons.length === 0 && (
          <Card className="py-12 px-4 text-center text-sm text-gray-400">Nenhum cupom cadastrado.</Card>
        )}
      </div>

      {/* TABLET & DESKTOP (md+): Tabela */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr className="text-left text-xs font-semibold text-gray-500">
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3 text-center">Desconto</th>
                <th className="px-4 py-3 text-center">Qtd</th>
                <th className="px-4 py-3 text-center">Usos</th>
                <th className="px-4 py-3 hidden lg:table-cell text-center">Validade</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-blue-700">{c.code}</td>
                  <td className="px-4 py-3 text-gray-700">{c.name || '—'}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gray-900 tabular-nums">
                    {c.discountType === 'percentage' ? `${c.discountValue}%` : `R$ ${c.discountValue.toFixed(2).replace('.', ',')}`}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600 tabular-nums">{c.quantity}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge tone="info">{c.usedCount}</Badge>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-center text-xs text-gray-500">
                    {c.validUntilDate ? new Date(c.validUntilDate).toLocaleDateString('pt-BR') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <IconButton tone="primary" onClick={() => openEditModal(c)} title="Editar">
                        <Pencil className="w-4 h-4" />
                      </IconButton>
                      <IconButton tone="danger" onClick={() => setDeleteTarget(c)} title="Excluir">
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-sm text-gray-400">
                    Nenhum cupom cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal de criar/editar cupom */}
      <ResponsiveModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCoupon?.id ? 'Editar cupom' : 'Novo cupom'}
        description="Configure o código, tipo de desconto e validade da campanha."
        size="lg"
        fullScreenOnMobile
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nome">
              <Input
                type="text"
                placeholder="Ex: Primeira Compra"
                value={editingCoupon?.name || ''}
                onChange={(e) => setEditingCoupon((p) => ({ ...p!, name: e.target.value }))}
              />
            </Field>
            <Field label="Código *">
              <Input
                required
                type="text"
                placeholder="Ex: BEMVINDO10"
                value={editingCoupon?.code || ''}
                onChange={(e) => setEditingCoupon((p) => ({ ...p!, code: e.target.value.toUpperCase() }))}
                className="font-mono uppercase"
              />
            </Field>
          </div>
          <Field label="Descrição">
            <Textarea
              rows={2}
              value={editingCoupon?.description || ''}
              onChange={(e) => setEditingCoupon((p) => ({ ...p!, description: e.target.value }))}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Tipo de desconto">
              <Select
                value={editingCoupon?.discountType || 'percentage'}
                onChange={(e) => setEditingCoupon((p) => ({ ...p!, discountType: e.target.value as 'percentage' | 'fixed' }))}
              >
                <option value="percentage">Porcentagem (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
              </Select>
            </Field>
            <Field label="Valor *">
              <Input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={editingCoupon?.discountValue || ''}
                onChange={(e) =>
                  setEditingCoupon((p) => ({
                    ...p!,
                    discountValue: Number.isNaN(parseFloat(e.target.value)) ? 0 : parseFloat(e.target.value),
                  }))
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Quantidade">
              <Input
                type="number"
                value={editingCoupon?.quantity || 0}
                onChange={(e) =>
                  setEditingCoupon((p) => ({
                    ...p!,
                    quantity: Number.isNaN(parseInt(e.target.value, 10)) ? 0 : parseInt(e.target.value, 10),
                  }))
                }
              />
            </Field>
            <Field label="Validade (data)">
              <Input
                type="date"
                value={editingCoupon?.validUntilDate || ''}
                onChange={(e) => setEditingCoupon((p) => ({ ...p!, validUntilDate: e.target.value }))}
              />
            </Field>
            <Field label="Hora">
              <Input
                type="time"
                value={editingCoupon?.validUntilTime || ''}
                onChange={(e) => setEditingCoupon((p) => ({ ...p!, validUntilTime: e.target.value }))}
              />
            </Field>
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar cupom</Button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Modal de exclusão */}
      <ResponsiveModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Excluir cupom?"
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
                  deleteCoupon(deleteTarget.id);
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
            Deseja excluir o cupom <span className="font-mono font-bold text-gray-900">{deleteTarget.code}</span>?
          </p>
        )}
      </ResponsiveModal>
    </div>
  );
};
