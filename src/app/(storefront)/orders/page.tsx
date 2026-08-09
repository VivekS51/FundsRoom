"use client";
import { useQuery } from '@tanstack/react-query';
import api from '@/api/axios';
import { FileText, Download } from 'lucide-react';
import Link from 'next/link';

export default function StoreOrdersPage() {
  const { data: challans, isLoading } = useQuery({
    queryKey: ['storefront-orders'],
    queryFn: async () => {
      const res = await api.get('/storefront/orders');
      return res.data.data;
    }
  });

  const downloadInvoice = async (challan: any) => {
    try {
      const { generateInvoicePDF } = await import('@/lib/invoiceGenerator');
      
      const subTotal = challan.items.reduce((sum: number, item: any) => sum + (Number(item.unitPriceSnapshot) * item.quantity), 0);
      const taxAmount = subTotal * 0.10;
      const discount = subTotal * 0.05;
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
    } catch (err) {
      alert('Failed to generate invoice.');
      console.error(err);
    }
  };

  if (isLoading) return <div className="text-center py-12 text-[#6B7280]">Loading your orders...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-serif text-[#2C3531]">My Orders</h1>
        <p className="text-[#6B7280] mt-1">Track your past purchases and download invoices.</p>
      </div>

      <div className="bg-white organic-card overflow-hidden">
        {challans && challans.length > 0 ? (
          <ul className="divide-y divide-[#E5E0D8]">
            {challans.map((challan: any) => (
              <li key={challan.id} className="p-6 hover:bg-[#FDFCFB] transition-colors flex justify-between items-center">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-[#2C3531]">{challan.challanNumber}</h3>
                    <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                      challan.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-800' :
                      challan.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {challan.status === 'DRAFT' ? 'Processing' : challan.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#6B7280]">
                    Placed on {new Date(challan.createdAt).toLocaleDateString()} &middot; {challan.totalQuantity} items
                  </p>
                </div>
                
                <button 
                  onClick={() => downloadInvoice(challan)}
                  className="flex items-center px-4 py-2 text-sm text-[#4A5D4E] hover:bg-[#4A5D4E]/10 rounded-md transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" /> Download PDF
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-12 text-center text-[#6B7280]">
            <FileText className="w-12 h-12 mx-auto text-[#E5E0D8] mb-4" />
            <p>You haven't placed any orders yet.</p>
            <Link href="/store" className="inline-block mt-4 text-[#4A5D4E] hover:underline">
              Start shopping &rarr;
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
