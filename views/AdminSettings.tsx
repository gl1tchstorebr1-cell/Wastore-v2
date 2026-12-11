import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Store,
  Palette,
  CreditCard,
  Truck,
  Phone,
  User,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Navigation,
  Loader2,
} from 'lucide-react';
import { useAppContext } from '../store';
import {
  ClosedStoreBehavior,
  DeliveryFeeMode,
  DeliveryRulesConfig,
  INITIAL_HOURS,
  StoreSettings,
} from '../types';
import { evaluateStoreOpenStatus, resolveDeliveryRules } from '@rules';
import { Card, PageHeader, Button, Input, Textarea, Select, Field } from '../components/admin/AdminUI';
import {
  ConnectionStatus,
  InstallAppBanner,
  InstallAppButton,
  PushNotificationPermission,
} from '../components/pwa';

type TabId = 'general' | 'appearance' | 'payment' | 'delivery' | 'contact' | 'user' | 'app';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'general', label: 'Geral', icon: Store },
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'payment', label: 'Pagamento', icon: CreditCard },
  { id: 'delivery', label: 'Entrega', icon: Truck },
  { id: 'contact', label: 'Contato', icon: Phone },
  { id: 'user', label: 'Responsável', icon: User },
  { id: 'app', label: 'App & Push', icon: Smartphone },
];

const RadioGroup: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({ value, onChange }) => (
  <div className="inline-flex bg-gray-100 rounded-xl p-1 shrink-0">
    {[
      { v: true, l: 'Sim' },
      { v: false, l: 'Não' },
    ].map((o) => (
      <button
        key={String(o.v)}
        type="button"
        onClick={() => onChange(o.v)}
        className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold transition-all ${
          value === o.v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        {o.l}
      </button>
    ))}
  </div>
);

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2.5 py-3 border-b border-gray-100 last:border-0">
    <span className="text-sm font-medium text-gray-700">{label}</span>
    {children}
  </div>
);

export const AdminSettings: React.FC = () => {
  const { settings, saveSettings } = useAppContext();
  const [formData, setFormData] = useState<StoreSettings>(settings);
  const [activeTab, setActiveTab] = useState<TabId>('general');
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('7');
  const [newZoneMinutes, setNewZoneMinutes] = useState('');
  const [newTierMaxKm, setNewTierMaxKm] = useState('');
  const [newTierFee, setNewTierFee] = useState('');
  const [newTierMinutes, setNewTierMinutes] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const deliveryRules = resolveDeliveryRules(formData);
  const businessHoursList =
    Array.isArray(formData.businessHours) && formData.businessHours.length > 0
      ? formData.businessHours
      : INITIAL_HOURS;
  const liveOpenStatus = evaluateStoreOpenStatus(formData);

  const updateDeliveryRules = (patch: Partial<DeliveryRulesConfig>) => {
    setFormData((prev) => ({
      ...prev,
      deliveryRules: {
        ...resolveDeliveryRules(prev),
        ...patch,
      },
    }));
  };

  const updateBusinessHour = (
    index: number,
    patch: Partial<{ open: string; close: string; closed: boolean }>
  ) => {
    setFormData((prev) => {
      const current =
        Array.isArray(prev.businessHours) && prev.businessHours.length > 0
          ? prev.businessHours
          : INITIAL_HOURS;
      return {
        ...prev,
        businessHours: current.map((entry, idx) => (idx === index ? { ...entry, ...patch } : entry)),
      };
    });
  };

  const handleAddNeighborhoodZone = () => {
    const cleanName = newZoneName.trim();
    if (!cleanName) return;
    const fee = Math.max(0, Number(newZoneFee.replace(',', '.')) || 0);
    const est = Number(newZoneMinutes);
    const nextZone = {
      id: `nb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      fee,
      estimatedMinutes: Number.isFinite(est) && est > 0 ? Math.round(est) : undefined,
      active: true,
    };
    updateDeliveryRules({
      neighborhoods: [...deliveryRules.neighborhoods, nextZone],
    });
    setNewZoneName('');
    setNewZoneFee(String(deliveryRules.fixedFee));
    setNewZoneMinutes('');
  };

  const handleAddDistanceTier = () => {
    const maxKm = Number(newTierMaxKm.replace(',', '.'));
    const fee = Number(newTierFee.replace(',', '.'));
    const est = Number(newTierMinutes);
    if (!Number.isFinite(maxKm) || maxKm <= 0 || !Number.isFinite(fee) || fee < 0) return;
    const nextTier = {
      id: `tier_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      maxKm: Number(maxKm.toFixed(1)),
      fee: Number(fee.toFixed(2)),
      estimatedMinutes: Number.isFinite(est) && est > 0 ? Math.round(est) : undefined,
    };
    updateDeliveryRules({
      distanceTiers: [...deliveryRules.distanceTiers, nextTier].sort((a, b) => a.maxKm - b.maxKm),
    });
    setNewTierMaxKm('');
    setNewTierFee('');
    setNewTierMinutes('');
  };

  const handleCaptureStoreLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice('Geolocalização não disponível neste navegador. Preencha latitude e longitude manualmente.');
      return;
    }
    setGeoLoading(true);
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateDeliveryRules({
          storeLat: Number(pos.coords.latitude.toFixed(6)),
          storeLng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGeoLoading(false);
        setGeoNotice('Coordenadas da loja capturadas. Clique em "Salvar alterações" para aplicar.');
      },
      () => {
        setGeoLoading(false);
        setGeoNotice('Não foi possível obter a localização agora. Verifique a permissão de GPS ou digite as coordenadas.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    setNotice(null);
    try {
      await saveSettings(formData);
      setNotice({ type: 'success', text: 'Configurações salvas com sucesso.' });
      window.setTimeout(() => setNotice(null), 3500);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Tente novamente.';
      setNotice({ type: 'error', text: `Erro ao salvar: ${msg}` });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Configurações"
        description="Gerencie as preferências gerais, pagamentos, entrega e contato da sua loja."
        icon={<SettingsIcon className="w-5 h-5" />}
        actions={
          activeTab !== 'app' ? (
            <Button onClick={handleSave} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          ) : undefined
        }
      />

      {notice && (
        <div
          className={`mb-4 p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4 sm:gap-6">
        {/* Tabs: horizontal scrollable pill rail on mobile/tablet, vertical sidebar on desktop */}
        <Card className="p-1.5 sm:p-2 lg:sticky lg:top-20 lg:self-start min-w-0">
          <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible scrollbar-hide">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2.5 px-3.5 min-h-[42px] rounded-xl text-sm font-medium whitespace-nowrap transition-colors shrink-0 ${
                  activeTab === t.id
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <t.icon className="w-4 h-4 shrink-0" />
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Content */}
        <Card className="p-4 sm:p-6 min-w-0">
          {activeTab === 'general' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Dados da loja</h2>
              <Field label="Nome">
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </Field>
              <Field label="Descrição">
                <Textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Segmento">
                  <Select
                    value={formData.segment}
                    onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                  >
                    <option>Alimentação</option>
                    <option>Moda</option>
                    <option>Suplementos</option>
                    <option>Calçados</option>
                    <option>Autopeças</option>
                    <option>Pet Shop</option>
                    <option>Serviços</option>
                    <option>Outros</option>
                  </Select>
                </Field>
                <Field label="URL (subdomínio)" hint="Sem acentos ou caracteres especiais.">
                  <div className="flex items-stretch gap-1.5 min-w-0">
                    <Input
                      value={formData.subdomain}
                      onChange={(e) => setFormData({ ...formData, subdomain: e.target.value })}
                      className="flex-1 min-w-0 font-semibold text-blue-700"
                    />
                    <span className="inline-flex items-center px-2.5 bg-gray-100 rounded-xl text-[11px] sm:text-xs font-semibold text-gray-500 shrink-0">
                      .lojazap.com
                    </span>
                  </div>
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="CEP">
                  <Input
                    value={formData.zipCode}
                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                    placeholder="55400-000"
                  />
                </Field>
                <Field label="Número">
                  <Input
                    value={formData.number}
                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                    placeholder="213"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Bairro">
                  <Input
                    value={formData.neighborhood}
                    onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                  />
                </Field>
                <Field label="Rua">
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Estado">
                  <Select value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })}>
                    <option>Pernambuco</option>
                    <option>Paraíba</option>
                    <option>Ceará</option>
                    <option>São Paulo</option>
                  </Select>
                </Field>
                <Field label="Cidade">
                  <Select value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })}>
                    <option>Catende</option>
                    <option>Recife</option>
                    <option>Olinda</option>
                  </Select>
                </Field>
              </div>
              <Row label="Exibir endereço no rodapé?">
                <RadioGroup
                  value={!!formData.showAddressOnFooter}
                  onChange={(v) => setFormData({ ...formData, showAddressOnFooter: v })}
                />
              </Row>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Aparência</h2>
              <Field label="Logo">
                <label className="block w-fit">
                  <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-gray-200 hover:border-blue-300 transition-colors bg-gray-50 cursor-pointer overflow-hidden flex items-center justify-center">
                    {formData.logoUrl ? (
                      <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-400">Enviar imagem</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const r = new FileReader();
                        r.onloadend = () => setFormData({ ...formData, logoUrl: r.result as string });
                        r.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </Field>
              <Field label="Capa">
                <label className="block">
                  <div className="w-full h-40 rounded-xl border-2 border-dashed border-gray-200 hover:border-blue-300 transition-colors bg-gray-50 cursor-pointer overflow-hidden flex items-center justify-center">
                    {formData.coverImageUrl ? (
                      <img src={formData.coverImageUrl} alt="Capa" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-400">Enviar capa (1200×480px)</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const r = new FileReader();
                        r.onloadend = () => setFormData({ ...formData, coverImageUrl: r.result as string });
                        r.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Cor primária">
                  <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-xl border border-gray-200">
                    <input
                      type="color"
                      value={formData.primaryColor}
                      onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                      className="w-10 h-10 rounded-md cursor-pointer border-none"
                    />
                    <span className="font-mono text-sm font-semibold text-gray-700">{formData.primaryColor}</span>
                  </div>
                </Field>
                <Field label="Layout dos produtos">
                  <Select
                    value={formData.layoutType}
                    onChange={(e) => setFormData({ ...formData, layoutType: e.target.value as 'grid' | 'list' })}
                  >
                    <option value="grid">Grade</option>
                    <option value="list">Lista</option>
                  </Select>
                </Field>
              </div>
            </div>
          )}

          {activeTab === 'payment' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Pagamento</h2>
              <Field label="Pedido mínimo (R$)">
                <Input
                  type="number"
                  step="0.01"
                  value={formData.minOrderValue}
                  onChange={(e) => setFormData({ ...formData, minOrderValue: parseFloat(e.target.value) || 0 })}
                />
              </Field>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <Row label="Aceita dinheiro?">
                  <RadioGroup value={formData.acceptCash} onChange={(v) => setFormData({ ...formData, acceptCash: v })} />
                </Row>
                <Row label="Aceita cartão de débito?">
                  <RadioGroup value={formData.acceptDebit} onChange={(v) => setFormData({ ...formData, acceptDebit: v })} />
                </Row>
                {formData.acceptDebit && (
                  <div className="pt-3 pb-1">
                    <Field label="Bandeiras aceitas">
                      <Input
                        value={formData.debitFlags}
                        onChange={(e) => setFormData({ ...formData, debitFlags: e.target.value })}
                        placeholder="Visa, Mastercard, Elo…"
                      />
                    </Field>
                  </div>
                )}
                <Row label="Aceita PIX?">
                  <RadioGroup value={formData.acceptPix} onChange={(v) => setFormData({ ...formData, acceptPix: v })} />
                </Row>
                {formData.acceptPix && (
                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Chave PIX">
                      <Input
                        value={formData.pixKey}
                        onChange={(e) => setFormData({ ...formData, pixKey: e.target.value })}
                      />
                    </Field>
                    <Field label="Tipo de chave">
                      <Input
                        value={formData.pixType}
                        onChange={(e) => setFormData({ ...formData, pixType: e.target.value })}
                        placeholder="Celular, E-mail, CPF…"
                      />
                    </Field>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'delivery' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">Entrega e Funcionamento</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Configure taxas reais por bairro ou distância, frete grátis, pedido mínimo e horários da loja.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      liveOpenStatus.isOpen ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <span>{liveOpenStatus.statusLabel}</span>
                  <span className="text-gray-400 font-normal">· {liveOpenStatus.detailLabel}</span>
                </div>
              </div>

              {/* Bloco 1: Modalidades, Prazos e Valores */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  Modalidades, prazos e valores
                </h3>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <Row label="Faz delivery?">
                    <RadioGroup
                      value={formData.allowsDelivery}
                      onChange={(v) => setFormData({ ...formData, allowsDelivery: v })}
                    />
                  </Row>
                  <Row label="Permite retirada no balcão?">
                    <RadioGroup
                      value={formData.allowsPickup}
                      onChange={(v) => setFormData({ ...formData, allowsPickup: v })}
                    />
                  </Row>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Pedido mínimo (R$)" hint="0 = sem valor mínimo para finalizar.">
                    <Input
                      type="number"
                      min="0"
                      step="0.50"
                      value={formData.minOrderValue}
                      onChange={(e) =>
                        setFormData({ ...formData, minOrderValue: Math.max(0, parseFloat(e.target.value) || 0) })
                      }
                      className="tabular-nums"
                    />
                  </Field>
                  <Field label="Frete grátis acima de (R$)" hint="0 = desativado. Zera a taxa automaticamente.">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={deliveryRules.freeShippingThreshold}
                      onChange={(e) =>
                        updateDeliveryRules({
                          freeShippingThreshold: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="tabular-nums"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Entrega: tempo mínimo (min)">
                    <Input
                      type="number"
                      min="5"
                      max="240"
                      value={deliveryRules.estimatedTimeMin}
                      onChange={(e) =>
                        updateDeliveryRules({
                          estimatedTimeMin: Math.max(5, parseInt(e.target.value, 10) || 30),
                        })
                      }
                      className="tabular-nums"
                    />
                  </Field>
                  <Field label="Entrega: tempo máximo (min)">
                    <Input
                      type="number"
                      min="5"
                      max="240"
                      value={deliveryRules.estimatedTimeMax}
                      onChange={(e) =>
                        updateDeliveryRules({
                          estimatedTimeMax: Math.max(
                            deliveryRules.estimatedTimeMin,
                            parseInt(e.target.value, 10) || 45
                          ),
                        })
                      }
                      className="tabular-nums"
                    />
                  </Field>
                  <Field label="Retirada no balcão (min)">
                    <Input
                      type="number"
                      min="5"
                      max="180"
                      value={deliveryRules.pickupEstimatedMinutes}
                      onChange={(e) =>
                        updateDeliveryRules({
                          pickupEstimatedMinutes: Math.max(5, parseInt(e.target.value, 10) || 15),
                        })
                      }
                      className="tabular-nums"
                    />
                  </Field>
                </div>
              </div>

              {/* Bloco 2: Regra de Cálculo da Taxa */}
              <div className="space-y-4 pt-5 border-t border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Cálculo da taxa de entrega
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'fixed', label: 'Taxa fixa', desc: 'Valor único para qualquer endereço' },
                      { id: 'neighborhood', label: 'Por bairro', desc: 'Tabela por região ou bairro' },
                      { id: 'distance', label: 'Por distância (km)', desc: 'Faixas de km usando GPS' },
                    ] as { id: DeliveryFeeMode; label: string; desc: string }[]
                  ).map((mode) => {
                    const active = deliveryRules.feeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateDeliveryRules({ feeMode: mode.id })}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 text-gray-900'
                            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <p className="text-sm font-semibold">{mode.label}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">{mode.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <Field
                  label={
                    deliveryRules.feeMode === 'fixed'
                      ? 'Taxa fixa de entrega (R$)'
                      : 'Taxa padrão de fallback (R$)'
                  }
                  hint={
                    deliveryRules.feeMode === 'fixed'
                      ? 'Cobrada em todos os pedidos de entrega (exceto frete grátis).'
                      : 'Usada quando o bairro não estiver listado ou o cliente não informar GPS.'
                  }
                >
                  <Input
                    type="number"
                    min="0"
                    step="0.50"
                    value={deliveryRules.fixedFee}
                    onChange={(e) =>
                      updateDeliveryRules({ fixedFee: Math.max(0, parseFloat(e.target.value) || 0) })
                    }
                    className="tabular-nums max-w-xs"
                  />
                </Field>

                {deliveryRules.feeMode === 'neighborhood' && (
                  <div className="space-y-4 bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <Row label="Aceitar bairros fora da lista (cobrar taxa padrão)?">
                      <RadioGroup
                        value={deliveryRules.allowUnlistedNeighborhood}
                        onChange={(v) => updateDeliveryRules({ allowUnlistedNeighborhood: v })}
                      />
                    </Row>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px_110px_auto] gap-2 items-end pt-2">
                      <Field label="Novo bairro / região">
                        <Input
                          value={newZoneName}
                          onChange={(e) => setNewZoneName(e.target.value)}
                          placeholder="Ex.: Centro"
                        />
                      </Field>
                      <Field label="Taxa (R$)">
                        <Input
                          type="number"
                          min="0"
                          step="0.50"
                          value={newZoneFee}
                          onChange={(e) => setNewZoneFee(e.target.value)}
                          className="tabular-nums"
                        />
                      </Field>
                      <Field label="Prazo (min)">
                        <Input
                          type="number"
                          min="5"
                          placeholder="Opcional"
                          value={newZoneMinutes}
                          onChange={(e) => setNewZoneMinutes(e.target.value)}
                          className="tabular-nums"
                        />
                      </Field>
                      <Button type="button" onClick={handleAddNeighborhoodZone} className="h-[42px]">
                        <Plus className="w-4 h-4" />
                        Adicionar
                      </Button>
                    </div>

                    {deliveryRules.neighborhoods.length === 0 ? (
                      <p className="text-xs text-gray-500 pt-1">
                        Nenhum bairro cadastrado ainda. Adicione bairros acima para aplicar taxas diferenciadas.
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-200 bg-white rounded-xl border border-gray-200 overflow-hidden">
                        {deliveryRules.neighborhoods.map((zone) => (
                          <div
                            key={zone.id}
                            className="px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-gray-900 truncate">{zone.name}</p>
                              <p className="text-[11px] text-gray-500 tabular-nums">
                                {zone.estimatedMinutes ? `~${zone.estimatedMinutes} min` : 'Prazo padrão'}
                                {!zone.active ? ' · Pausado' : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Input
                                type="number"
                                min="0"
                                step="0.50"
                                value={zone.fee}
                                onChange={(e) => {
                                  const nextFee = Math.max(0, parseFloat(e.target.value) || 0);
                                  updateDeliveryRules({
                                    neighborhoods: deliveryRules.neighborhoods.map((z) =>
                                      z.id === zone.id ? { ...z, fee: nextFee } : z
                                    ),
                                  });
                                }}
                                className="w-24 tabular-nums text-right"
                                aria-label={`Taxa para ${zone.name}`}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDeliveryRules({
                                    neighborhoods: deliveryRules.neighborhoods.map((z) =>
                                      z.id === zone.id ? { ...z, active: !z.active } : z
                                    ),
                                  })
                                }
                                className={`px-2.5 h-9 rounded-lg border text-xs font-semibold transition-colors ${
                                  zone.active
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-gray-200 bg-gray-100 text-gray-500'
                                }`}
                              >
                                {zone.active ? 'Ativo' : 'Pausado'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDeliveryRules({
                                    neighborhoods: deliveryRules.neighborhoods.filter((z) => z.id !== zone.id),
                                  })
                                }
                                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                aria-label={`Remover bairro ${zone.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {deliveryRules.feeMode === 'distance' && (
                  <div className="space-y-4 bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                        <Field label="Latitude da loja">
                          <Input
                            type="number"
                            step="0.000001"
                            placeholder="-8.057838"
                            value={deliveryRules.storeLat ?? ''}
                            onChange={(e) =>
                              updateDeliveryRules({
                                storeLat: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="tabular-nums"
                          />
                        </Field>
                        <Field label="Longitude da loja">
                          <Input
                            type="number"
                            step="0.000001"
                            placeholder="-34.882897"
                            value={deliveryRules.storeLng ?? ''}
                            onChange={(e) =>
                              updateDeliveryRules({
                                storeLng: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="tabular-nums"
                          />
                        </Field>
                        <Field label="Raio máximo (km)">
                          <Input
                            type="number"
                            min="1"
                            step="0.5"
                            value={deliveryRules.maxDistanceKm ?? 12}
                            onChange={(e) =>
                              updateDeliveryRules({
                                maxDistanceKm: Math.max(1, parseFloat(e.target.value) || 12),
                              })
                            }
                            className="tabular-nums"
                          />
                        </Field>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleCaptureStoreLocation}
                        disabled={geoLoading}
                        className="h-[42px] shrink-0"
                      >
                        {geoLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Navigation className="w-4 h-4" />
                        )}
                        Usar GPS da loja
                      </Button>
                    </div>

                    {geoNotice && <p className="text-xs text-gray-600">{geoNotice}</p>}

                    <div className="space-y-2 pt-2 border-t border-gray-200">
                      <p className="text-xs font-semibold text-gray-700">Faixas de distância</p>
                      <div className="divide-y divide-gray-200 bg-white rounded-xl border border-gray-200 overflow-hidden">
                        {deliveryRules.distanceTiers.map((tier) => (
                          <div
                            key={tier.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm tabular-nums"
                          >
                            <span className="font-semibold text-gray-800">Até {tier.maxKm} km</span>
                            <div className="flex items-center gap-3">
                              <span className="text-gray-700 font-semibold">
                                R$ {tier.fee.toFixed(2).replace('.', ',')}
                              </span>
                              {tier.estimatedMinutes && (
                                <span className="text-xs text-gray-500">~{tier.estimatedMinutes} min</span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  updateDeliveryRules({
                                    distanceTiers: deliveryRules.distanceTiers.filter((t) => t.id !== tier.id),
                                  })
                                }
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                aria-label={`Remover faixa de ${tier.maxKm} km`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-end pt-2">
                        <Field label="Até (km)">
                          <Input
                            type="number"
                            min="0.5"
                            step="0.5"
                            placeholder="Ex.: 5"
                            value={newTierMaxKm}
                            onChange={(e) => setNewTierMaxKm(e.target.value)}
                            className="tabular-nums"
                          />
                        </Field>
                        <Field label="Taxa (R$)">
                          <Input
                            type="number"
                            min="0"
                            step="0.50"
                            placeholder="Ex.: 8.00"
                            value={newTierFee}
                            onChange={(e) => setNewTierFee(e.target.value)}
                            className="tabular-nums"
                          />
                        </Field>
                        <Field label="Prazo (min)">
                          <Input
                            type="number"
                            min="5"
                            placeholder="Opcional"
                            value={newTierMinutes}
                            onChange={(e) => setNewTierMinutes(e.target.value)}
                            className="tabular-nums"
                          />
                        </Field>
                        <Button type="button" onClick={handleAddDistanceTier} className="h-[42px]">
                          <Plus className="w-4 h-4" />
                          Faixa
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bloco 3: Horários de Funcionamento */}
              <div className="space-y-4 pt-5 border-t border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Horários de funcionamento
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Regime de funcionamento">
                    <Select
                      value={formData.deliveryMode}
                      onChange={(e) =>
                        setFormData({ ...formData, deliveryMode: e.target.value as StoreSettings['deliveryMode'] })
                      }
                    >
                      <option value="daily">Horário por dia da semana</option>
                      <option value="24h">Aberto 24 horas</option>
                      <option value="text">Horário flexível / informativo</option>
                    </Select>
                  </Field>

                  <Field label="Quando a loja estiver fechada">
                    <Select
                      value={deliveryRules.closedBehavior}
                      onChange={(e) =>
                        updateDeliveryRules({ closedBehavior: e.target.value as ClosedStoreBehavior })
                      }
                    >
                      <option value="schedule">Permitir agendar horário</option>
                      <option value="block">Bloquear novos pedidos</option>
                      <option value="allow">Aceitar pedidos normalmente</option>
                    </Select>
                  </Field>
                </div>

                {formData.deliveryMode !== '24h' && deliveryRules.closedBehavior === 'schedule' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <Field label="Intervalo dos horários agendados">
                      <Select
                        value={String(deliveryRules.scheduleSlotIntervalMinutes)}
                        onChange={(e) =>
                          updateDeliveryRules({ scheduleSlotIntervalMinutes: Number(e.target.value) || 30 })
                        }
                      >
                        <option value="15">A cada 15 minutos</option>
                        <option value="30">A cada 30 minutos</option>
                        <option value="45">A cada 45 minutos</option>
                        <option value="60">A cada 60 minutos</option>
                      </Select>
                    </Field>
                    <Field label="Antecedência para agendamento">
                      <Select
                        value={String(deliveryRules.scheduleAdvanceDays)}
                        onChange={(e) =>
                          updateDeliveryRules({ scheduleAdvanceDays: Number(e.target.value) || 3 })
                        }
                      >
                        <option value="1">Apenas hoje</option>
                        <option value="2">Até 2 dias</option>
                        <option value="3">Até 3 dias</option>
                        <option value="5">Até 5 dias</option>
                        <option value="7">Até 7 dias</option>
                      </Select>
                    </Field>
                  </div>
                )}

                {formData.deliveryMode !== '24h' && (
                  <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white">
                    {businessHoursList.map((entry, idx) => (
                      <div
                        key={entry.day}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center justify-between sm:justify-start gap-3 sm:w-44">
                          <span className="text-sm font-semibold text-gray-800">{entry.day}</span>
                          <button
                            type="button"
                            onClick={() => updateBusinessHour(idx, { closed: !entry.closed })}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                              entry.closed
                                ? 'border-gray-200 bg-gray-100 text-gray-500'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {entry.closed ? 'Fechado' : 'Aberto'}
                          </button>
                        </div>

                        {!entry.closed ? (
                          <div className="flex items-center gap-2 tabular-nums">
                            <Input
                              type="time"
                              value={entry.open}
                              onChange={(e) => updateBusinessHour(idx, { open: e.target.value })}
                              className="w-32"
                              aria-label={`Abertura ${entry.day}`}
                            />
                            <span className="text-xs text-gray-400">às</span>
                            <Input
                              type="time"
                              value={entry.close}
                              onChange={(e) => updateBusinessHour(idx, { close: e.target.value })}
                              className="w-32"
                              aria-label={`Fechamento ${entry.day}`}
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Sem atendimento neste dia</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Contato</h2>
              <Field label="WhatsApp" hint="Número que receberá os pedidos.">
                <Input
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="(81) 99431-8802"
                />
              </Field>
              <Field label="E-mail">
                <Input
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Instagram">
                  <Input
                    value={formData.instagramUrl}
                    onChange={(e) => setFormData({ ...formData, instagramUrl: e.target.value })}
                  />
                </Field>
                <Field label="Facebook">
                  <Input
                    value={formData.facebookUrl}
                    onChange={(e) => setFormData({ ...formData, facebookUrl: e.target.value })}
                  />
                </Field>
              </div>
              <h3 className="text-sm font-semibold text-gray-900 pt-4 border-t border-gray-100">Estatísticas</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Google Analytics ID">
                  <Input
                    value={formData.googleAnalyticsId}
                    onChange={(e) => setFormData({ ...formData, googleAnalyticsId: e.target.value })}
                    placeholder="G-XXXXXXXXXX"
                  />
                </Field>
                <Field label="Facebook Pixel ID">
                  <Input
                    value={formData.facebookPixelId}
                    onChange={(e) => setFormData({ ...formData, facebookPixelId: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="HTML adicional">
                <Textarea
                  rows={5}
                  value={formData.additionalHtml}
                  onChange={(e) => setFormData({ ...formData, additionalHtml: e.target.value })}
                  className="font-mono text-xs"
                  placeholder="Scripts personalizados…"
                />
              </Field>
            </div>
          )}

          {activeTab === 'user' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Responsável</h2>
              <Field label="Nome completo">
                <Input
                  value={formData.adminFullName}
                  onChange={(e) => setFormData({ ...formData, adminFullName: e.target.value })}
                />
              </Field>
              <Field label="Data de nascimento">
                <Input
                  type="date"
                  value={formData.adminBirthDate}
                  onChange={(e) => setFormData({ ...formData, adminBirthDate: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Tipo de documento">
                  <Select
                    value={formData.adminDocType}
                    onChange={(e) => setFormData({ ...formData, adminDocType: e.target.value as 'CPF' | 'CNPJ' })}
                  >
                    <option>CPF</option>
                    <option>CNPJ</option>
                  </Select>
                </Field>
                <Field label="Número do documento">
                  <Input
                    value={formData.adminDocNumber}
                    onChange={(e) => setFormData({ ...formData, adminDocNumber: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          )}

          {activeTab === 'app' && (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    Aplicativo (PWA) e Notificações Push
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Instale o aplicativo da loja no seu dispositivo e gerencie alertas de pedidos em tempo real.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ConnectionStatus showStandaloneBadge />
                  <InstallAppButton variant="primary" />
                </div>
              </div>

              <InstallAppBanner />

              <PushNotificationPermission mode="merchant" />
            </div>
          )}

          {activeTab !== 'app' && (
            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end sm:hidden">
              <Button onClick={handleSave} disabled={isSaving} className="w-full">
                {isSaving ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
