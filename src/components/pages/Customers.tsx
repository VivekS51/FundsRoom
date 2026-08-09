"use client";
import { useState } from 'react';
import Link from 'next/link';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Plus, Search, Eye, Edit, Trash2 } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  mobile: string;
  customerType: string;
  status: string;
}

export default function Customers() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const canWrite = user?.role === 'ADMIN' || user?.role === 'SALES';
  const canDelete = user?.role === 'ADMIN';

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers', search, status],
    queryFn: async () => {
      const res = await api.get('/customers', { params: { search, status } });
      return res.data.data;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/customers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err) => {
      console.error(err);
      alert('Failed to delete customer');
    }
  });

  const handleDelete = (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer? All their challans will be deleted too.')) return;
    deleteMutation.mutate(id);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-4xl font-serif text-[#2C3531]">Customers</h1>
          <p className="text-[#6B7280] font-light mt-1">Manage your customer relationships and leads.</p>
        </div>
        {canWrite && (
          <Link href="/customers/new" className="organic-button inline-flex items-center px-5 py-2.5 text-sm font-medium">
            <Plus className="-ml-1 mr-2 h-4 w-4" />
            Add Customer
          </Link>
        )}
      </div>

      <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-4">
        <div className="flex-1 relative max-w-lg">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-[#A64B2A]/70" />
          </div>
          <input
            type="text"
            className="organic-input block w-full pl-11 pr-4 py-2.5 text-sm"
            placeholder="Search by name or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="organic-input block w-48 pl-4 pr-10 py-2.5 text-sm text-[#4A5D4E]"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-[#6B7280] font-light italic">Loading customers...</div>
      ) : (
        <div className="organic-card overflow-hidden">
          <table className="min-w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D8] bg-[#FDFCFB]">
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Name</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Mobile</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/50">
              {customers.map((customer: Customer) => (
                <tr key={customer.id} className="table-row-organic">
                  <td className="px-6 py-5 whitespace-nowrap text-sm font-medium text-[#2C3531]">{customer.name}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#6B7280]">{customer.mobile}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#4A5D4E]">{customer.customerType}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-medium rounded-full ${
                      customer.status === 'ACTIVE' ? 'bg-[#4A5D4E]/10 text-[#4A5D4E] border border-[#4A5D4E]/20' : 
                      customer.status === 'LEAD' ? 'bg-blue-100 text-blue-800 border border-blue-200' : 
                      'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}>
                      {customer.status}
                    </span>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium space-x-4">
                    <Link href={`/customers/${customer.id}`} className="text-[#6B7280] hover:text-[#4A5D4E] transition-colors"><Eye className="inline h-4 w-4" /></Link>
                    {canWrite && <Link href={`/customers/${customer.id}/edit`} className="text-[#6B7280] hover:text-[#A64B2A] transition-colors"><Edit className="inline h-4 w-4" /></Link>}
                    {canDelete && (
                      <button onClick={() => handleDelete(customer.id)} className="text-[#6B7280] hover:text-red-500 transition-colors cursor-pointer border-none bg-transparent" disabled={deleteMutation.isPending}>
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {customers.length === 0 && <div className="text-center py-16 text-[#6B7280] font-light">No customers found.</div>}
        </div>
      )}
    </div>
  );
}
