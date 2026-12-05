import React, { useMemo, useState } from 'react';
import { useAppContext } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, ShoppingBag, TrendingUp, Clock, Trophy, Calendar } from 'lucide-react';

type Range = '7d' | '30d' | 'all';

const Reports: React.FC = () => {
  const { orders, products, settings } = useAppContext();
  const [range, setRange] = useState<Range>('7d');

  const filtered = useMemo(() => {
    const valid = orders.filter(o => o.status !== 'cancelled');
    if (range === 'all') return valid;
    const days = range === '7d' ? 7 : 30;
    const since = Date.now() - days * 24 * 60 * 60 * 1000;
    return valid.filter(o => new Date(o.createdAt).getTime() >= since);
  }, [orders, range]);

  const stats = useMemo(() => {
    const revenue = filtered.reduce((s, o) => s + o.total, 0);
    const count = filtered.length;
    const avg = count ? revenue / count : 0;
    const itemsSold = filtered.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);
    return { revenue, count, avg, itemsSold };
  }, [filtered]);

  const bestSellers = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    filtered.forEach(o => {
      o.items.forEach(it => {
        const cur = map.get(it.product.id) || { name: it.product.name, qty: 0, revenue: 0 };
        cur.qty += it.quantity;
        cur.revenue += (it.unitPrice ?? it.product.price) * it.quantity;
        map.set(it.product.id, cur);
      });
    });
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [filtered]);

  const byHour = useMemo(() => {
    const arr = Array(24).fill(0);
    filtered.forEach(o => { arr[new Date(o.createdAt).getHours()]++; });
    const max = Math.max(...arr, 1);
    return { arr, max };
  }, [filtered]);

  const byDay = useMemo(() => {
    const days = range === '30d' ? 30 : 7;
    const arr: { label: string; total: number; count: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const dayOrders = filtered.filter(o => {
        const t = new Date(o.createdAt).getTime();
        return t >= d.getTime() && t < next.getTime();
      });
      arr.push({
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        total: dayOrders.reduce((s, o) => s + o.total, 0),
        count: dayOrders.length,
      });
    }
    const max = Math.max(...arr.map(a => a.total), 1);
    return { arr, max };
  }, [filtered, range]);

  const cards = [
    { label: 'Faturamento', value: `R$ ${stats.revenue.toFixed(2)}`, icon: DollarSign, color: 'bg-green-500' },
    { label: 'Pedidos', value: stats.count, icon: ShoppingBag, color: 'bg-blue-500' },
    { label: 'Ticket Médio', value: `R$ ${stats.avg.toFixed(2)}`, icon: TrendingUp, color: 'bg-purple-500' },
    { label: 'Itens vendidos', value: stats.itemsSold, icon: Trophy, color: 'bg-orange-500' },
  ];

  const ranges: { id: Range; label: string }[] = [
    { id: '7d', label: '7 dias' },
    { id: '30d', label: '30 dias' },
    { id: 'all', label: 'Tudo' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Relatórios</h1>
          <p className="text-gray-500">Acompanhe as vendas da {settings.name}</p>
        </div>
        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          {ranges.map(r => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                range === r.id ? 'bg-white shadow text-gray-900' : 'text-gray-500'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((c, i) => (
          <Card key={i} className="border-none shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 font-medium">{c.label}</p>
                  <p className="text-3xl font-black text-gray-900 mt-1">{c.value}</p>
                </div>
                <div className={`${c.color} p-3 rounded-2xl`}>
                  <c.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" /> Vendas por dia
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byDay.arr.every(d => d.count === 0) ? (
              <p className="text-center text-gray-400 py-12">Sem dados no período</p>
            ) : (
              <div className="flex items-end gap-2 h-48">
                {byDay.arr.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                    <div className="text-[10px] font-bold text-gray-700 opacity-0 group-hover:opacity-100 transition">
                      R$ {d.total.toFixed(0)}
                    </div>
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${(d.total / byDay.max) * 100}%`,
                        minHeight: d.total > 0 ? '4px' : '0',
                        backgroundColor: settings.primaryColor,
                      }}
                    />
                    <span className="text-[10px] text-gray-500 rotate-45 sm:rotate-0 origin-left whitespace-nowrap">
                      {d.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5" /> Mais vendidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bestSellers.length === 0 ? (
              <p className="text-center text-gray-400 py-8">Sem vendas ainda</p>
            ) : (
              <div className="space-y-3">
                {bestSellers.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-sm font-black text-gray-700">
                        {i + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.qty} un.</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold tabular-nums" style={{ color: settings.primaryColor }}>
                      R$ {p.revenue.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" /> Horários de pico
          </CardTitle>
        </CardHeader>
        <CardContent>
          {byHour.arr.every(v => v === 0) ? (
            <p className="text-center text-gray-400 py-8">Sem dados no período</p>
          ) : (
            <div className="flex items-end gap-1 h-32">
              {byHour.arr.map((v, h) => (
                <div key={h} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-gray-200"
                    style={{
                      height: `${(v / byHour.max) * 100}%`,
                      minHeight: v > 0 ? '4px' : '0',
                      backgroundColor: v > 0 ? settings.primaryColor : undefined,
                      opacity: v > 0 ? 0.4 + (v / byHour.max) * 0.6 : 1,
                    }}
                  />
                  <span className="text-[9px] text-gray-400">{h}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;
