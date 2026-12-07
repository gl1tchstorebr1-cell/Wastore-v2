
import React, { useRef, useState } from 'react';
import { StoreSettings } from '../types';
import { Link, useNavigate } from 'react-router-dom';

interface StoreFooterProps {
  store: StoreSettings;
  onOpenHours: () => void;
}

export const StoreFooter: React.FC<StoreFooterProps> = ({ store, onOpenHours }) => {
  const navigate = useNavigate();
  const [secretClicks, setSecretClicks] = useState(0);
  const secretTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSecretClick = () => {
    const next = secretClicks + 1;
    setSecretClicks(next);
    if (secretTimer.current) clearTimeout(secretTimer.current);
    if (next >= 5) {
      setSecretClicks(0);
      navigate('/admin/login');
      return;
    }
    secretTimer.current = setTimeout(() => setSecretClicks(0), 2000);
  };

  // Pega o dia atual para mostrar no resumo do footer
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long' });
  const capitalizedToday = today.charAt(0).toUpperCase() + today.slice(1);
  const todayHours = store.businessHours.find(h => h.day.toLowerCase() === today.toLowerCase()) || store.businessHours[0];

  return (
    <footer className="bg-white border-t border-gray-100 pt-12 sm:pt-16 pb-10 font-cal mt-12 sm:mt-16">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 sm:gap-12 mb-12 sm:mb-16">
          
          {/* Coluna 1: Links e Segurança */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h4 className="text-xs font-semibold text-gray-900 tracking-wider">Navegação</h4>
              <nav className="flex flex-col gap-2.5">
                <button className="text-left text-sm font-medium text-gray-600 hover:text-blue-700 transition-colors">Página Inicial</button>
                <button className="text-left text-sm font-medium text-gray-600 hover:text-blue-700 transition-colors">Buscar Produtos</button>
                <button className="text-left text-sm font-medium text-gray-600 hover:text-blue-700 transition-colors">Categorias</button>
                <button className="text-left text-sm font-medium text-gray-600 hover:text-blue-700 transition-colors">Filtros Avançados</button>
              </nav>
            </div>
            <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100 w-fit">
               <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-green-100">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
               </div>
               <div>
                  <p className="text-xs font-bold text-gray-900 leading-tight">Site 100% Seguro</p>
                  <p className="text-[11px] font-medium text-gray-500 tracking-wider mt-0.5">Certificado SSL</p>
               </div>
            </div>
          </div>

          {/* Coluna 2: Atendimento */}
          <div className="space-y-8">
            <div className="space-y-5">
              <h4 className="text-xs font-semibold text-gray-900 tracking-wider">Atendimento ao Cliente</h4>
              <div className="space-y-3">
                <a href={`https://wa.me/${store.whatsapp}`} className="flex items-center gap-3 text-sm font-medium text-gray-600 hover:text-green-600 transition-colors group min-h-[40px] min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 group-hover:bg-green-50 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  </div>
                  <span className="break-all">{store.whatsapp}</span>
                </a>
                <a href={`mailto:${store.contactEmail}`} className="flex items-center gap-3 text-sm font-medium text-gray-600 hover:text-blue-700 transition-colors group min-h-[40px] min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 group-hover:bg-blue-50 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  </div>
                  <span className="break-all">{store.contactEmail}</span>
                </a>
                <div className="flex items-center gap-3 text-sm font-medium text-gray-600 group min-h-[40px] min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                  </div>
                  <span className="break-all">{store.subdomain}.lojazap.com</span>
                </div>
              </div>
            </div>
          </div>

          {/* Coluna 3: Horários e Pagamentos */}
          <div className="space-y-8">
            <div className="space-y-5">
              <h4 className="text-xs font-semibold text-gray-900 tracking-wider">Horário de Atendimento</h4>
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-blue-700 shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{capitalizedToday}</p>
                    <p className="text-xs font-medium text-gray-500">{todayHours.closed ? 'Fechado Hoje' : `${todayHours.open} às ${todayHours.close}`}</p>
                  </div>
                </div>
                <button 
                  onClick={onOpenHours}
                  className="w-full py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-all shadow-sm"
                >
                  Ver Todos os Horários
                </button>
              </div>
            </div>

            <div className="space-y-4">
               <h4 className="text-xs font-semibold text-gray-900 tracking-wider">Formas de Pagamento</h4>
               <div className="flex flex-wrap gap-2">
                  <div className="w-12 h-7 bg-white border rounded flex items-center justify-center font-bold text-[10px] text-blue-800 shadow-sm">VISA</div>
                  <div className="w-12 h-7 bg-white border rounded flex items-center justify-center font-bold text-[10px] text-red-600 shadow-sm">MASTER</div>
                  <div className="w-12 h-7 bg-white border rounded flex items-center justify-center font-bold text-[10px] text-blue-400 shadow-sm">ELO</div>
                  <div className="w-12 h-7 bg-white border rounded flex items-center justify-center shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#32BCAD" strokeWidth="3"><path d="M12 2L2 12l10 10 10-10L12 2z"/></svg>
                  </div>
               </div>
            </div>
          </div>

          {/* Coluna 4: Redes Sociais e Logo */}
          <div className="space-y-8 lg:text-right">
             <div className="space-y-5">
                <h4 className="text-xs font-semibold text-gray-900 tracking-wider">Nos Siga Nas Redes</h4>
                <div className="flex lg:justify-end gap-3">
                   <a href={store.instagramUrl} className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 hover:bg-blue-700 hover:text-white transition-all hover:scale-110 border border-gray-100 shadow-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                   </a>
                   <a href={store.facebookUrl} className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 hover:bg-blue-700 hover:text-white transition-all hover:scale-110 border border-gray-100 shadow-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                   </a>
                </div>
             </div>
             
             <div className="pt-8">
                <div className="inline-flex items-center gap-3 grayscale opacity-40 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer">
                  {store.logoUrl ? (
                    <img src={store.logoUrl} alt={store.name} className="w-10 h-10 rounded-xl object-cover" />
                  ) : (
                    <div
                      style={{ backgroundColor: store.primaryColor || '#1D4ED8' }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                    >
                      {(store.name || 'L').trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-900 tracking-tight leading-none">{store.name}</p>
                    <p className="text-[11px] font-medium text-gray-500 tracking-wider mt-1">Qualidade Premium</p>
                  </div>
                </div>
             </div>
          </div>
        </div>

        {/* Legal e Copyright */}
        <div className="pt-10 border-t border-gray-100 flex flex-col items-center gap-6">
           <div className="text-center space-y-2">
              <p className="text-sm font-bold text-gray-900 tracking-tight">{store.name}</p>
              <p className="text-xs font-medium text-gray-500">{store.adminFullName}</p>
              <p className="text-xs font-medium text-gray-400">CNPJ: {store.adminDocNumber}</p>
           </div>
           
           <div className="flex items-center gap-2 text-gray-500 group cursor-pointer hover:text-blue-700 transition-colors max-w-full px-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="shrink-0"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              <p className="text-xs font-medium tracking-wide text-center break-words">{store.address}, {store.number} - {store.neighborhood}, {store.city} - {store.state}</p>
           </div>

           <div className="pt-6 w-full flex flex-col items-center gap-4">
              <div className="h-px bg-gray-100 w-full"></div>
               <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-gray-400 tracking-wide">Loja Feita Com</span>
                  <button
                    onClick={handleSecretClick}
                    className="flex items-center gap-1.5 opacity-50 hover:opacity-100 transition-opacity select-none"
                    aria-label="ZapStore"
                  >
                     <div style={{ backgroundColor: store.primaryColor }} className="w-5 h-5 rounded flex items-center justify-center text-white text-[10px] font-bold">Z</div>
                     <span className="text-xs font-bold text-gray-900 tracking-tight">ZapStore.</span>
                     {secretClicks > 0 && <span className="text-[10px] text-gray-400">{'·'.repeat(secretClicks)}</span>}
                  </button>
               </div>
           </div>
        </div>
      </div>
    </footer>
  );
};
