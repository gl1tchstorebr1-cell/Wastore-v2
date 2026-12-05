import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '@/store';

const Login: React.FC = () => {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const { login, settings } = useAppContext();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(user, pass)) {
      navigate('/admin');
    } else {
      alert('Credenciais inválidas!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-[40px] shadow-2xl w-full max-w-md border border-gray-100 animate-in zoom-in-95 duration-300">
        <div className="text-center mb-10">
          <div 
            className="w-20 h-20 rounded-[28px] mx-auto flex items-center justify-center mb-6 shadow-xl"
            style={{ backgroundColor: settings.primaryColor }}
          >
            <img src={settings.logoUrl} className="w-12 h-12 object-contain brightness-0 invert" alt="Logo" />
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tighter text-gray-900">
            {settings.name} <span className="opacity-30">PRO</span>
          </h1>
          <p className="text-gray-400 text-xs mt-2 font-bold uppercase tracking-widest">Painel Administrativo</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-2">
              Usuário
            </label>
            <input 
              required
              type="text" 
              value={user}
              onChange={e => setUser(e.target.value)}
              className="w-full bg-gray-50 border-2 border-transparent rounded-2xl px-6 py-4 outline-none focus:bg-white focus:border-gray-200 transition-all text-sm font-bold"
              style={{ caretColor: settings.primaryColor }}
              placeholder="admin"
            />
          </div>
          
          <div className="space-y-2">
            <label className="block text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-2">
              Senha
            </label>
            <input 
              required
              type="password" 
              value={pass}
              onChange={e => setPass(e.target.value)}
              className="w-full bg-gray-50 border-2 border-transparent rounded-2xl px-6 py-4 outline-none focus:bg-white focus:border-gray-200 transition-all text-sm font-bold"
              style={{ caretColor: settings.primaryColor }}
              placeholder="••••••••"
            />
          </div>
          
          <button 
            type="submit"
            className="w-full text-white py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl transition-all active:scale-95 hover:brightness-110"
            style={{ backgroundColor: settings.primaryColor }}
          >
            Acessar Painel
          </button>
        </form>
        
        <div className="mt-10 text-center">
          <button 
            onClick={() => navigate('/')} 
            className="text-[10px] font-black uppercase text-gray-300 hover:text-gray-600 transition-colors tracking-widest"
          >
            Voltar para a Loja
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
