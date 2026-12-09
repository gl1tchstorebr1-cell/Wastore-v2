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
} from 'lucide-react';
import { useAppContext } from '../store';
import { StoreSettings } from '../types';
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

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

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
            <div className="space-y-5 animate-in fade-in duration-300">
              <h2 className="text-base font-semibold text-gray-900 pb-3 border-b border-gray-100">Entrega</h2>
              <Field label="Modo de exibição de horários">
                <Select
                  value={formData.deliveryMode}
                  onChange={(e) => setFormData({ ...formData, deliveryMode: e.target.value as StoreSettings['deliveryMode'] })}
                >
                  <option value="text">Apenas texto</option>
                  <option value="daily">Diário</option>
                  <option value="24h">Aberto 24h</option>
                </Select>
              </Field>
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
