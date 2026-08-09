"use client";
import { useState } from 'react';
import { useParams } from 'next/navigation';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Check, XCircle } from 'lucide-react';

export default function ChallanDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [shortageDetails, setShortageDetails] = useState<any[]>([]);
  const { user } = useAuth();
  
  const canConfirm = user?.role === 'ADMIN' || user?.role === 'SALES' || user?.role === 'WAREHOUSE';
  const canCancel = user?.role === 'ADMIN' || user?.role === 'SALES';

  const { data: challan, isLoading, error } = useQuery({
    queryKey: ['challan', id],
    queryFn: async () => {
      const res = await api.get(`/challans/${id}`);
      return res.data.data || res.data;
    }
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.patch(`/challans/${id}/confirm`),
    onSuccess: () => {
      setShortageDetails([]);
      queryClient.invalidateQueries({ queryKey: ['challan', id] });
      queryClient.invalidateQueries({ queryKey: ['challans'] });
    },
    onError: (err: any) => {
      console.error(err);
      if (err.response?.data?.details) {
        setShortageDetails(err.response.data.details);
      } else {
        alert(err.response?.data?.error || 'Error confirming challan');
      }
    }
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.patch(`/challans/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challan', id] });
      queryClient.invalidateQueries({ queryKey: ['challans'] });
    },
    onError: (err: any) => {
      console.error(err);
      alert(err.response?.data?.error || 'Error cancelling challan');
    }
  });

  const handleConfirm = () => {
    if (!window.confirm('Are you sure you want to confirm this challan? This will deduct stock.')) return;
    confirmMutation.mutate();
  };

  const handleCancel = () => {
    if (!window.confirm('Are you sure you want to cancel this challan? Stock will be reverted if already confirmed.')) return;
    cancelMutation.mutate();
  };

  if (isLoading) return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading challan...</div>;
  if (error || !challan) return <div className="text-center py-12 text-[#A64B2A] font-medium">Challan not found</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      {(confirmMutation.isError || cancelMutation.isError) && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-red-700 font-medium">Action failed.</p>
              {shortageDetails.length > 0 && (
                <div className="mt-2 text-sm text-red-700">
                  <p className="font-semibold mb-1">Shortage Details:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {shortageDetails.map((item: any, idx: number) => (
                      <li key={idx}>
                        {item.name} ({item.sku}) — Requested: {item.requested}, Available: {item.available}, Shortage: {item.shortage}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="organic-card overflow-hidden">
        <div className="px-6 py-5 flex justify-between items-center border-b border-[#E5E0D8]">
          <div>
            <h3 className="text-xl font-serif text-[#2C3531]">Challan {challan.challanNumber}</h3>
            <p className="mt-1 max-w-2xl text-sm text-[#6B7280]">Created on {new Date(challan.createdAt).toLocaleString()}</p>
          </div>
          <div className="flex items-center space-x-4">
            <span className={`px-3 py-1 inline-flex text-sm leading-5 font-medium rounded-full ${
              challan.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-800' :
              challan.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
              'bg-red-100 text-red-800'
            }`}>
              {challan.status}
            </span>
            
            <button 
              onClick={() => {
                import('@/lib/invoiceGenerator').then(({ generateInvoicePDF }) => {
                  const subTotal = challan.items.reduce((sum: number, item: any) => sum + (Number(item.unitPriceSnapshot) * item.quantity), 0);
                  const taxAmount = subTotal * 0.10; // 10% tax
                  const discount = subTotal * 0.05;  // 5% discount
                  const grandTotal = subTotal + taxAmount - discount;
                  
                  const invoiceData = {
                    customerName: challan.customer?.name,
                    companyName: challan.customer?.businessName || 'N/A',
                    mobile: challan.customer?.mobile,
                    invoiceNumber: challan.challanNumber,
                    items: challan.items.map((item: any) => ({
                      name: item.productNameSnapshot,
                      description: item.skuSnapshot,
                      price: Number(item.unitPriceSnapshot),
                      quantity: item.quantity
                    })),
                    subTotal,
                    taxAmount,
                    discount,
                    grandTotal
                  };
                  generateInvoicePDF(invoiceData);
                });
              }}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              Download Invoice
            </button>

            {challan.status === 'DRAFT' && canConfirm && (
              <button onClick={handleConfirm} disabled={confirmMutation.isPending} className="organic-button inline-flex items-center px-4 py-2 text-xs font-medium disabled:opacity-50">
                <Check className="mr-1.5 h-4 w-4" /> {confirmMutation.isPending ? 'Confirming...' : 'Confirm'}
              </button>
            )}
            
            {challan.status !== 'CANCELLED' && canCancel && (
              <button onClick={handleCancel} disabled={cancelMutation.isPending} className="inline-flex items-center px-4 py-2 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors">
                <XCircle className="mr-1.5 h-4 w-4" /> {cancelMutation.isPending ? 'Cancelling...' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
        
        <div className="border-t border-[#E5E0D8]">
          <dl className="divide-y divide-[#E5E0D8]/50">
            <div className="bg-[#FDFCFB] px-6 py-5 grid grid-cols-3 gap-4">
              <dt className="text-sm font-medium text-[#6B7280]">Customer</dt>
              <dd className="mt-1 text-sm text-[#2C3531] font-medium col-span-2">{challan.customer?.name} ({challan.customer?.mobile})</dd>
            </div>
            <div className="bg-white px-6 py-5 grid grid-cols-3 gap-4">
              <dt className="text-sm font-medium text-[#6B7280]">Total Items</dt>
              <dd className="mt-1 text-sm text-[#2C3531] font-medium col-span-2">{challan.totalQuantity}</dd>
            </div>
          </dl>
        </div>
        
        <div className="px-6 py-5 border-t border-[#E5E0D8]">
          <h4 className="text-md font-serif text-[#2C3531] mb-4">Line Items</h4>
          <table className="min-w-full divide-y divide-[#E5E0D8]/50 border border-[#E5E0D8] rounded-md overflow-hidden">
            <thead className="bg-[#FDFCFB]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#6B7280] uppercase tracking-wider">SKU</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Unit Price</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-[#6B7280] uppercase tracking-wider">Total</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-[#E5E0D8]/50">
              {challan.items?.map((item: any) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#2C3531]">{item.productNameSnapshot}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#6B7280]">{item.skuSnapshot}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#2C3531] text-right">₹{item.unitPriceSnapshot}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#2C3531] text-right font-semibold">{item.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#2C3531] text-right">₹{(item.unitPriceSnapshot * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#FDFCFB]">
              <tr>
                <td colSpan={3} className="px-6 py-4 text-right text-sm font-bold text-[#2C3531]">Grand Total</td>
                <td className="px-6 py-4 text-right text-sm font-bold text-[#2C3531]">{challan.totalQuantity}</td>
                <td className="px-6 py-4 text-right text-sm font-bold text-[#4A5D4E]">
                  ₹{challan.items?.reduce((sum: number, item: any) => sum + (item.unitPriceSnapshot * item.quantity), 0).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
