import React, { useState, useRef } from 'react';
import { MapPin, Clock, Phone, Instagram, Facebook } from 'lucide-react';
import { useAppContext } from '@/store';
import { useNavigate } from 'react-router-dom';

export const StoreFooter: React.FC = () => {
  const { settings } = useAppContext();
  const navigate = useNavigate();
  const [clickCount, setClickCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSecretClick = () => {
    const next = clickCount + 1;
    setClickCount(next);

    if (timerRef.current) clearTimeout(timerRef.current);

    if (next >= 5) {
      setClickCount(0);
      navigate('/login');
      return;
    }

    timerRef.current = setTimeout(() => setClickCount(0), 2000);
  };

  return (
    <footer className="bg-gray-900 text-white py-10">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img 
                src={settings.logoUrl} 
                alt={settings.name}
                className="w-12 h-12 rounded-xl object-contain bg-white/10 p-2"
              />
              <h3 className="font-black text-xl uppercase">{settings.name}</h3>
            </div>
            <p className="text-gray-400 text-sm">{settings.description}</p>
          </div>

          <div>
            <h4 className="font-bold mb-4 uppercase text-sm tracking-wider">Contato</h4>
            <div className="space-y-3 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{settings.openingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>{settings.whatsappNumber}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-4 uppercase text-sm tracking-wider">Redes Sociais</h4>
            <div className="flex gap-3">
              {settings.instagram && (
                <a 
                  href={settings.instagram} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
                >
                  <Instagram className="w-5 h-5" />
                </a>
              )}
              {settings.facebook && (
                <a 
                  href={settings.facebook} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
                >
                  <Facebook className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-6 flex items-center justify-center">
          <button
            onClick={handleSecretClick}
            className="text-gray-500 hover:text-gray-300 text-xs select-none transition-colors"
            style={{ userSelect: 'none' }}
          >
            © {new Date().getFullYear()} {settings.name}. Todos os direitos reservados.
            {clickCount > 0 && (
              <span className="ml-2 opacity-30">{'·'.repeat(clickCount)}</span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
};
