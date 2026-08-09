"use client";
import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

export default function ProductForm() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isEdit = Boolean(id);

  const { data: product, isLoading: isLoadingProduct } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data.data;
    },
    enabled: isEdit,
  });

  const [formData, setFormData] = React.useState({
    name: '',
    sku: '',
    description: '',
    category: '',
    unitPrice: '',
    currentStock: '0',
    minStockAlert: '10',
  });

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        sku: product.sku || '',
        description: product.description || '',
        category: product.category || '',
        unitPrice: product.unitPrice?.toString() || '',
        currentStock: product.currentStock?.toString() || '0',
        minStockAlert: product.minStockAlert?.toString() || '10',
      });
    }
  }, [product]);

  const saveMutation = useMutation({
    mutationFn: (data: typeof formData) => {
      // Destructure out 'description' since it's not in the Prisma schema
      const { description, ...validData } = data;
      
      const payload = {
        ...validData,
        unitPrice: parseFloat(data.unitPrice),
        currentStock: parseInt(data.currentStock, 10),
        minStockAlert: parseInt(data.minStockAlert, 10),
      };

      if (isEdit) {
        return api.patch(`/products/${id}`, payload);
      } else {
        return api.post('/products', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      router.push('/products');
    },
    onError: (err: any) => {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to save product');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  if (user?.role === 'ACCOUNTS') {
    return <div className="p-8 text-center text-red-600">Unauthorized</div>;
  }

  if (isEdit && isLoadingProduct) {
    return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading product...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="border-b border-[#E5E0D8] pb-4 mb-8">
        <h1 className="text-3xl font-serif text-[#2C3531]">{isEdit ? 'Edit Product' : 'Add New Product'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="organic-card p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Product Name *</label>
            <input required type="text" className="organic-input block w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">SKU *</label>
            <input required type="text" className="organic-input block w-full" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Description</label>
            <textarea className="organic-input block w-full" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Category</label>
            <input type="text" className="organic-input block w-full" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Unit Price (₹) *</label>
            <input required type="number" step="0.01" className="organic-input block w-full" value={formData.unitPrice} onChange={e => setFormData({...formData, unitPrice: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Current Stock *</label>
            <input required type="number" className="organic-input block w-full" value={formData.currentStock} onChange={e => setFormData({...formData, currentStock: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Min Stock Alert *</label>
            <input required type="number" className="organic-input block w-full" value={formData.minStockAlert} onChange={e => setFormData({...formData, minStockAlert: e.target.value})} />
          </div>
        </div>

        <div className="flex justify-end space-x-4 pt-6 border-t border-[#E5E0D8]">
          <button type="button" onClick={() => router.push('/products')} className="px-5 py-2.5 text-sm font-medium text-[#6B7280] hover:text-[#2C3531] transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={saveMutation.isPending} className="organic-button px-5 py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed">
            {saveMutation.isPending ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Product')}
          </button>
        </div>
      </form>
    </div>
  );
}
