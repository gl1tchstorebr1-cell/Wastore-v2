import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppContext } from '@/store';
import { AdminSidebar } from './AdminSidebar';
import { useTheme } from '@/contexts/ThemeContext';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export const AdminLayout: React.FC = () => {
  const { isAuthenticated } = useAppContext();
  const { theme } = useTheme();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-gray-100 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
        <AdminSidebar />
        <div className="fixed top-4 right-6 z-50 flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-full px-3 py-1.5 shadow-md">
          <span className="text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider">Tema</span>
          <ThemeToggle />
        </div>
        <main className="ml-64 p-8 pt-20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

