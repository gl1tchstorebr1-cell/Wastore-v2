import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Package, FolderOpen, ShoppingCart, 
  Ticket, ImageIcon, Settings, LogOut, Store, Palette, BarChart3, Megaphone, DollarSign
} from 'lucide-react';
import { useAppContext } from '@/store';
import { ThemeToggle } from '@/components/ui/theme-toggle';

const menuItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { path: '/admin/products', icon: Package, label: 'Produtos' },
  { path: '/admin/categories', icon: FolderOpen, label: 'Categorias' },
  { path: '/admin/orders', icon: ShoppingCart, label: 'Pedidos' },
  { path: '/admin/reports', icon: BarChart3, label: 'Relatórios' },
  { path: '/admin/finance', icon: DollarSign, label: 'Financeiro' },
  { path: '/admin/coupons', icon: Ticket, label: 'Cupons' },
  { path: '/admin/banners', icon: Megaphone, label: 'Banners' },
  { path: '/admin/gallery', icon: ImageIcon, label: 'Galeria' },
  { path: '/admin/visual-editor', icon: Palette, label: 'Editor Visual' },
  { path: '/admin/settings', icon: Settings, label: 'Configurações' },
];

export const AdminSidebar: React.FC = () => {
  const { settings, logout } = useAppContext();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-gray-900 text-white flex flex-col z-40">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div 
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: settings.primaryColor }}
          >
            <img src={settings.logoUrl} alt="" className="w-7 h-7 object-contain brightness-0 invert" />
          </div>
          <div>
            <h1 className="font-black text-lg uppercase tracking-tight">{settings.name}</h1>
            <span className="text-xs text-gray-500 uppercase tracking-widest">Admin Pro</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            className={({ isActive }) => `
              flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all
              ${isActive 
                ? 'bg-white text-gray-900' 
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }
            `}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-800 space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs text-gray-400 uppercase tracking-widest">Tema</span>
          <ThemeToggle />
        </div>
        <NavLink
          to="/"
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
        >
          <Store className="w-5 h-5" />
          <span>Ver Loja</span>
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};
