"use client";

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { LogOut, Users, Package, FileText, LayoutDashboard } from 'lucide-react';
import React, { useEffect } from 'react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, token } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Basic protection - if not in context, wait for context to load. 
    // AuthContext loads from localStorage. If we don't have a token, redirect.
    // However, AuthContext's effect runs after mount, so we might flash unless we check carefully.
    const storedToken = localStorage.getItem('token');
    if (!storedToken && !token) {
      router.replace('/login');
    } else if (user?.role === 'CUSTOMER') {
      router.replace('/store');
    }
  }, [token, user, router]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'Products', path: '/products', icon: Package },
    { name: 'Challans', path: '/challans', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex flex-col font-sans relative">
      <div 
        className="absolute top-0 left-0 w-full h-64 z-0 opacity-40 pointer-events-none"
        style={{ backgroundImage: 'url(/header-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#F7F5F0]"></div>
      </div>

      <nav className="relative z-10 mx-4 sm:mx-6 lg:mx-8 mt-6">
        <div className="organic-card px-6 py-4 flex justify-between items-center bg-white/90 backdrop-blur-md border-b-0 border-[#E5E0D8]">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex-shrink-0 flex items-center">
              <span className="text-2xl font-serif font-bold text-[#A64B2A] italic">FundsRoom</span>
            </Link>
            
            <div className="hidden sm:flex space-x-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.name}
                    href={item.path}
                    className={`${
                      isActive
                        ? 'bg-[#A64B2A] text-white shadow-md shadow-[#A64B2A]/20'
                        : 'text-[#4A5D4E] hover:bg-[#F7F5F0]'
                    } px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center group`}
                  >
                    <Icon className={`mr-2 h-4 w-4 ${isActive ? 'text-white' : 'text-[#4A5D4E] group-hover:text-[#A64B2A]'}`} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden md:flex flex-col text-right">
              <span className="text-sm font-medium text-[#2C3531]">{user?.name}</span>
              <span className="text-xs text-[#A64B2A] font-medium tracking-wide uppercase">{user?.role}</span>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-full text-[#4A5D4E] hover:bg-[#F7F5F0] hover:text-[#A64B2A] transition-colors border border-transparent hover:border-[#E5E0D8]"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto py-8 px-4 sm:px-6 lg:px-8 mt-2">
        {children}
      </main>
    </div>
  );
}
