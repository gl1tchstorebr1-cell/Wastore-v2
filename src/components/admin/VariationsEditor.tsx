import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { VariationGroup, VariationOption } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

interface Props {
  value: VariationGroup[];
  onChange: (groups: VariationGroup[]) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const VariationsEditor: React.FC<Props> = ({ value, onChange }) => {
  const groups = value || [];

  const updateGroup = (id: string, patch: Partial<VariationGroup>) => {
    onChange(groups.map(g => g.id === id ? { ...g, ...patch } : g));
  };
  const removeGroup = (id: string) => onChange(groups.filter(g => g.id !== id));
  const addGroup = () => onChange([
    ...groups,
    { id: uid(), name: '', required: false, multiple: false, options: [] },
  ]);

  const addOption = (gid: string) => {
    updateGroup(gid, {
      options: [...(groups.find(g => g.id === gid)?.options || []), { id: uid(), name: '', priceDelta: 0 }],
    });
  };
  const updateOption = (gid: string, oid: string, patch: Partial<VariationOption>) => {
    const g = groups.find(x => x.id === gid);
    if (!g) return;
    updateGroup(gid, { options: g.options.map(o => o.id === oid ? { ...o, ...patch } : o) });
  };
  const removeOption = (gid: string, oid: string) => {
    const g = groups.find(x => x.id === gid);
    if (!g) return;
    updateGroup(gid, { options: g.options.filter(o => o.id !== oid) });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-gray-900">Variações e adicionais</p>
          <p className="text-xs text-gray-500">Ex.: Tamanho (P/M/G), Adicionais (+bacon, +queijo)</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addGroup} className="gap-1">
          <Plus className="w-4 h-4" /> Grupo
        </Button>
      </div>

      {groups.length === 0 && (
        <p className="text-xs text-gray-400 italic">Nenhuma variação. Clique em "Grupo" para adicionar.</p>
      )}

      {groups.map(g => (
        <div key={g.id} className="border border-gray-200 rounded-2xl p-3 space-y-3 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Nome do grupo (ex: Tamanho)"
              value={g.name}
              onChange={e => updateGroup(g.id, { name: e.target.value })}
              className="flex-1"
            />
            <button type="button" onClick={() => removeGroup(g.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              <Switch checked={g.required} onCheckedChange={v => updateGroup(g.id, { required: v })} />
              <span>Obrigatório</span>
            </label>
            <label className="flex items-center gap-2">
              <Switch checked={g.multiple} onCheckedChange={v => updateGroup(g.id, { multiple: v })} />
              <span>Múltipla escolha</span>
            </label>
            {g.multiple && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-gray-500">Mín</span>
                  <Input
                    type="number" min={0}
                    value={g.min ?? ''}
                    onChange={e => updateGroup(g.id, { min: e.target.value ? +e.target.value : undefined })}
                    className="w-16 h-8"
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-gray-500">Máx</span>
                  <Input
                    type="number" min={0}
                    value={g.max ?? ''}
                    onChange={e => updateGroup(g.id, { max: e.target.value ? +e.target.value : undefined })}
                    className="w-16 h-8"
                  />
                </label>
              </>
            )}
          </div>

          <div className="space-y-2">
            {g.options.map(opt => (
              <div key={opt.id} className="flex items-center gap-2">
                <Input
                  placeholder="Nome da opção"
                  value={opt.name}
                  onChange={e => updateOption(g.id, opt.id, { name: e.target.value })}
                  className="flex-1 h-9"
                />
                <Input
                  type="number" step="0.01"
                  placeholder="+ R$"
                  value={opt.priceDelta}
                  onChange={e => updateOption(g.id, opt.id, { priceDelta: parseFloat(e.target.value) || 0 })}
                  className="w-24 h-9"
                />
                <button type="button" onClick={() => removeOption(g.id, opt.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => addOption(g.id)} className="w-full gap-1">
              <Plus className="w-3 h-3" /> Adicionar opção
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};
