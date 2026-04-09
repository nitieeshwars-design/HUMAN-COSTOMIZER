import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { LayoutDashboard, PlusCircle, Shirt, Sparkles, LogOut, Moon, Sun } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useTheme } from './ThemeProvider';

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/wardrobe', label: 'Wardrobe', icon: Shirt },
    { path: '/upload', label: 'Add Item', icon: PlusCircle },
    { path: '/generator', label: 'Outfit Generator', icon: Sparkles },
  ];

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 flex flex-col md:flex-row transition-colors duration-500 selection:bg-indigo-500 selection:text-white">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-white/50 dark:bg-neutral-950/50 backdrop-blur-xl border-r border-neutral-200/50 dark:border-neutral-800/50 flex flex-col transition-colors duration-500 z-20">
        <div className="p-8 flex items-center justify-between">
          <h1 className="text-2xl font-serif font-bold text-neutral-900 dark:text-white flex items-center gap-3 tracking-tight">
            <Shirt className="text-indigo-600 dark:text-indigo-400" size={24} />
            SmartOutfit
          </h1>
          <button 
            onClick={toggleTheme}
            className="p-2.5 rounded-full hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 text-neutral-500 dark:text-neutral-400 transition-all hover:scale-110 active:scale-95"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
        <nav className="flex-1 px-4 py-2 space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-4 px-5 py-3.5 rounded-2xl text-sm font-medium transition-all duration-300 group relative",
                  isActive
                    ? "text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-500/10"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/50 dark:hover:bg-neutral-800/50"
                )}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute left-0 w-1 h-6 bg-indigo-600 dark:bg-indigo-400 rounded-r-full"
                  />
                )}
                <item.icon size={20} className={cn("transition-transform duration-300", isActive ? "scale-110" : "group-hover:scale-110")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-6">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-5 py-3.5 rounded-2xl text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-500/10 transition-all duration-300 group"
          >
            <LogOut size={20} className="group-hover:scale-110 transition-transform duration-300" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-6 md:p-12 lg:p-16 relative">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
