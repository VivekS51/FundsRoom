"use client";
import React, { useState } from 'react';
import { useParams } from 'next/navigation';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

export default function CustomerDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [noteText, setNoteText] = useState('');
  const { user } = useAuth();
  
  const canWrite = user?.role === 'ADMIN' || user?.role === 'SALES';

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const res = await api.get(`/customers/${id}`);
      return res.data;
    }
  });

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await api.post(`/customers/${id}/notes`, { note: noteText });
      setNoteText('');
      queryClient.invalidateQueries({ queryKey: ['customer', id] });
    } catch (err) {
      console.error(err);
      alert('Error adding note');
    }
  };

  if (isLoading) return <div>Loading...</div>;
  if (!customer) return <div>Customer not found</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-100">
          <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
            <div>
              <h3 className="text-lg leading-6 font-medium text-gray-900">Customer Details</h3>
              <p className="mt-1 max-w-2xl text-sm text-gray-500">Personal and business details.</p>
            </div>
            <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${customer.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : customer.status === 'LEAD' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
              {customer.status}
            </span>
          </div>
          <div className="border-t border-gray-200">
            <dl>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Full name</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.name}</dd>
              </div>
              <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Mobile</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.mobile}</dd>
              </div>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Email address</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.email || 'N/A'}</dd>
              </div>
              <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Business Name</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.businessName || 'N/A'}</dd>
              </div>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">GST Number</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.gstNumber || 'N/A'}</dd>
              </div>
              <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Customer Type</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.customerType}</dd>
              </div>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Address</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{customer.address || 'N/A'}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
      
      <div>
        <div className="bg-white shadow sm:rounded-lg border border-gray-100 flex flex-col h-full max-h-[600px]">
          <div className="px-4 py-5 border-b border-gray-200">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Follow-up Notes</h3>
          </div>
          <div className="px-4 py-4 flex-1 overflow-y-auto space-y-4 bg-gray-50">
            {customer.notes?.length === 0 && <p className="text-sm text-gray-500 text-center">No notes yet.</p>}
            {customer.notes?.map((note: any) => (
              <div key={note.id} className="bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                <p className="text-sm text-gray-800">{note.note}</p>
                <p className="text-xs text-gray-400 mt-2">{new Date(note.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
          {canWrite && (
            <div className="p-4 border-t border-gray-200 bg-white">
              <form onSubmit={handleAddNote} className="flex flex-col space-y-2">
                <textarea
                  rows={2}
                  className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                  placeholder="Add a new note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <button type="submit" className="self-end bg-primary border border-transparent rounded-md shadow-sm py-1.5 px-3 inline-flex justify-center text-sm font-medium text-white hover:bg-blue-600 focus:outline-none">
                  Add Note
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
