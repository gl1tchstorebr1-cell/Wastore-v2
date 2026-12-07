import React, { useState } from 'react';
import { Award, Users, Plus, Minus, Save, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../store';
import { Card, PageHeader, Button, Input, Field, Badge } from '../components/admin/AdminUI';

export const AdminLoyalty: React.FC = () => {
  const { settings, saveSettings, customerPoints, adjustCustomerPoints } = useAppContext();
  const [enabled, setEnabled] = useState(!!settings.loyaltyEnabled);
  const [ppr, setPpr] = useState(settings.pointsPerReal ?? 1);
  const [pv, setPv] = useState(settings.pointValue ?? 0.1);
  const [search, setSearch] = useState('');
  const [adjustPhone, setAdjustPhone] = useState<string | null>(null);
  const [adjustDelta, setAdjustDelta] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const sorted = [...customerPoints]
    .sort((a, b) => b.points - a.points)
    .filter(
      (c) =>
        (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search)
    );

  const totalPoints = customerPoints.reduce((s, c) => s + c.points, 0);
  const totalCustomers = customerPoints.length;

  const handleSave = async () => {
    await saveSettings({ ...settings, loyaltyEnabled: enabled, pointsPerReal: ppr, pointValue: pv });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Fidelidade"
        description="Programa de pontos por compra e recompensas para clientes recorrentes."
        icon={<Award className="w-5 h-5" />}
      />

      {savedNotice && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Configurações do programa de fidelidade salvas.</span>
        </div>
      )}

      <Card className="p-4 sm:p-6 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-gray-900">Configuração</h2>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((v) => !v)}
            className="inline-flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl bg-gray-50 border border-gray-200"
          >
            <span
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                enabled ? 'bg-blue-700' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${
                  enabled ? 'left-4.5' : 'left-0.5'
                }`}
              />
            </span>
            <span className="text-sm font-semibold text-gray-800">
              {enabled ? 'Ativado' : 'Desativado'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Pontos por R$ 1,00" hint="Ex.: 1 ponto a cada R$ 1 gasto">
            <Input
              type="number"
              step="0.1"
              value={ppr}
              onChange={(e) => setPpr(Number(e.target.value))}
            />
          </Field>
          <Field label="Valor de cada ponto (R$)" hint="Desconto que cada ponto vale ao resgatar">
            <Input
              type="number"
              step="0.01"
              value={pv}
              onChange={(e) => setPv(Number(e.target.value))}
            />
          </Field>
          <div className="flex items-end">
            <Button onClick={handleSave} className="w-full">
              <Save className="w-4 h-4" /> Salvar regras
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 sm:gap-4 mb-5">
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500">Clientes com pontos</p>
          <p className="zs-kpi-value text-gray-900 mt-1">{totalCustomers}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500">Pontos em circulação</p>
          <p className="zs-kpi-value text-gray-900 mt-1">{totalPoints}</p>
        </Card>
      </div>

      <Card className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
          <h2 className="text-base font-semibold text-gray-900 inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-700" /> Clientes
          </h2>
          <Input
            placeholder="Buscar nome ou telefone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:max-w-xs"
          />
        </div>
        <div className="space-y-2">
          {sorted.length === 0 && (
            <p className="text-sm text-gray-400 py-8 text-center">
              Nenhum cliente registrou pontos ainda.
            </p>
          )}
          {sorted.map((c) => (
            <div
              key={c.phone}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-gray-100 hover:bg-gray-50/70 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{c.name || 'Cliente'}</p>
                <p className="text-xs text-gray-500 mt-0.5 truncate">
                  {c.phone} · {c.ordersCount} pedido(s) · R$ {c.totalSpent.toFixed(2).replace('.', ',')}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                <Badge tone="info">{c.points} pts</Badge>
                {adjustPhone === c.phone ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      value={adjustDelta}
                      onChange={(e) => setAdjustDelta(Number(e.target.value))}
                      className="w-20"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        adjustCustomerPoints(c.phone, adjustDelta, c.name);
                        setAdjustPhone(null);
                        setAdjustDelta(0);
                      }}
                    >
                      OK
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAdjustPhone(null)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustPhone(c.phone);
                        setAdjustDelta(10);
                      }}
                      aria-label="Adicionar pontos"
                      className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-green-50 text-green-700 inline-flex items-center justify-center hover:bg-green-100 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustPhone(c.phone);
                        setAdjustDelta(-10);
                      }}
                      aria-label="Remover pontos"
                      className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl bg-red-50 text-red-600 inline-flex items-center justify-center hover:bg-red-100 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
