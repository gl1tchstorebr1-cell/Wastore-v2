import React, { useState } from 'react';
import { Star, Trash2, MessageSquare, Plus } from 'lucide-react';
import { useAppContext } from '../store';
import {
  Card,
  PageHeader,
  Button,
  Input,
  Textarea,
  Field,
  Select,
  IconButton,
} from '../components/admin/AdminUI';
import { ResponsiveModal } from '../components/ui/ResponsiveModal';

const Stars: React.FC<{ value: number; onChange?: (v: number) => void; large?: boolean }> = ({
  value,
  onChange,
  large,
}) => {
  const cls = large ? 'w-6 h-6' : 'w-4 h-4';
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          aria-label={`Nota ${n}`}
          className={
            onChange
              ? 'cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-amber-50'
              : 'cursor-default'
          }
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
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ productId: '', customerName: '', rating: 5, comment: '' });

  const handleAdd = async () => {
    if (!form.productId || !form.customerName.trim()) return;
    const product = products.find((p) => p.id === form.productId);
    await addReview({
      productId: form.productId,
      productName: product?.name,
      customerName: form.customerName.trim(),
      rating: form.rating,
      comment: form.comment.trim(),
    });
    setForm({ productId: '', customerName: '', rating: 5, comment: '' });
    setShowForm(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <ResponsiveModal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Excluir avaliação?"
        size="sm"
        footer={
          deleteId && (
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteId(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteReview(deleteId);
                  setDeleteId(null);
                }}
              >
                Excluir
              </Button>
            </div>
          )
        }
      >
        <p className="text-sm text-gray-600">Esta avaliação será removida da loja.</p>
      </ResponsiveModal>

      <PageHeader
        title="Avaliações"
        description="Comentários e notas dos clientes."
        icon={<MessageSquare className="w-5 h-5" />}
        actions={
          <Button size="sm" onClick={() => setShowForm((s) => !s)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" /> Nova avaliação
          </Button>
        }
      />

      {showForm && (
        <Card className="p-4 sm:p-5 mb-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Produto">
              <Select
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
              >
                <option value="">Selecione...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nome do cliente">
              <Input
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="Ex: Ana Paula"
              />
            </Field>
            <Field label="Nota">
              <div className="py-1">
                <Stars value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} large />
              </div>
            </Field>
            <Field label="Comentário (opcional)">
              <Textarea
                rows={2}
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
              />
            </Field>
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 mt-4">
            <Button variant="secondary" size="sm" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={handleAdd}>
              Salvar avaliação
            </Button>
          </div>
        </Card>
      )}

      <Card className="p-4 sm:p-6 mb-5">
        <h2 className="text-base font-semibold text-gray-900 mb-3">Resumo por produto</h2>
        <div className="space-y-1.5">
          {products.map((p) => {
            const { avg, count } = getProductRating(p.id);
            if (count === 0) return null;
            return (
              <div
                key={p.id}
                className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 p-2.5 rounded-lg hover:bg-gray-50"
              >
                <span className="text-sm font-medium text-gray-900 truncate">{p.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <Stars value={Math.round(avg)} />
                  <span className="text-xs text-gray-500 tabular-nums">
                    {avg.toFixed(1)} ({count})
                  </span>
                </div>
              </div>
            );
          })}
          {products.every((p) => getProductRating(p.id).count === 0) && (
            <p className="text-sm text-gray-400 text-center py-4">Nenhuma avaliação ainda.</p>
          )}
        </div>
      </Card>

      <div className="space-y-2.5">
        {reviews.length === 0 && (
          <Card className="py-10 px-4 text-center text-sm text-gray-400">Sem comentários.</Card>
        )}
        {reviews.map((r) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p className="font-semibold text-sm text-gray-900">{r.customerName}</p>
                  <Stars value={r.rating} />
                </div>
                <p className="text-xs text-gray-500 mb-1.5">
                  {r.productName || 'Produto'} · {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                </p>
                {r.comment && <p className="text-sm text-gray-700 leading-relaxed">{r.comment}</p>}
              </div>
              <IconButton tone="danger" onClick={() => setDeleteId(r.id)} title="Excluir avaliação">
                <Trash2 className="w-4 h-4" />
              </IconButton>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
