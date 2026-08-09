"use client";
import { useState } from 'react';
import Link from 'next/link';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Plus, Eye, CheckCircle, Clock, XCircle, Trash2 } from 'lucide-react';

interface Challan {
  id: string;
  challanNumber: string;
  customer: { name: string };
  status: string;
  createdAt: string;
  totalQuantity: number;
}

export default function Challans() {
  const [statusFilter, setStatusFilter] = useState('');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const canWrite = user?.role === 'ADMIN' || user?.role === 'SALES';
  const canDelete = user?.role === 'ADMIN';

  const { data: challans = [], isLoading } = useQuery({
    queryKey: ['challans', statusFilter],
    queryFn: async () => {
      const res = await api.get('/challans', { params: { status: statusFilter } });
      return res.data.data;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/challans/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challans'] });
    },
    onError: (err) => {
      console.error(err);
      alert('Failed to delete challan');
    }
  });

  const handleDelete = (id: string) => {
    if (!window.confirm('Are you sure you want to delete this challan?')) return;
    deleteMutation.mutate(id);
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'DRAFT': return <Clock className="h-4 w-4 text-gray-500" />;
      case 'CONFIRMED': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'DISPATCHED': return <CheckCircle className="h-4 w-4 text-yellow-500" />;
      case 'DELIVERED': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'CANCELLED': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusClass = (status: string) => {
    switch(status) {
      case 'DRAFT': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CONFIRMED': return 'bg-[#4A5D4E]/10 text-[#4A5D4E] border-[#4A5D4E]/20';
      case 'CANCELLED': return 'bg-[#A64B2A]/10 text-[#A64B2A] border-[#A64B2A]/20';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-end border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-4xl font-serif text-[#2C3531]">Delivery Challans</h1>
          <p className="text-[#6B7280] font-light mt-1">Track orders and generate delivery documents.</p>
        </div>
        {canWrite && (
          <Link href="/challans/new" className="organic-button inline-flex items-center px-5 py-2.5 text-sm font-medium">
            <Plus className="-ml-1 mr-2 h-4 w-4" />
            Create Challan
          </Link>
        )}
      </div>

      <div className="flex space-x-4 mb-4">
        <select
          className="organic-input block w-48 pl-4 pr-10 py-2.5 text-sm text-[#4A5D4E]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-[#6B7280] font-light italic">Loading challans...</div>
      ) : (
        <div className="organic-card overflow-hidden">
          <table className="min-w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D8] bg-[#FDFCFB]">
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Challan No.</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Qty</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/50">
              {challans.map((challan: Challan) => (
                <tr key={challan.id} className="table-row-organic">
                  <td className="px-6 py-5 whitespace-nowrap text-sm font-medium text-[#2C3531]">{challan.challanNumber}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#6B7280]">
                    {new Date(challan.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#4A5D4E]">{challan.customer?.name}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#6B7280]">{challan.totalQuantity} items</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm">
                    <span className={`px-3 py-1 inline-flex items-center text-xs leading-5 font-medium rounded-full border ${getStatusClass(challan.status)}`}>
                      <span className="mr-1.5">{getStatusIcon(challan.status)}</span>
                      {challan.status}
                    </span>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium space-x-4">
                    <Link href={`/challans/${challan.id}`} className="text-[#6B7280] hover:text-[#4A5D4E] transition-colors"><Eye className="inline h-4 w-4" /></Link>
                    {canDelete && (
                      <button onClick={() => handleDelete(challan.id)} className="text-[#6B7280] hover:text-red-500 transition-colors cursor-pointer border-none bg-transparent" disabled={deleteMutation.isPending}>
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {challans.length === 0 && <div className="text-center py-16 text-[#6B7280] font-light">No challans found.</div>}
        </div>
      )}
    </div>
  );
}
