"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Plus, Trash2 } from 'lucide-react';

export default function ChallanForm() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState([{ productId: '', quantity: 1, rate: 0 }]);
  const [notes, setNotes] = useState('');

  const { data: { customers = [], products = [] } = {}, isLoading } = useQuery({
    queryKey: ['challan-refs'],
    queryFn: async () => {
      const [cRes, pRes] = await Promise.all([
        api.get('/customers', { params: { limit: 1000, status: 'ACTIVE' } }),
        api.get('/products', { params: { limit: 1000 } })
      ]);
      return { customers: cRes.data.data, products: pRes.data.data };
    }
  });

  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post('/challans', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challans'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
      router.push('/challans');
    },
    onError: (err: any) => {
      console.error(err);
      alert(err.response?.data?.message || 'Error creating challan');
    }
  });

  const handleProductChange = (index: number, productId: string) => {
    const newItems = [...items];
    const product = products.find((p: any) => p.id === productId);
    newItems[index] = { ...newItems[index], productId, rate: product?.unitPrice || 0 };
    setItems(newItems);
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    const newItems = [...items];
    newItems[index].quantity = quantity;
    setItems(newItems);
  };

  const handleRemoveItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) return alert('Please select a customer');
    if (items.length === 0 || items.some(item => !item.productId)) {
      return alert('Please add at least one valid product');
    }
    const payload = {
      customerId,
      notes,
      items: items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
    };
    createMutation.mutate(payload);
  };

  if (user?.role !== 'ADMIN' && user?.role !== 'SALES') {
    return <div className="p-8 text-center text-red-600">Unauthorized</div>;
  }

  if (isLoading) return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading references...</div>;

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="border-b border-[#E5E0D8] pb-4 mb-8">
        <h1 className="text-3xl font-serif text-[#2C3531]">Create Delivery Challan</h1>
      </div>

      <form onSubmit={handleSubmit} className="organic-card p-8 space-y-8">
        <div>
          <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Customer *</label>
          <select required className="organic-input block w-full lg:w-1/2" value={customerId} onChange={e => setCustomerId(e.target.value)}>
            <option value="">Select a customer...</option>
            {customers.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name} ({c.businessName || 'No Business'})</option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-serif text-[#2C3531]">Items</h3>
            <button type="button" onClick={() => setItems([...items, { productId: '', quantity: 1, rate: 0 }])} className="text-[#4A5D4E] hover:text-[#2C3531] text-sm font-medium inline-flex items-center">
              <Plus className="h-4 w-4 mr-1" /> Add Row
            </button>
          </div>
          
          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={index} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-[#FDFCFB] p-4 rounded-lg border border-[#E5E0D8]">
                <div className="flex-1 w-full">
                  <label className="block sm:hidden text-xs font-medium text-[#6B7280] mb-1">Product</label>
                  <select required className="organic-input block w-full" value={item.productId} onChange={(e) => handleProductChange(index, e.target.value)}>
                    <option value="">Select Product...</option>
                    {products.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
                    ))}
                  </select>
                </div>
                <div className="w-full sm:w-32">
                  <label className="block sm:hidden text-xs font-medium text-[#6B7280] mb-1">Quantity</label>
                  <input required type="number" min="1" className="organic-input block w-full" value={item.quantity} onChange={(e) => handleQuantityChange(index, parseInt(e.target.value) || 1)} />
                </div>
                <div className="w-full sm:w-32">
                  <label className="block sm:hidden text-xs font-medium text-[#6B7280] mb-1">Rate</label>
                  <div className="py-2.5 px-3 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-500 text-right">
                    ₹{item.rate}
                  </div>
                </div>
                <div className="w-full sm:w-auto text-right">
                  <button type="button" onClick={() => handleRemoveItem(index)} className="text-[#A64B2A]/70 hover:text-[#A64B2A] p-2" disabled={items.length === 1}>
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Notes</label>
          <textarea rows={3} className="organic-input block w-full" placeholder="Any shipping instructions or terms..." value={notes} onChange={e => setNotes(e.target.value)}></textarea>
        </div>

        <div className="flex justify-end space-x-4 pt-6 border-t border-[#E5E0D8]">
          <button type="button" onClick={() => router.push('/challans')} className="px-5 py-2.5 text-sm font-medium text-[#6B7280] hover:text-[#2C3531] transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={createMutation.isPending} className="organic-button px-5 py-2.5 text-sm font-medium disabled:opacity-50">
            {createMutation.isPending ? 'Creating...' : 'Create Challan'}
          </button>
        </div>
      </form>
    </div>
  );
}
