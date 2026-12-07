import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Check, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Card, PageHeader, Badge, Button } from '../components/admin/AdminUI';

export const AdminPlan: React.FC = () => {
  const navigate = useNavigate();

  const funcionalidades = [
    { label: 'Limite de produtos', value: '999' },
    { label: 'Pedidos ilimitados', value: 'Incluso' },
    { label: 'Categorias ilimitadas', value: 'Incluso' },
    { label: 'Editor visual e templates', value: 'Incluso' },
    { label: 'Variação e cores de produtos', value: 'Incluso' },
    { label: 'Banners e cupons', value: 'Incluso' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Meu plano"
        description="Acompanhe o status da sua assinatura e os recursos liberados na loja."
        icon={<Star className="w-5 h-5" />}
        actions={
          <Button onClick={() => navigate('/suporte#contato')} className="w-full sm:w-auto">
            Fazer upgrade <ArrowUpRight className="w-4 h-4" />
          </Button>
        }
      />

      <Card className="overflow-hidden mb-6">
        <div className="bg-blue-700 px-5 py-5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">Assinatura vigente</p>
            <h2 className="text-white font-bold text-lg sm:text-xl mt-0.5">Plano Profissional</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" /> Ativo
          </span>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Situação</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-600">Status</span>
                <Badge tone="success">Ativo</Badge>
              </div>
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-600">Renovação</span>
                <span className="text-sm font-bold text-gray-900">Ciclo de 30 dias</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
              Recursos incluídos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {funcionalidades.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-100 bg-white"
                >
                  <span className="text-sm text-gray-700 font-medium inline-flex items-center gap-2 min-w-0">
                    <Check className="w-4 h-4 text-blue-700 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <Badge tone="info">{item.value}</Badge>
                </div>
              ))}
            </div>
          </section>
        </div>
      </Card>

      <Card className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
          Ao migrar de plano, todos os seus produtos, pedidos, personalizações e dias restantes são preservados automaticamente.
        </p>
        <Button variant="secondary" onClick={() => navigate('/suporte#contato')} className="shrink-0 w-full sm:w-auto">
          Falar com comercial
        </Button>
      </Card>
    </div>
  );
};
