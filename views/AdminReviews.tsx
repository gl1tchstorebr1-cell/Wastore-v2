import React, { useState } from 'react';
import { Star, Trash2, MessageSquare, Plus } from 'lucide-react';
import { useAppContext } from '../store';
import { Card, PageHeader, Button, Input, Textarea, Field, Select } from '../components/admin/AdminUI';

const Stars: React.FC<{ value: number; onChange?: (v: number) => void; large?: boolean }> = ({ value, onChange, large }) => {
  const cls = large ? 'w-6 h-6' : 'w-4 h-4';
  return (
    <div className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          className={onChange ? 'cursor-pointer' : 'cursor-default'}
        >
          <Star className={`${cls} ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
        </button>
      ))}
    </div>
  );
};


export const AdminReviews: React.FC = () => {
  const { reviews, products, addReview, deleteReview, getProductRating } = useAppContext();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ productId: '', customerName: '', rating: 5, comment: '' });

  const handleAdd = async () => {
    if (!form.productId || !form.customerName) return;
    const product = products.find(p => p.id === form.productId);
    await addReview({
      productId: form.productId,
      productName: product?.name,
      customerName: form.customerName,
      rating: form.rating,
      comment: form.comment,
    });
    setForm({ productId: '', customerName: '', rating: 5, comment: '' });
    setShowForm(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Avaliações"
        description="Comentários e notas dos clientes."
        icon={<MessageSquare className="w-5 h-5" />}
        actions={
          <Button size="sm" onClick={() => setShowForm(s => !s)}>
            <Plus className="w-3.5 h-3.5" /> Nova
          </Button>
        }
      />

      {showForm && (
        <Card className="p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Produto">
              <Select value={form.productId} onChange={e => setForm({ ...form, productId: e.target.value })}>
                <option value="">Selecione...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="Nome do cliente">
              <Input value={form.customerName} onChange={e => setForm({ ...form, customerName: e.target.value })} />
            </Field>
            <Field label="Nota">
              <div className="py-2"><Stars value={form.rating} onChange={v => setForm({ ...form, rating: v })} large /></div>
            </Field>
            <Field label="Comentário (opcional)">
              <Textarea rows={2} value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" size="sm" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button size="sm" onClick={handleAdd}>Salvar avaliação</Button>
          </div>
        </Card>
      )}

      <Card className="p-5 sm:p-6 mb-6">
        <h2 className="text-base font-semibold text-gray-900 mb-3">Resumo por produto</h2>
        <div className="space-y-1">
          {products.map(p => {
            const { avg, count } = getProductRating(p.id);
            if (count === 0) return null;
            return (
              <div key={p.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                <span className="text-sm font-medium text-gray-900 truncate">{p.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <Stars value={Math.round(avg)} />
                  <span className="text-xs text-gray-500">{avg.toFixed(1)} ({count})</span>
                </div>
              </div>
            );
          })}
          {products.every(p => getProductRating(p.id).count === 0) && (
            <p className="text-sm text-gray-400 text-center py-4">Nenhuma avaliação ainda.</p>
          )}
        </div>
      </Card>

      <div className="space-y-2">
        {reviews.length === 0 && <p className="text-sm text-gray-400 py-8 text-center">Sem comentários.</p>}
        {reviews.map(r => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm text-gray-900">{r.customerName}</p>
                  <Stars value={r.rating} />
                </div>
                <p className="text-xs text-gray-500 mb-1">{r.productName || 'Produto'} · {new Date(r.createdAt).toLocaleDateString('pt-BR')}</p>
                {r.comment && <p className="text-sm text-gray-700">{r.comment}</p>}
              </div>
              <button onClick={() => deleteReview(r.id)} className="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
