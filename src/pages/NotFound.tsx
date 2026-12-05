import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
    <h1 className="text-6xl font-black text-gray-200 mb-4">404</h1>
    <p className="text-gray-500 mb-8">Página não encontrada</p>
    <Link to="/" className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors">
      Voltar à loja
    </Link>
  </div>
);

export default NotFound;
