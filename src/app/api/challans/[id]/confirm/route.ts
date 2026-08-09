import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'WAREHOUSE']);
    if (authError) return authError;

    const user = getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await db.$transaction(async (tx) => {
      const challan = await tx.challan.findUnique({
        where: { id: (await params).id },
        include: { items: true },
      });

      if (!challan) throw new Error('Challan not found');
      if (challan.status !== 'DRAFT') throw new Error('Only DRAFT challans can be confirmed');

      const productIds = challan.items.map(i => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(products.map(p => [p.id, p]));

      const shortStockItems = [];

      for (const item of challan.items) {
        const p = productMap.get(item.productId);
        if (!p) throw new Error(`Product missing for ID ${item.productId}`);

        if (p.currentStock < item.quantity) {
          shortStockItems.push({
            sku: item.skuSnapshot,
            name: item.productNameSnapshot,
            requested: item.quantity,
            available: p.currentStock,
            shortage: item.quantity - p.currentStock,
          });
        }
      }

      if (shortStockItems.length > 0) {
        const err: any = new Error('Insufficient stock');
        err.status = 409;
        err.details = shortStockItems;
        throw err;
      }

      for (const item of challan.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            type: 'OUT',
            reason: `Challan ${challan.challanNumber}`,
            createdById: user.id,
          },
        });
      }

      const updatedChallan = await tx.challan.update({
        where: { id: (await params).id },
        data: { status: 'CONFIRMED' },
      });

      return updatedChallan;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    if (error.status === 409) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: 409 });
    }
    if (error.message === 'Challan not found') {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error.message === 'Only DRAFT challans can be confirmed') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
