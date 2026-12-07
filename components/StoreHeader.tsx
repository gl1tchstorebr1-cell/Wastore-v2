
import React, { useState, useRef, useEffect } from 'react';
import { StoreSettings } from '../types';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../store';

interface StoreHeaderProps {
  store: StoreSettings;
  cartCount: number;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onOpenFilters: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onSelectCategory: (cat: string) => void;
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  store,
  cartCount,
  onOpenCart,
  onOpenFilters,
  searchQuery,
  setSearchQuery,
  onSelectCategory
}) => {
  const { categories } = useAppContext();
  const navigate = useNavigate();
  const [isCatMenuOpen, setIsCatMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Trava scroll e fecha com Escape quando o drawer está aberto
  useEffect(() => {
    if (!isMobileMenuOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen]);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="bg-white sticky top-0 z-40 shadow-sm font-cal">
      {/* 1. TOP BAR (desktop apenas) */}
      <div style={{ backgroundColor: store.primaryColor }} className="hidden md:block">
        <div className="max-w-7xl mx-auto px-4 py-2 flex justify-between items-center text-white text-xs font-medium">
          <div className="flex gap-5">
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Pedido Mínimo: R$ {store.minOrderValue.toFixed(2)}
            </span>
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Bem-Vindo
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            Estabelecimento Aberto
          </div>
        </div>
      </div>

      {/* Top bar simplificada no mobile */}
      <div style={{ backgroundColor: store.primaryColor }} className="md:hidden">
        <div className="px-4 py-1.5 flex justify-between items-center text-white text-[11px] font-semibold">
          <span>Pedido Mín. R$ {store.minOrderValue.toFixed(2)}</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
            Aberto
          </span>
        </div>
      </div>

      {/* 2. MIDDLE BAR */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-5 flex items-center justify-between gap-2 sm:gap-8">
          <Link to="/" onClick={() => onSelectCategory('Tudo')} className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-none">
            {store.logoUrl ? (
              <img src={store.logoUrl} alt={store.name} className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0" />
            ) : (
              <div
                style={{ backgroundColor: store.primaryColor || '#1D4ED8' }}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0"
              >
                {(store.name || 'L').trim().charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-base sm:text-xl font-bold text-gray-900 tracking-tight truncate">
              {store.name}<span style={{ color: store.primaryColor }}>.</span>
            </span>
          </Link>

          {/* Busca desktop */}
          <div className="hidden md:flex flex-1 max-w-xl relative items-center gap-2 group">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="O que você está procurando?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 rounded-lg px-5 py-2.5 pr-10 text-sm outline-none border border-gray-100 focus:border-gray-200 focus:bg-white focus:shadow-inner transition-all font-medium"
              />
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="absolute right-4 top-3 text-gray-400 pointer-events-none"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <button
              onClick={onOpenFilters}
              className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg text-gray-400 hover:text-blue-700 hover:border-blue-200 hover:bg-white transition-all shadow-sm flex items-center justify-center shrink-0"
              title="Filtros"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>
            </button>
          </div>

          {/* Ações */}
          <div className="flex items-center gap-0.5 sm:gap-4 shrink-0">
            {/* Botão de busca mobile */}
            <button
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl text-gray-700 hover:bg-gray-50 hover:text-gray-900"
              aria-label="Buscar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </button>

            {/* Carrinho */}
            <button onClick={onOpenCart} aria-label="Abrir sacola" className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-2.5 text-gray-700 group hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-colors px-2">
              <span className="hidden lg:inline text-xs font-semibold">Minha Sacola</span>
              <div className="relative">
                <svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={store.primaryColor} strokeWidth="2.5"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-gray-900 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm tabular-nums">{cartCount}</span>
                )}
              </div>
            </button>

            {/* Hamburger mobile */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden w-11 h-11 flex items-center justify-center rounded-xl text-gray-700 hover:bg-gray-50 hover:text-gray-900"
              aria-label="Menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        {/* Busca mobile expansível */}
        {isMobileSearchOpen && (
          <div className="md:hidden px-3 pb-3 flex items-center gap-2 animate-in slide-in-from-top-2 duration-200">
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                autoFocus
                placeholder="Buscar produtos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] bg-gray-50 rounded-xl px-4 py-2.5 pr-10 text-base sm:text-sm outline-none border border-gray-200 focus:border-gray-300 focus:bg-white transition-all font-medium"
              />
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <button
              onClick={onOpenFilters}
              className="w-11 h-11 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 flex items-center justify-center shrink-0"
              aria-label="Filtros"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/></svg>
            </button>
          </div>
        )}
      </div>

      {/* 3. NAV BAR (desktop apenas) */}
      <div className="hidden lg:block bg-white border-b border-gray-100 shadow-sm relative">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-12">
          <nav className="flex items-center h-full">
            <Link to="/" onClick={() => onSelectCategory('Tudo')} className="px-5 h-full flex items-center bg-gray-50 text-xs font-semibold text-gray-900 border-x border-gray-100 transition-colors">Início</Link>

            <div className="h-full relative" ref={menuRef}>
              <button
                onClick={() => setIsCatMenuOpen(!isCatMenuOpen)}
                className={`px-5 h-full flex items-center text-xs font-semibold tracking-wide transition-all border-r border-gray-100 gap-1.5 ${isCatMenuOpen ? 'bg-gray-50 text-gray-900' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
              >
                Categorias
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className={`transition-transform duration-200 ${isCatMenuOpen ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6"/></svg>
              </button>

              {isCatMenuOpen && (
                <div className="absolute left-0 top-full w-56 bg-white shadow-2xl rounded-b-xl border border-gray-100 py-2 animate-in slide-in-from-top-2 duration-200">
                  <button
                    onClick={() => { onSelectCategory('Tudo'); setIsCatMenuOpen(false); }}
                    className="w-full text-left px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                  >
                    Todos os Produtos
                  </button>
                  <div className="h-px bg-gray-50 my-1"></div>
                  {categories.filter(c => c.active).map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => { onSelectCategory(cat.name); setIsCatMenuOpen(false); }}
                      className="w-full text-left px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-700"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button className="px-5 h-full flex items-center text-xs font-semibold tracking-wide text-gray-600 hover:text-gray-900 hover:bg-gray-50 border-r border-gray-100 transition-all">Ofertas</button>
            <button className="px-5 h-full flex items-center text-xs font-semibold tracking-wide text-gray-600 hover:text-gray-900 hover:bg-gray-50 border-r border-gray-100 transition-all">Fale Conosco</button>
          </nav>
          <div className="flex gap-4 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="cursor-pointer hover:text-gray-900 transition-colors"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="cursor-pointer hover:text-gray-900 transition-colors"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="cursor-pointer hover:text-gray-900 transition-colors"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
          </div>
        </div>
      </div>

      {/* DRAWER MOBILE */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[60] animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-black/60" onClick={closeMobileMenu}></div>
          <aside className="absolute right-0 top-0 h-full w-[82%] max-w-sm bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                {store.logoUrl ? (
                  <img src={store.logoUrl} alt={store.name} className="w-9 h-9 rounded-xl object-cover" />
                ) : (
                  <div
                    style={{ backgroundColor: store.primaryColor || '#1D4ED8' }}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                  >
                    {(store.name || 'L').trim().charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-base font-bold text-gray-900 tracking-tight">
                  {store.name}<span style={{ color: store.primaryColor }}>.</span>
                </span>
              </div>
              <button
                onClick={closeMobileMenu}
                className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-500 shrink-0"
                aria-label="Fechar"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
              <button
                onClick={() => { onSelectCategory('Tudo'); closeMobileMenu(); }}
                className="w-full text-left px-6 py-4 text-sm font-semibold text-gray-900 hover:bg-gray-50 border-b border-gray-50"
              >
                Início
              </button>
              <div className="px-6 pt-5 pb-2 text-xs font-semibold tracking-wider text-gray-400">Categorias</div>
              {categories.filter(c => c.active).map(cat => (
                <button
                  key={cat.id}
                  onClick={() => { onSelectCategory(cat.name); closeMobileMenu(); }}
                  className="w-full text-left px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {cat.name}
                </button>
              ))}
              <div className="h-px bg-gray-100 my-3"></div>
              <button className="w-full text-left px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">Ofertas</button>
              <button className="w-full text-left px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">Fale Conosco</button>
              <button
                onClick={() => { onOpenFilters(); closeMobileMenu(); }}
                className="w-full text-left px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Filtrar Preço
              </button>
            </div>

            <div className="border-t border-gray-100 p-5 space-y-2">
              <a
                href={`https://wa.me/${store.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 bg-green-500 text-white rounded-xl text-xs font-bold tracking-wider"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                Falar no WhatsApp
              </a>
              <p className="text-xs text-center text-gray-500 font-medium pt-2">
                Pedido Mín. R$ {store.minOrderValue.toFixed(2)}
              </p>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
};
