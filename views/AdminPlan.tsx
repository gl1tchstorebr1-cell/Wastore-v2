
import React from 'react';
import { useNavigate } from 'react-router-dom';

export const AdminPlan: React.FC = () => {
  const navigate = useNavigate();

  const funcionalidades = [
    { label: 'Limite de produtos:', value: '999' },
    { label: 'Pedidos ilimitados:', value: 'Sim' },
    { label: 'Categorias ilimitadas:', value: 'Sim' },
    { label: 'Marketplace:', value: 'Sim' },
    { label: 'Variação de produtos:', value: 'Sim' },
    { label: 'Banners:', value: 'Sim' },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page Header */}
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-700 rounded-xl flex items-center justify-center text-white text-2xl shadow-lg">
             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Meu plano</h1>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
           <span className="cursor-pointer hover:text-blue-700" onClick={() => navigate('/admin')}>🏠</span>
           <span>/</span>
           <span className="text-gray-600">Meu plano</span>
        </div>
      </header>

      {/* Plan Card */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden mb-12">
        <div className="bg-blue-700 p-6 flex items-center justify-between">
           <h2 className="text-white font-black text-lg uppercase tracking-wider">Plano atual</h2>
           <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        </div>

        <div className="p-8 space-y-12">
           {/* Situacao Section */}
           <section>
              <div className="flex items-center gap-3 mb-6 border-b pb-4">
                 <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.5"><line x1="21" x2="3" y1="6" y2="6"/><line x1="21" x2="3" y1="12" y2="12"/><line x1="21" x2="3" y1="18" y2="18"/></svg>
                 <h3 className="font-black text-sm text-gray-800 uppercase tracking-widest">Situação:</h3>
              </div>
              <div className="space-y-4 px-4">
                 <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-sm font-bold text-gray-400 uppercase tracking-wide">Status:</span>
                    <span className="bg-green-500 text-white text-[10px] font-black uppercase px-4 py-1.5 rounded-full shadow-sm shadow-green-100">Ativo</span>
                 </div>
                 <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-sm font-bold text-gray-400 uppercase tracking-wide">Expiração:</span>
                    <span className="text-gray-600 font-bold text-sm uppercase">30 dias</span>
                 </div>
              </div>
           </section>

           {/* Funcionalidades Section */}
           <section>
              <div className="flex items-center gap-3 mb-6 border-b pb-4">
                 <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.5"><line x1="21" x2="3" y1="6" y2="6"/><line x1="21" x2="3" y1="12" y2="12"/><line x1="21" x2="3" y1="18" y2="18"/></svg>
                 <h3 className="font-black text-sm text-gray-800 uppercase tracking-widest">Funcionalidades:</h3>
              </div>
              <div className="space-y-2 px-4">
                 {funcionalidades.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center py-3 border-b border-gray-50 last:border-0">
                       <span className="text-sm font-bold text-gray-400 uppercase tracking-wide">{item.label}</span>
                       <span className="bg-green-500 text-white text-[10px] font-black uppercase px-4 py-1.5 rounded-lg min-w-[60px] text-center">
                          {item.value}
                       </span>
                    </div>
                 ))}
              </div>
           </section>
        </div>
      </div>

      <div className="flex flex-col items-center gap-6">
         <p className="text-xs text-gray-400 font-medium text-center max-w-lg">
           Ao contratar um novo plano, os dias e funcionalidades contratados nos seus planos atuais serão mantidos.
         </p>
         <button className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-10 py-4 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-3 transition-all active:scale-95 shadow-sm">
            Contratar novo
            <span className="text-xl">+</span>
         </button>
      </div>
    </div>
  );
};
