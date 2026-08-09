import Link from 'next/link';
import { ShoppingCart, LogOut, FileText } from 'lucide-react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token');

  if (!token) {
    redirect('/login');
  }

  let user: any = null;
  try {
    user = jwtDecode(token.value);
    if (user.role !== 'CUSTOMER') {
      redirect('/'); // Redirect staff to the internal dashboard
    }
  } catch (err) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] flex flex-col">
      <header className="bg-[#2C3531] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/store" className="text-xl font-serif font-bold text-[#E5E0D8]">
                B2B Storefront
              </Link>
            </div>
            <nav className="flex items-center space-x-6">
              <Link href="/store" className="text-[#E5E0D8] hover:text-white transition-colors text-sm font-medium">
                Products
              </Link>
              <Link href="/orders" className="flex items-center text-[#E5E0D8] hover:text-white transition-colors text-sm font-medium">
                <FileText className="w-4 h-4 mr-1.5" /> My Orders
              </Link>
              <Link 
                href="/logout"
                className="flex items-center text-[#A64B2A] hover:text-red-400 transition-colors text-sm font-medium ml-4"
              >
                <LogOut className="w-4 h-4 mr-1.5" /> Logout
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">
        {children}
      </main>

      <footer className="bg-white border-t border-[#E5E0D8] py-8 text-center text-sm text-[#6B7280]">
        &copy; {new Date().getFullYear()} B2B Storefront. All rights reserved.
      </footer>
    </div>
  );
}
