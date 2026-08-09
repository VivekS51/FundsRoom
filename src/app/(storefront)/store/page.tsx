"use client";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/api/axios';
import { ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function StorePage() {
  const router = useRouter();
  const [cart, setCart] = useState<any[]>([]);

  const { data: products, isLoading } = useQuery({
    queryKey: ['storefront-products'],
    queryFn: async () => {
      const res = await api.get('/products');
      return res.data.data;
    }
  });

  const addToCart = (product: any) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { productId: product.id, name: product.name, price: product.unitPrice, quantity: 1 }];
    });
  };

  const checkout = async () => {
    try {
      if (cart.length === 0) return alert('Cart is empty!');
      const res = await api.post('/storefront/checkout', { items: cart });
      alert('Order placed successfully! Challan No: ' + res.data.challanNumber);
      setCart([]);
      router.push('/orders');
    } catch (err: any) {
      alert('Checkout failed: ' + (err.response?.data?.error || err.message));
    }
  };

  if (isLoading) return <div className="text-center py-12 text-[#6B7280]">Loading products...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-serif text-[#2C3531]">Product Catalog</h1>
          <p className="text-[#6B7280] mt-1">Browse our products and add them to your order.</p>
        </div>
        <div className="organic-card px-6 py-3 flex items-center space-x-4 bg-white">
          <div className="flex items-center text-[#2C3531]">
            <ShoppingCart className="w-5 h-5 mr-2" />
            <span className="font-medium">{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
          </div>
          <button 
            onClick={checkout}
            disabled={cart.length === 0}
            className="organic-button px-4 py-2 text-sm disabled:opacity-50"
          >
            Checkout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {products?.map((product: any) => (
          <div key={product.id} className="organic-card p-6 flex flex-col justify-between hover:scale-[1.01] transition-transform bg-white">
            <div>
              <h3 className="text-xl font-medium text-[#2C3531]">{product.name}</h3>
              <p className="text-sm text-[#6B7280] mt-1 line-clamp-2">{product.description}</p>
              <div className="mt-4 flex justify-between items-end">
                <p className="text-2xl font-serif text-[#4A5D4E]">${Number(product.unitPrice).toFixed(2)}</p>
                <p className="text-xs text-[#A64B2A] bg-[#A64B2A]/10 px-2 py-1 rounded">SKU: {product.sku}</p>
              </div>
            </div>
            <button 
              onClick={() => addToCart(product)}
              className="mt-6 w-full py-2 border border-[#4A5D4E] text-[#4A5D4E] hover:bg-[#4A5D4E] hover:text-white rounded-md transition-colors font-medium text-sm"
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
