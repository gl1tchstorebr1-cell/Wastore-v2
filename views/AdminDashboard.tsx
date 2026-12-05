
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, ShoppingBag, Package, FolderOpen, Plus, ArrowRight, Palette, Settings, Ticket } from 'lucide-react';
import { useAppContext } from '../store';
import { OrderStatus } from '../types';
import { Card, PageHeader, Button, Badge } from '../components/admin/AdminUI';

export const AdminDashboard: React.FC = () => {
  const { orders, products, categories, coupons, settings } = useAppContext();
  const navigate = useNavigate();

  const completedOrders = orders.filter(o => o.status === OrderStatus.CONCLUIDO);
  const totalRevenue = completedOrders.reduce((a, b) => a + b.totalValue, 0);
  const newOrdersCount = orders.filter(o => o.status === OrderStatus.NOVO).length;

  const stats = [
    { label: 'Vendas', value: `R$ ${totalRevenue.toFixed(2)}`, icon: DollarSign, tone: 'bg-green-50 text-green-600' },
    { label: 'Pedidos novos', value: newOrdersCount, icon: ShoppingBag, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Produtos', value: products.length, icon: Package, tone: 'bg-purple-50 text-purple-600' },
    { label: 'Categorias', value: categories.length, icon: FolderOpen, tone: 'bg-amber-50 text-amber-600' },
  ];

  const shortcuts = [
    { label: 'Editor visual', icon: Palette, path: '/admin/editor' },
    { label: 'Novo produto', icon: Plus, path: '/admin/products?action=new' },
    { label: 'Cupons', icon: Ticket, path: '/admin/coupons' },
    { label: 'Configurações', icon: Settings, path: '/admin/settings' },
  ];

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-300">
      <PageHeader
        title="Dashboard"
        description={`Bem-vindo de volta à ${settings.name}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label} className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-500">{s.label}</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 tracking-tight truncate">{s.value}</p>
              </div>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${s.tone}`}>
                <s.icon className="w-4 h-4" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Últimos pedidos</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/orders')}>
              Ver todos <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="space-y-1">
            {recentOrders.length === 0 && (
              <p className="text-sm text-gray-400 py-8 text-center">Nenhum pedido ainda.</p>
            )}
            {recentOrders.map(o => (
              <div
                key={o.id}
                onClick={() => navigate('/admin/orders')}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{o.customerName}</p>
                  <p className="text-xs text-gray-500">{o.items.length} item(s) · {new Date(o.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Badge tone={o.status === OrderStatus.CONCLUIDO ? 'success' : o.status === OrderStatus.CANCELADO ? 'danger' : 'info'}>
                    {o.status}
                  </Badge>
                  <p className="text-sm font-bold text-gray-900 tabular-nums">R$ {o.totalValue.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Atalhos</h2>
          <div className="grid grid-cols-2 gap-2">
            {shortcuts.map(s => (
              <button
                key={s.label}
                onClick={() => navigate(s.path)}
                className="flex flex-col items-start gap-2 p-3 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-50 group-hover:bg-white flex items-center justify-center text-gray-700 group-hover:text-blue-700 transition-colors">
                  <s.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-gray-700">{s.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs text-gray-500 mb-2">Cupons ativos</p>
            <p className="text-2xl font-bold text-gray-900">{coupons.filter(c => c.active).length}<span className="text-sm font-medium text-gray-400"> / {coupons.length}</span></p>
          </div>
        </Card>
      </div>
    </div>
  );
};
