import React from 'react';
import { Package, FolderOpen, ShoppingCart, DollarSign, TrendingUp, Users } from 'lucide-react';
import { useAppContext } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Dashboard: React.FC = () => {
  const { products, categories, orders, settings } = useAppContext();

  const totalRevenue = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const todayOrders = orders.filter(o => {
    const orderDate = new Date(o.createdAt).toDateString();
    return orderDate === new Date().toDateString();
  }).length;

  const stats = [
    { 
      label: 'Produtos', 
      value: products.length, 
      icon: Package, 
      color: 'bg-blue-500',
      description: `${products.filter(p => p.isAvailable).length} disponíveis`
    },
    { 
      label: 'Categorias', 
      value: categories.length, 
      icon: FolderOpen, 
      color: 'bg-purple-500',
      description: 'Ativas'
    },
    { 
      label: 'Pedidos Hoje', 
      value: todayOrders, 
      icon: ShoppingCart, 
      color: 'bg-orange-500',
      description: `${pendingOrders} pendentes`
    },
    { 
      label: 'Faturamento', 
      value: `R$ ${totalRevenue.toFixed(2)}`, 
      icon: DollarSign, 
      color: 'bg-green-500',
      description: 'Total acumulado'
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-gray-900">Dashboard</h1>
        <p className="text-gray-500">Bem-vindo ao painel administrativo da {settings.name}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="border-none shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
                  <p className="text-3xl font-black text-gray-900 mt-1">{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{stat.description}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-2xl`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Produtos em Destaque
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {products.filter(p => p.isFeatured).slice(0, 5).map(product => (
                <div key={product.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <img 
                    src={product.image} 
                    alt={product.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <p className="font-bold text-sm">{product.name}</p>
                    <p className="text-xs text-gray-500">R$ {product.price.toFixed(2)}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    product.isAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {product.isAvailable ? 'Disponível' : 'Indisponível'}
                  </span>
                </div>
              ))}
              {products.filter(p => p.isFeatured).length === 0 && (
                <p className="text-center text-gray-400 py-4">Nenhum produto em destaque</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Últimos Pedidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {orders.slice(0, 5).map(order => (
                <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-bold text-sm">{order.customerName}</p>
                    <p className="text-xs text-gray-500">{order.items.length} item(s)</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm" style={{ color: settings.primaryColor }}>
                      R$ {order.total.toFixed(2)}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      order.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {order.status === 'pending' ? 'Pendente' :
                       order.status === 'confirmed' ? 'Confirmado' :
                       order.status === 'preparing' ? 'Preparando' :
                       order.status === 'delivered' ? 'Entregue' : 'Cancelado'}
                    </span>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <p className="text-center text-gray-400 py-4">Nenhum pedido ainda</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
