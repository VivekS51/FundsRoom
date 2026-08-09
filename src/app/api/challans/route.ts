import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']);
    if (authError) return authError;

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status');
    const customerId = searchParams.get('customerId');

    const where: any = {};
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;

    const [challans, total] = await Promise.all([
      db.challan.findMany({
        where,
        include: { customer: { select: { name: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.challan.count({ where }),
    ]);

    return NextResponse.json({ data: challans, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES']);
    if (authError) return authError;

    const user = getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { customerId, items } = await req.json();

    const currentYear = new Date().getFullYear();
    const yearStart = new Date(currentYear, 0, 1);
    const yearEnd = new Date(currentYear + 1, 0, 1);

    const result = await db.$transaction(async (tx) => {
      const lastChallan = await tx.challan.findFirst({
        where: {
          createdAt: { gte: yearStart, lt: yearEnd },
        },
        orderBy: { challanNumber: 'desc' },
      });

      let sequence = 1;
      if (lastChallan) {
        const parts = lastChallan.challanNumber.split('-');
        if (parts.length === 3) {
          sequence = parseInt(parts[2], 10) + 1;
        }
      }
      const challanNumber = `CH-${currentYear}-${sequence.toString().padStart(5, '0')}`;

      const productIds = items.map((i: any) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      if (products.length !== productIds.length) {
        throw new Error('One or more products not found');
      }

      const productMap = new Map(products.map(p => [p.id, p]));
      let totalQuantity = 0;

      const challanItemsData = items.map((item: any) => {
        const p = productMap.get(item.productId)!;
        totalQuantity += item.quantity;
        return {
          productId: p.id,
          productNameSnapshot: p.name,
          skuSnapshot: p.sku,
          unitPriceSnapshot: p.unitPrice,
          quantity: item.quantity,
        };
      });

      const challan = await tx.challan.create({
        data: {
          challanNumber,
          customerId,
          totalQuantity,
          createdById: user.id,
          items: {
            create: challanItemsData,
          },
        },
        include: { items: true },
      });

      await tx.activityLog.create({
        data: {
          action: 'CREATED',
          entity: 'CHALLAN',
          details: `Created new challan: ${challanNumber}`,
          userId: user.id,
        },
      });

      return challan;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    if (error.message === 'One or more products not found') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
