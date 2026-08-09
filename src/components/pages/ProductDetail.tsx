"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { ArrowDown, ArrowUp } from 'lucide-react';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [movementForm, setMovementForm] = useState({ quantity: 0, type: 'IN', reason: '' });
  
  const canWrite = user?.role !== 'ACCOUNTS';
  const canMoveStock = user?.role === 'ADMIN' || user?.role === 'WAREHOUSE';

  const { data, isLoading, error } = useQuery({
    queryKey: ['productDetail', id],
    queryFn: async () => {
      const [pRes, mRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/products/${id}/stock-movements`)
      ]);
      return {
        product: pRes.data.data || pRes.data,
        movements: mRes.data.data || mRes.data
      };
    }
  });

  const movementMutation = useMutation({
    mutationFn: (data: typeof movementForm) => api.post(`/products/${id}/stock-movements`, data),
    onSuccess: () => {
      setMovementForm({ quantity: 0, type: 'IN', reason: '' });
      queryClient.invalidateQueries({ queryKey: ['productDetail', id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err: any) => {
      console.error(err);
      alert(err.response?.data?.error || 'Error adding movement');
    }
  });

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (movementForm.quantity <= 0) return;
    movementMutation.mutate(movementForm);
  };

  if (isLoading) return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading product...</div>;
  if (error || !data?.product) return <div className="text-center py-12 text-[#A64B2A] font-medium">Product not found</div>;

  const { product, movements } = data;
  const lowStock = product.currentStock <= product.minStockAlert;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
      <div className="lg:col-span-1 space-y-6">
        <div className="organic-card overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E5E0D8]">
            <h3 className="text-lg leading-6 font-serif text-[#2C3531]">Product Details</h3>
          </div>
          <div>
            <dl className="divide-y divide-[#E5E0D8]/50">
              <div className="bg-[#FDFCFB] px-6 py-4 grid grid-cols-2 gap-4">
                <dt className="text-sm font-medium text-[#6B7280]">Name</dt>
                <dd className="text-sm text-[#2C3531] font-medium">{product.name}</dd>
              </div>
              <div className="px-6 py-4 grid grid-cols-2 gap-4">
                <dt className="text-sm font-medium text-[#6B7280]">SKU</dt>
                <dd className="text-sm text-[#2C3531]">{product.sku}</dd>
              </div>
              <div className="bg-[#FDFCFB] px-6 py-4 grid grid-cols-2 gap-4">
                <dt className="text-sm font-medium text-[#6B7280]">Category</dt>
                <dd className="text-sm text-[#2C3531]">{product.category || '-'}</dd>
              </div>
              <div className="px-6 py-4 grid grid-cols-2 gap-4">
                <dt className="text-sm font-medium text-[#6B7280]">Unit Price</dt>
                <dd className="text-sm text-[#2C3531]">₹{product.unitPrice}</dd>
              </div>
              <div className="bg-[#FDFCFB] px-6 py-4 grid grid-cols-2 gap-4">
                <dt className="text-sm font-medium text-[#6B7280]">Location</dt>
                <dd className="text-sm text-[#2C3531]">{product.location || '-'}</dd>
              </div>
              <div className="px-6 py-6 border-t border-[#E5E0D8] text-center">
                <div className="text-xs text-[#6B7280] uppercase tracking-wide">Current Stock</div>
                <div className={`mt-2 text-4xl font-serif ${lowStock ? 'text-[#A64B2A]' : 'text-[#4A5D4E]'}`}>
                  {product.currentStock}
                </div>
                {lowStock && (
                  <div className="mt-2 text-xs text-[#A64B2A] font-medium">Low stock alert! (Min: {product.minStockAlert})</div>
                )}
              </div>
            </dl>
          </div>
        </div>
        
        {canWrite && (
          <Link href={`/products/${id}/edit`} className="organic-button w-full justify-center inline-flex items-center px-5 py-2.5 text-sm font-medium">
            Edit Product
          </Link>
        )}
      </div>
      
      <div className="lg:col-span-2">
        <div className="organic-card flex flex-col h-full overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E5E0D8] flex justify-between items-center bg-[#FDFCFB]">
            <h3 className="text-lg leading-6 font-serif text-[#2C3531]">Stock Movements</h3>
          </div>
          
          {canMoveStock && (
            <div className="bg-white p-6 border-b border-[#E5E0D8]">
              <form onSubmit={handleAddMovement} className="flex flex-col sm:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Type</label>
                  <select
                    className="organic-input block w-full"
                    value={movementForm.type}
                    onChange={(e) => setMovementForm({...movementForm, type: e.target.value})}
                  >
                    <option value="IN">IN (Add Stock)</option>
                    <option value="OUT">OUT (Remove Stock)</option>
                  </select>
                </div>
                <div className="w-full sm:w-24">
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="organic-input block w-full"
                    value={movementForm.quantity || ''}
                    onChange={(e) => setMovementForm({...movementForm, quantity: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div className="flex-[2] w-full">
                  <label className="block text-xs font-medium text-[#6B7280] mb-1">Reason / Reference</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Received batch #123"
                    className="organic-input block w-full"
                    value={movementForm.reason}
                    onChange={(e) => setMovementForm({...movementForm, reason: e.target.value})}
                  />
                </div>
                <button type="submit" disabled={movementMutation.isPending} className="w-full sm:w-auto organic-button px-5 py-2.5 text-sm font-medium disabled:opacity-50">
                  {movementMutation.isPending ? 'Adding...' : 'Add Movement'}
                </button>
              </form>
            </div>
          )}

          <div className="flex-1 p-0 overflow-auto">
            <table className="min-w-full divide-y divide-[#E5E0D8]/50 text-left">
              <thead className="bg-[#FDFCFB]">
                <tr>
                  <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Qty</th>
                  <th className="px-6 py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/50">
                {movements.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-[#6B7280] font-light">No movements recorded.</td></tr>
                )}
                {movements.map((movement: any) => (
                  <tr key={movement.id} className="table-row-organic">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#6B7280]">
                      {new Date(movement.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {movement.type === 'IN' ? (
                        <span className="inline-flex items-center text-green-600 font-medium"><ArrowUp className="w-4 h-4 mr-1"/> IN</span>
                      ) : (
                        <span className="inline-flex items-center text-red-600 font-medium"><ArrowDown className="w-4 h-4 mr-1"/> OUT</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-[#2C3531]">
                      {movement.quantity}
                    </td>
                    <td className="px-6 py-4 text-sm text-[#6B7280]">
                      {movement.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
