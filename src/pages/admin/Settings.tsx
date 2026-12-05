import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { useAppContext } from '@/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { defaultWeekSchedule, weekdayLabels } from '@/lib/schedule';
import { WeekSchedule, PaymentMethod } from '@/types';

const allPayments: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'PIX' },
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'cartao', label: 'Cartão' },
  { value: 'outro', label: 'Outro' },
];

const Settings: React.FC = () => {
  const { settings, updateSettings } = useAppContext();
  const { toast } = useToast();
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = () => {
    updateSettings(form);
    toast({
      title: 'Configurações salvas!',
      description: 'As alterações foram aplicadas com sucesso.',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Configurações</h1>
          <p className="text-gray-500">Configure sua loja</p>
        </div>
        <Button 
          onClick={handleSave}
          className="gap-2"
          style={{ backgroundColor: settings.primaryColor }}
        >
          <Save className="w-4 h-4" />
          Salvar Alterações
        </Button>
      </div>

      <div className="grid gap-6">
        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Informações da Loja</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Nome da Loja</label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">WhatsApp</label>
                <Input
                  value={form.whatsappNumber}
                  onChange={e => setForm({ ...form, whatsappNumber: e.target.value })}
                  placeholder="5511999999999"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Descrição</label>
              <Textarea
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Endereço</label>
                <Input
                  value={form.address}
                  onChange={e => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Horário de Funcionamento</label>
                <Input
                  value={form.openingHours}
                  onChange={e => setForm({ ...form, openingHours: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="font-medium">Loja Aberta</p>
                <p className="text-sm text-gray-500">Desative para pausar os pedidos</p>
              </div>
              <Switch 
                checked={form.isOpen}
                onCheckedChange={checked => setForm({ ...form, isOpen: checked })}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Aparência</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">URL do Logo</label>
                <Input
                  value={form.logoUrl}
                  onChange={e => setForm({ ...form, logoUrl: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">URL do Banner</label>
                <Input
                  value={form.bannerUrl}
                  onChange={e => setForm({ ...form, bannerUrl: e.target.value })}
                />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Cor Primária</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={e => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer"
                  />
                  <Input
                    value={form.primaryColor}
                    onChange={e => setForm({ ...form, primaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Cor Secundária</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={form.secondaryColor}
                    onChange={e => setForm({ ...form, secondaryColor: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer"
                  />
                  <Input
                    value={form.secondaryColor}
                    onChange={e => setForm({ ...form, secondaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Entrega e Pedidos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Taxa de Entrega (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.deliveryFee}
                  onChange={e => setForm({ ...form, deliveryFee: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Pedido Mínimo (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.minOrder}
                  onChange={e => setForm({ ...form, minOrder: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Horários & Agendamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="font-medium">Permitir agendamento de pedidos</p>
                <p className="text-sm text-gray-500">Clientes podem escolher um horário para receber.</p>
              </div>
              <Switch
                checked={form.schedulingEnabled !== false}
                onCheckedChange={checked => setForm({ ...form, schedulingEnabled: checked })}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Antecedência mínima (min)</label>
                <Input
                  type="number"
                  value={form.minLeadMinutes ?? 30}
                  onChange={e => setForm({ ...form, minLeadMinutes: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Intervalo entre horários (min)</label>
                <Input
                  type="number"
                  value={form.slotIntervalMinutes ?? 30}
                  onChange={e => setForm({ ...form, slotIntervalMinutes: parseInt(e.target.value) || 15 })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Horários por dia da semana</p>
              {weekdayLabels.map((label, idx) => {
                const sched: WeekSchedule = form.schedule || defaultWeekSchedule;
                const day = sched[idx as 0 | 1 | 2 | 3 | 4 | 5 | 6];
                const update = (patch: Partial<typeof day>) => {
                  setForm({
                    ...form,
                    schedule: { ...sched, [idx]: { ...day, ...patch } } as WeekSchedule,
                  });
                };
                return (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="w-24 text-sm font-medium">{label}</div>
                    <Switch checked={day.open} onCheckedChange={v => update({ open: v })} />
                    <Input
                      type="time"
                      value={day.start}
                      disabled={!day.open}
                      onChange={e => update({ start: e.target.value })}
                      className="w-32"
                    />
                    <span className="text-gray-400">até</span>
                    <Input
                      type="time"
                      value={day.end}
                      disabled={!day.open}
                      onChange={e => update({ end: e.target.value })}
                      className="w-32"
                    />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Entrega e Pagamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium">Entrega</p>
                  <p className="text-xs text-gray-500">Cliente recebe no endereço</p>
                </div>
                <Switch checked={form.deliveryEnabled !== false} onCheckedChange={v => setForm({ ...form, deliveryEnabled: v })} />
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium">Retirada no balcão</p>
                  <p className="text-xs text-gray-500">Sem taxa de entrega</p>
                </div>
                <Switch checked={form.pickupEnabled !== false} onCheckedChange={v => setForm({ ...form, pickupEnabled: v })} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Formas de pagamento aceitas</label>
              <div className="flex flex-wrap gap-2">
                {allPayments.map(p => {
                  const enabled = (form.paymentMethods || ['pix','dinheiro','cartao']).includes(p.value);
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => {
                        const current = form.paymentMethods || ['pix','dinheiro','cartao'];
                        const next = enabled ? current.filter(x => x !== p.value) : [...current, p.value];
                        setForm({ ...form, paymentMethods: next });
                      }}
                      className={`px-4 h-10 rounded-xl border-2 text-sm font-bold ${
                        enabled ? 'border-transparent text-white' : 'border-gray-200 text-gray-700 bg-white'
                      }`}
                      style={enabled ? { backgroundColor: settings.primaryColor } : {}}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Programa de Fidelidade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="font-medium">Habilitar pontos (cashback)</p>
                <p className="text-xs text-gray-500">Clientes acumulam pontos por compra e resgatam em desconto</p>
              </div>
              <Switch checked={form.loyaltyEnabled !== false} onCheckedChange={v => setForm({ ...form, loyaltyEnabled: v })} />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Pontos por R$ 1 gasto</label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.pointsPerReal ?? 1}
                  onChange={e => setForm({ ...form, pointsPerReal: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Valor de cada ponto no resgate (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.pointValue ?? 0.05}
                  onChange={e => setForm({ ...form, pointValue: parseFloat(e.target.value) || 0 })}
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Ex: 0.05 = 20 pontos viram R$ 1 de desconto
                </p>
              </div>
            </div>
          </CardContent>
        </Card>




        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle>Redes Sociais</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Instagram</label>
                <Input
                  value={form.instagram || ''}
                  onChange={e => setForm({ ...form, instagram: e.target.value })}
                  placeholder="https://instagram.com/sualoja"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Facebook</label>
                <Input
                  value={form.facebook || ''}
                  onChange={e => setForm({ ...form, facebook: e.target.value })}
                  placeholder="https://facebook.com/sualoja"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
