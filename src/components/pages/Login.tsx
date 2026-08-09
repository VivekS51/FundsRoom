"use client";
import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

import api from '@/api/axios';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
      login(response.data.token, response.data.user);
      if (response.data.user.role === 'CUSTOMER') {
        router.push('/store');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F5F0]">
      {/* Left side banner - image */}
      <div className="hidden lg:flex lg:w-2/3 relative overflow-hidden">
        {/* We use a slight organic curve on the right side of the image */}
        <div className="absolute inset-0 z-0">
          <img 
            src="/login-bg.png" 
            alt="Warehouse and Logistics Center" 
            className="w-full h-full object-cover object-center"
          />
          {/* Subtle overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10"></div>
        </div>
        
        <div className="relative z-10 self-end p-16 text-white pb-24">
          <h1 className="font-serif text-5xl md:text-6xl font-medium tracking-tight mb-4">
            Operations Portal
          </h1>
          <p className="text-xl max-w-lg font-light opacity-90 font-serif italic">
            "Streamlining enterprise resources with FundsRoom."
          </p>
          <div className="w-16 h-[1px] bg-[#A64B2A] mt-8"></div>
        </div>
      </div>

      {/* Right side form */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-12 lg:px-16 relative">
        <div className="w-full max-w-md mx-auto">
          
          <div className="mb-10 text-center lg:text-left">
            <h2 className="font-serif text-4xl text-[#2C3531] mb-2">Welcome back</h2>
            <p className="text-[#6B7280] font-light">Please enter your details to sign in.</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#2C3531] mb-1">Email address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-[#A64B2A]/70" />
                  </div>
                  <input
                    name="email"
                    type="email"
                    required
                    className="organic-input block w-full pl-12 pr-4 py-3 text-[#2C3531] placeholder-gray-400"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#2C3531] mb-1">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-[#A64B2A]/70" />
                  </div>
                  <input
                    name="password"
                    type="password"
                    required
                    className="organic-input block w-full pl-12 pr-4 py-3 text-[#2C3531] placeholder-gray-400"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="text-[#A64B2A] text-sm bg-[#A64B2A]/10 p-3 rounded-lg border border-[#A64B2A]/20">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                className="organic-button w-full flex justify-center items-center py-3 px-4 font-medium"
              >
                Sign in
                <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Test Accounts Info */}
          <div className="mt-12 pt-8 border-t border-[#E5E0D8]">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider mb-4 font-semibold text-center lg:text-left">
              Test Accounts
            </p>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm text-[#4A5D4E]">
              <div className="flex items-center"><div className="w-1.5 h-1.5 rounded-full bg-[#A64B2A] mr-2"></div>admin@test.com</div>
              <div className="flex items-center"><div className="w-1.5 h-1.5 rounded-full bg-[#A64B2A] mr-2"></div>sales@test.com</div>
              <div className="flex items-center"><div className="w-1.5 h-1.5 rounded-full bg-[#A64B2A] mr-2"></div>warehouse@test.com</div>
              <div className="flex items-center"><div className="w-1.5 h-1.5 rounded-full bg-[#A64B2A] mr-2"></div>accounts@test.com</div>
              <div className="flex items-center col-span-2 text-indigo-700 font-bold"><div className="w-1.5 h-1.5 rounded-full bg-indigo-700 mr-2"></div>hello@testcustomer.com (Storefront)</div>
              <div className="col-span-2 text-[#6B7280] italic mt-2 text-center lg:text-left">
                Password: password123
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
