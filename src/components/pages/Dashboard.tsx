"use client";

import { useQuery } from '@tanstack/react-query';
import api from '@/api/axios';
import { Users, Package, FileText, TrendingUp, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';


export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-metrics', isAdmin],
    queryFn: async () => {
      const promises: Promise<any>[] = [
        api.get('/products'),
        api.get('/customers'),
        api.get('/challans')
      ];

      if (isAdmin) {
        promises.push(api.get('/activities'));
      }

      const results = await Promise.all(promises);

      const products = results[0].data.data;
      const customers = results[1].data.data;
      const challans = results[2].data.data;
      const activities = isAdmin && results[3] ? results[3].data.data : [];

      const totalProducts = products.length;
      const lowStockCount = products.filter((p: any) => p.currentStock <= p.minStockAlert).length;
      const activeCustomers = customers.filter((c: any) => c.status === 'ACTIVE').length;
      const confirmedChallans = challans.filter((c: any) => c.status === 'CONFIRMED').length;

      return {
        totalProducts,
        lowStockCount,
        activeCustomers,
        confirmedChallans,
        totalCustomers: customers.length,
        totalChallans: challans.length,
        activities
      };
    }
  });

  if (isLoading) {
    return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading metrics...</div>;
  }

  if (error || !data) {
    return <div className="text-center py-12 text-[#A64B2A] font-medium">Failed to load metrics.</div>;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="border-b border-[#E5E0D8] pb-4">
        <h1 className="text-4xl font-serif text-[#2C3531]">Dashboard Overview</h1>
        <p className="text-[#6B7280] font-light mt-1">Quick insights into your warehouse and sales.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link href="/products" className="organic-card p-6 flex flex-col items-center justify-center hover:scale-[1.02] transition-transform">
          <div className="p-3 bg-[#F7F5F0] rounded-full mb-4">
            <Package className="h-8 w-8 text-[#4A5D4E]" />
          </div>
          <h2 className="text-3xl font-serif text-[#2C3531] mb-1">{data.totalProducts}</h2>
          <p className="text-[#6B7280] font-medium text-sm tracking-wider uppercase">Total Products</p>
        </Link>

        <Link href="/products" className="organic-card p-6 flex flex-col items-center justify-center hover:scale-[1.02] transition-transform">
          <div className="p-3 bg-[#A64B2A]/10 rounded-full mb-4">
            <AlertTriangle className="h-8 w-8 text-[#A64B2A]" />
          </div>
          <h2 className="text-3xl font-serif text-[#A64B2A] mb-1">{data.lowStockCount}</h2>
          <p className="text-[#A64B2A]/80 font-medium text-sm tracking-wider uppercase">Low Stock Alerts</p>
        </Link>

        <Link href="/customers" className="organic-card p-6 flex flex-col items-center justify-center hover:scale-[1.02] transition-transform">
          <div className="p-3 bg-[#F7F5F0] rounded-full mb-4">
            <Users className="h-8 w-8 text-[#4A5D4E]" />
          </div>
          <h2 className="text-3xl font-serif text-[#2C3531] mb-1">{data.totalCustomers}</h2>
          <p className="text-[#6B7280] font-medium text-sm tracking-wider uppercase">Total Customers</p>
        </Link>

        <Link href="/challans" className="organic-card p-6 flex flex-col items-center justify-center hover:scale-[1.02] transition-transform">
          <div className="p-3 bg-[#F7F5F0] rounded-full mb-4">
            <FileText className="h-8 w-8 text-[#4A5D4E]" />
          </div>
          <h2 className="text-3xl font-serif text-[#2C3531] mb-1">{data.totalChallans}</h2>
          <p className="text-[#6B7280] font-medium text-sm tracking-wider uppercase">Sales Challans</p>
        </Link>
      </div>

      {isAdmin ? (
        <div className="organic-card p-8 mt-12 bg-[#FDFCFB]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-serif text-[#2C3531]">Recent Admin Activity</h2>
            <TrendingUp className="text-[#A64B2A] h-6 w-6" />
          </div>
          {data.activities && data.activities.length > 0 ? (
            <ul className="divide-y divide-[#E5E0D8]/50 mt-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {data.activities.map((activity: any) => (
                <li key={activity.id} className="py-3 flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-[#2C3531]">
                      {activity.action} {activity.entity}: <span className="font-normal text-[#6B7280]">{activity.details}</span>
                    </p>
                    <p className="text-xs text-[#A64B2A] mt-0.5">By {activity.user?.name || 'Unknown'}</p>
                  </div>
                  <span className="text-xs text-[#6B7280] whitespace-nowrap ml-4">
                    {new Date(activity.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#6B7280] font-light italic mt-4">
              No recent activity recorded.
            </p>
          )}
        </div>
      ) : (
        <div className="organic-card p-8 mt-12 bg-[#FDFCFB]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-serif text-[#2C3531]">System Status</h2>
            <TrendingUp className="text-[#A64B2A] h-6 w-6" />
          </div>
          <p className="text-[#6B7280] font-light italic">
            Everything is running smoothly. Your inventory and customers are up to date!
          </p>
        </div>
      )}
    </div>
  );
}
