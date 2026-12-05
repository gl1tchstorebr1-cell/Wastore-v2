import React, { useState } from 'react';
import { Award, Users, Plus, Minus, Save } from 'lucide-react';
import { useAppContext } from '../store';
import { Card, PageHeader, Button, Input, Field, Badge } from '../components/admin/AdminUI';

export const AdminLoyalty: React.FC = () => {
  const { settings, saveSettings, customerPoints, adjustCustomerPoints, orders } = useAppContext();
  const [enabled, setEnabled] = useState(!!settings.loyaltyEnabled);
  const [ppr, setPpr] = useState(settings.pointsPerReal ?? 1);
  const [pv, setPv] = useState(settings.pointValue ?? 0.1);
  const [search, setSearch] = useState('');
  const [adjustPhone, setAdjustPhone] = useState<string | null>(null);
  const [adjustDelta, setAdjustDelta] = useState(0);

  const sorted = [...customerPoints].sort((a, b) => b.points - a.points)
    .filter(c => (c.name || '').toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search));

  const totalPoints = customerPoints.reduce((s, c) => s + c.points, 0);
  const totalCustomers = customerPoints.length;

  const handleSave = async () => {
    await saveSettings({ ...settings, loyaltyEnabled: enabled, pointsPerReal: ppr, pointValue: pv });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Fidelidade"
        description="Programa de pontos por compra."
        icon={<Award className="w-5 h-5" />}
      />

      <Card className="p-5 sm:p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Configuração</h2>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="w-4 h-4" />
            <span className="text-sm font-medium text-gray-700">{enabled ? 'Ativado' : 'Desativado'}</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Pontos por R$ 1,00" hint="Ex.: 1 ponto a cada R$ 1 gasto">
            <Input type="number" step="0.1" value={ppr} onChange={e => setPpr(Number(e.target.value))} />
          </Field>
          <Field label="Valor de cada ponto (R$)" hint="Desconto que cada ponto vale ao resgatar">
            <Input type="number" step="0.01" value={pv} onChange={e => setPv(Number(e.target.value))} />
          </Field>
          <div className="flex items-end">
            <Button onClick={handleSave} className="w-full">
              <Save className="w-3.5 h-3.5" /> Salvar
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card className="p-5">
          <p className="text-xs font-medium text-gray-500">Clientes com pontos</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totalCustomers}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-gray-500">Pontos em circulação</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totalPoints}</p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="text-base font-semibold text-gray-900 inline-flex items-center gap-2">
            <Users className="w-4 h-4" /> Clientes
          </h2>
          <Input placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs" />
        </div>
        <div className="space-y-1">
          {sorted.length === 0 && (
            <p className="text-sm text-gray-400 py-8 text-center">Nenhum cliente registrou pontos ainda.</p>
          )}
          {sorted.map(c => (
            <div key={c.phone} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{c.name || 'Cliente'}</p>
                <p className="text-xs text-gray-500">{c.phone} · {c.ordersCount} pedido(s) · R$ {c.totalSpent.toFixed(2)}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Badge tone="info">{c.points} pts</Badge>
                {adjustPhone === c.phone ? (
                  <div className="flex items-center gap-1">
                    <Input type="number" value={adjustDelta} onChange={e => setAdjustDelta(Number(e.target.value))} className="w-20 py-1.5" />
                    <Button size="sm" onClick={() => { adjustCustomerPoints(c.phone, adjustDelta, c.name); setAdjustPhone(null); setAdjustDelta(0); }}>OK</Button>
                    <Button size="sm" variant="ghost" onClick={() => setAdjustPhone(null)}>X</Button>
                  </div>
                ) : (
                  <>
                    <button onClick={() => { setAdjustPhone(c.phone); setAdjustDelta(10); }} className="w-7 h-7 rounded-lg bg-green-50 text-green-700 inline-flex items-center justify-center hover:bg-green-100">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => { setAdjustPhone(c.phone); setAdjustDelta(-10); }} className="w-7 h-7 rounded-lg bg-red-50 text-red-600 inline-flex items-center justify-center hover:bg-red-100">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
