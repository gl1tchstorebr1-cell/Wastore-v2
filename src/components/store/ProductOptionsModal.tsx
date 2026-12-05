import React, { useMemo, useState } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import { Product, SelectedOption, VariationOption } from '@/types';
import { useAppContext } from '@/store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface Props {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export const ProductOptionsModal: React.FC<Props> = ({ product, isOpen, onClose }) => {
  const { settings, addToCart } = useAppContext();
  const groups = product.variations || [];
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const toggle = (groupId: string, optionId: string, multiple: boolean, max?: number) => {
    setSelections(prev => {
      const current = prev[groupId] || [];
      if (!multiple) return { ...prev, [groupId]: [optionId] };
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter(id => id !== optionId) };
      }
      if (max && current.length >= max) return prev;
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const selectedOptions: SelectedOption[] = useMemo(() => {
    const out: SelectedOption[] = [];
    groups.forEach(g => {
      (selections[g.id] || []).forEach(optId => {
        const opt = g.options.find(o => o.id === optId);
        if (opt) out.push({
          groupId: g.id, groupName: g.name,
          optionId: opt.id, optionName: opt.name, priceDelta: opt.priceDelta,
        });
      });
    });
    return out;
  }, [groups, selections]);

  const extras = selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
  const unitPrice = product.price + extras;
  const total = unitPrice * quantity;

  const isValid = groups.every(g => {
    const sel = selections[g.id] || [];
    if (g.required && sel.length === 0) return false;
    if (g.min && sel.length < g.min) return false;
    return true;
  });

  const handleAdd = () => {
    if (!isValid) return;
    addToCart(product, quantity, notes || undefined, selectedOptions);
    setSelections({}); setNotes(''); setQuantity(1);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col animate-in slide-in-from-bottom duration-300">
        <div className="relative">
          <img src={product.image} alt={product.name} className="w-full h-44 sm:h-52 object-cover rounded-t-3xl" />
          <button onClick={onClose} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">
          <h3 className="text-xl font-black text-gray-900">{product.name}</h3>
          {product.description && <p className="text-sm text-gray-500 mt-1">{product.description}</p>}
          <p className="font-black text-lg mt-2" style={{ color: settings.primaryColor }}>
            R$ {product.price.toFixed(2)}
          </p>

          <div className="mt-5 space-y-5">
            {groups.map(g => {
              const sel = selections[g.id] || [];
              return (
                <div key={g.id} className="border border-gray-100 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between bg-gray-50 px-4 py-3">
                    <div>
                      <p className="font-bold text-sm text-gray-900">{g.name}</p>
                      <p className="text-[11px] text-gray-500">
                        {g.required ? 'Obrigatório' : 'Opcional'}
                        {g.multiple && g.max ? ` • até ${g.max}` : ''}
                        {g.multiple && g.min ? ` • mín ${g.min}` : ''}
                      </p>
                    </div>
                    {g.required && sel.length === 0 && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-red-500 px-2 py-1 rounded-full">Escolha</span>
                    )}
                  </div>
                  <div className="divide-y divide-gray-50">
                    {g.options.map((opt: VariationOption) => {
                      const checked = sel.includes(opt.id);
                      return (
                        <label key={opt.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50">
                          <input
                            type={g.multiple ? 'checkbox' : 'radio'}
                            name={g.id}
                            checked={checked}
                            onChange={() => toggle(g.id, opt.id, g.multiple, g.max)}
                            className="w-4 h-4 accent-current"
                            style={{ accentColor: settings.primaryColor }}
                          />
                          <span className="flex-1 text-sm text-gray-800">{opt.name}</span>
                          {opt.priceDelta !== 0 && (
                            <span className="text-sm font-bold text-gray-600">
                              {opt.priceDelta > 0 ? '+' : '-'} R$ {Math.abs(opt.priceDelta).toFixed(2)}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div>
              <label className="text-xs font-bold uppercase text-gray-500 mb-1 block">Observação</label>
              <Textarea rows={2} placeholder="Ex: sem cebola, ponto da carne..." value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="border-t p-4 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center font-bold">{quantity}</span>
            <button onClick={() => setQuantity(q => q + 1)} className="w-10 h-10 rounded-full text-white flex items-center justify-center" style={{ backgroundColor: settings.primaryColor }}>
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <Button
            disabled={!isValid}
            onClick={handleAdd}
            className="flex-1 h-12 text-white font-bold"
            style={{ backgroundColor: settings.primaryColor }}
          >
            Adicionar • R$ {total.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
};
