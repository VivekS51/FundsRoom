import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']);
    if (authError) return authError;

    const [totalCustomers, totalProducts, totalChallans, recentChallans, lowStockProducts] = await Promise.all([
      db.customer.count(),
      db.product.count(),
      db.challan.count(),
      db.challan.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { customer: { select: { name: true } } },
      }),
      db.product.findMany({
        where: {
          currentStock: {
            lte: db.product.fields.minStockAlert, // Need raw query or simple fetch and filter for this comparison
          }
        },
        take: 5,
        orderBy: { currentStock: 'asc' },
      }).catch(async () => {
         // Fallback if field reference fails
         const products = await db.product.findMany({ take: 100 });
         return products.filter(p => p.currentStock <= p.minStockAlert).slice(0, 5);
      }),
    ]);

    return NextResponse.json({
      data: {
        metrics: {
          totalCustomers,
          totalProducts,
          totalChallans,
          recentChallans,
          lowStockProducts,
        }
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
