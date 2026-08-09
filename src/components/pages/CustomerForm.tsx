"use client";
import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

export default function CustomerForm() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isEdit = Boolean(id);

  const { data: customer, isLoading: isLoadingCustomer } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const res = await api.get(`/customers/${id}`);
      return res.data.data || res.data;
    },
    enabled: isEdit,
  });

  const [formData, setFormData] = React.useState({
    name: '',
    mobile: '',
    email: '',
    businessName: '',
    gstNumber: '',
    customerType: 'RETAIL',
    address: '',
    status: 'LEAD',
  });

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        mobile: customer.mobile || '',
        email: customer.email || '',
        businessName: customer.businessName || '',
        gstNumber: customer.gstNumber || '',
        customerType: customer.customerType || 'RETAIL',
        address: customer.address || '',
        status: customer.status || 'LEAD',
      });
    }
  }, [customer]);

  const saveMutation = useMutation({
    mutationFn: (data: typeof formData) => {
      if (isEdit) {
        return api.patch(`/customers/${id}`, data);
      } else {
        return api.post('/customers', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
      router.push('/customers');
    },
    onError: (err: any) => {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to save customer');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  if (user?.role === 'WAREHOUSE' || user?.role === 'ACCOUNTS') {
    return <div className="p-8 text-center text-red-600">Unauthorized</div>;
  }

  if (isEdit && isLoadingCustomer) {
    return <div className="text-center py-12 text-[#6B7280] font-light italic">Loading customer...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="border-b border-[#E5E0D8] pb-4 mb-8">
        <h1 className="text-3xl font-serif text-[#2C3531]">{isEdit ? 'Edit Customer' : 'Add New Customer'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="organic-card p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Name *</label>
            <input required type="text" className="organic-input block w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Mobile *</label>
            <input required type="text" className="organic-input block w-full" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Email</label>
            <input type="email" className="organic-input block w-full" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Business Name</label>
            <input type="text" className="organic-input block w-full" value={formData.businessName} onChange={e => setFormData({...formData, businessName: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">GST Number</label>
            <input type="text" className="organic-input block w-full" value={formData.gstNumber} onChange={e => setFormData({...formData, gstNumber: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Customer Type</label>
            <select className="organic-input block w-full" value={formData.customerType} onChange={e => setFormData({...formData, customerType: e.target.value})}>
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
          </div>
          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Status</label>
              <select className="organic-input block w-full" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                <option value="LEAD">Lead</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          )}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#4A5D4E] mb-2">Address</label>
            <textarea className="organic-input block w-full" rows={3} value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})}></textarea>
          </div>
        </div>

        <div className="flex justify-end space-x-4 pt-6 border-t border-[#E5E0D8]">
          <button type="button" onClick={() => router.push('/customers')} className="px-5 py-2.5 text-sm font-medium text-[#6B7280] hover:text-[#2C3531] transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={saveMutation.isPending} className="organic-button px-5 py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed">
            {saveMutation.isPending ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Customer')}
          </button>
        </div>
      </form>
    </div>
  );
}
