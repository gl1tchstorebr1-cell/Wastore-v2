import React, { useRef } from 'react';
import { ShoppingCart, Menu } from 'lucide-react';
import { useAppContext } from '@/store';
import { useNavigate } from 'react-router-dom';

interface StoreHeaderProps {
  onCartClick: () => void;
  onMenuClick: () => void;
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({ onCartClick, onMenuClick }) => {
  const { settings, cart } = useAppContext();
  const navigate = useNavigate();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startPress = () => {
    pressTimer.current = setTimeout(() => navigate('/login'), 1500);
  };
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <header 
      className="sticky top-0 z-50 shadow-lg"
      style={{ backgroundColor: settings.primaryColor }}
    >
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <button 
            onClick={onMenuClick}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
          >
            <Menu className="w-6 h-6 text-white" />
          </button>
          
          <div
            className="flex items-center gap-3 cursor-pointer select-none"
            onMouseDown={startPress}
            onMouseUp={cancelPress}
            onMouseLeave={cancelPress}
            onTouchStart={startPress}
            onTouchEnd={cancelPress}
            onTouchCancel={cancelPress}
          >
            <img 
              src={settings.logoUrl} 
              alt={settings.name}
              className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1"
            />
            <div className="text-white">
              <h1 className="font-black text-lg uppercase tracking-tight">{settings.name}</h1>
              <div className="flex items-center gap-1 text-xs opacity-80">
                <span className={`w-2 h-2 rounded-full ${settings.isOpen ? 'bg-green-400' : 'bg-red-400'}`} />
                {settings.isOpen ? 'Aberto agora' : 'Fechado'}
              </div>
            </div>
          </div>

          <button 
            onClick={onCartClick}
            className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
          >
            <ShoppingCart className="w-6 h-6 text-white" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-white text-xs font-bold rounded-full flex items-center justify-center"
                style={{ color: settings.primaryColor }}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
