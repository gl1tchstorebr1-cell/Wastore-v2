import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { InstallAppButton } from '../pwa';

interface PublicSiteLayoutProps {
  children: React.ReactNode;
}

export const PublicSiteLayout: React.FC<PublicSiteLayoutProps> = ({ children }) => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isHome = location.pathname === '/';

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navItems = [
    { label: 'Recursos', href: isHome ? '#recursos' : '/#recursos', externalHash: isHome },
    { label: 'Templates', href: isHome ? '#templates' : '/#templates', externalHash: isHome },
    { label: 'Planos', href: isHome ? '#planos' : '/#planos', externalHash: isHome },
    { label: 'Suporte', href: '/suporte', externalHash: false },
    { label: 'Entrar', href: '/admin/login', externalHash: false },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single clean wordmark */}
          <Link
            to="/"
            className="text-xl font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
            style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
          >
            ZapStore<span className="text-blue-700">.</span>
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {navItems.map((item) =>
              item.externalHash ? (
                <a
                  key={item.label}
                  href={item.href}
                  className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-blue-700"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    location.pathname === item.href
                      ? 'text-slate-950 border-blue-700'
                      : 'border-transparent hover:border-blue-700'
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/cadastrar-loja"
              className="hidden sm:inline-flex items-center justify-center h-10 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Criar loja grátis
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              className="md:hidden w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 shadow-lg">
            {navItems.map((item) =>
              item.externalHash ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              )
            )}
            <Link
              to="/cadastrar-loja"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 flex items-center justify-center w-full min-h-[46px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              Criar loja grátis
            </Link>
            <div className="pt-1">
              <InstallAppButton variant="secondary" className="w-full" />
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <Link
              to="/"
              className="text-xl font-extrabold tracking-tight text-slate-950 inline-block"
              style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", sans-serif' }}
            >
              ZapStore<span className="text-blue-700">.</span>
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              Plataforma completa para criar sua loja online multi-nicho, personalizar o visual sem
              código e receber pedidos organizados direto no WhatsApp.
            </p>
            <p className="text-xs text-slate-500">
              Conformidade LGPD (Lei nº 13.709/2018) · Infraestrutura Multi-Tenant isolada
            </p>
            <div className="pt-1">
              <InstallAppButton variant="secondary" />
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold text-slate-900">Plataforma</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <a href={isHome ? '#recursos' : '/#recursos'} className="hover:text-slate-950 transition-colors">
                  Recursos
                </a>
              </li>
              <li>
                <a href={isHome ? '#templates' : '/#templates'} className="hover:text-slate-950 transition-colors">
                  Templates
                </a>
              </li>
              <li>
                <a href={isHome ? '#planos' : '/#planos'} className="hover:text-slate-950 transition-colors">
                  Planos e preços
                </a>
              </li>
              <li>
                <Link to="/cadastrar-loja" className="hover:text-slate-950 transition-colors">
                  Criar minha loja
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold text-slate-900">Atendimento</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/suporte" className="hover:text-slate-950 transition-colors">
                  Central de ajuda
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-slate-950 transition-colors">
                  Acessar painel
                </Link>
              </li>
              <li>
                <Link to="/suporte#contato" className="hover:text-slate-950 transition-colors">
                  Falar com suporte
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold text-slate-900">Legal e Privacidade</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/termos" className="hover:text-slate-950 transition-colors">
                  Termos de Uso
                </Link>
              </li>
              <li>
                <Link to="/privacidade" className="hover:text-slate-950 transition-colors">
                  Política de Privacidade (LGPD)
                </Link>
              </li>
              <li>
                <Link to="/suporte#lgpd" className="hover:text-slate-950 transition-colors">
                  Canal do Encarregado (DPO)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} ZapStore. Todos os direitos reservados.</span>
            <span>Catálogo digital, Editor Visual e Checkout WhatsApp para varejo e delivery.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
