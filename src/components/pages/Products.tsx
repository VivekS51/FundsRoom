"use client";
import { useState } from 'react';
import Link from 'next/link';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Plus, Search, Eye, Edit, AlertTriangle, Trash2 } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: string;
  currentStock: number;
  minStockAlert: number;
}

export default function Products() {
  const [search, setSearch] = useState('');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const canWrite = user?.role !== 'ACCOUNTS';
  const canDelete = user?.role === 'ADMIN';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', search],
    queryFn: async () => {
      const res = await api.get('/products', { params: { search } });
      return res.data.data;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => {
      console.error(err);
      alert('Failed to delete product');
    }
  });

  const handleDelete = (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    deleteMutation.mutate(id);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end border-b border-[#E5E0D8] pb-4">
        <div>
          <h1 className="text-4xl font-serif text-[#2C3531]">Inventory</h1>
          <p className="text-[#6B7280] font-light mt-1">Manage products and track stock levels.</p>
        </div>
        {canWrite && (
          <Link href="/products/new" className="organic-button inline-flex items-center px-5 py-2.5 text-sm font-medium">
            <Plus className="-ml-1 mr-2 h-4 w-4" />
            Add Product
          </Link>
        )}
      </div>

      <div className="flex space-x-4 mb-4">
        <div className="flex-1 relative max-w-lg">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-[#A64B2A]/70" />
          </div>
          <input
            type="text"
            className="organic-input block w-full pl-11 pr-4 py-2.5 text-sm"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-[#6B7280] font-light italic">Loading inventory...</div>
      ) : (
        <div className="organic-card overflow-hidden">
          <table className="min-w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D8] bg-[#FDFCFB]">
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Product Details</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Unit Price</th>
                <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Stock Status</th>
                <th className="px-6 py-4 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/50">
              {products.map((product: Product) => (
                <tr key={product.id} className={`table-row-organic ${product.currentStock <= product.minStockAlert ? 'bg-[#A64B2A]/5' : ''}`}>
                  <td className="px-6 py-5 whitespace-nowrap">
                    <div className="text-sm font-medium text-[#2C3531]">{product.name}</div>
                    <div className="text-xs text-[#6B7280] mt-1 tracking-wider uppercase">{product.sku}</div>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm text-[#4A5D4E]">{product.category || '—'}</td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm font-medium text-[#2C3531]">₹{product.unitPrice}</td>
                  <td className="px-6 py-5 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`text-sm font-bold ${product.currentStock <= product.minStockAlert ? 'text-[#A64B2A]' : 'text-[#4A5D4E]'}`}>
                        {product.currentStock}
                      </span>
                      {product.currentStock <= product.minStockAlert && (
                        <AlertTriangle className="ml-2 h-4 w-4 text-[#A64B2A]" />
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium space-x-4">
                    <Link href={`/products/${product.id}`} className="text-[#6B7280] hover:text-[#4A5D4E] transition-colors"><Eye className="inline h-4 w-4" /></Link>
                    {canWrite && <Link href={`/products/${product.id}/edit`} className="text-[#6B7280] hover:text-[#A64B2A] transition-colors"><Edit className="inline h-4 w-4" /></Link>}
                    {canDelete && (
                      <button onClick={() => handleDelete(product.id)} className="text-[#6B7280] hover:text-red-500 transition-colors cursor-pointer border-none bg-transparent" disabled={deleteMutation.isPending}>
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && <div className="text-center py-16 text-[#6B7280] font-light">No products found.</div>}
        </div>
      )}
    </div>
  );
}
