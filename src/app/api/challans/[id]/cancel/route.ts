import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES']);
    if (authError) return authError;

    const user = getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await db.$transaction(async (tx) => {
      const challan = await tx.challan.findUnique({
        where: { id: (await params).id },
        include: { items: true },
      });

      if (!challan) throw new Error('Challan not found');
      if (challan.status === 'CANCELLED') throw new Error('Already cancelled');

      if (challan.status === 'CONFIRMED') {
        for (const item of challan.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: { increment: item.quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              quantity: item.quantity,
              type: 'IN',
              reason: `Challan ${challan.challanNumber} cancelled`,
              createdById: user.id,
            },
          });
        }
      }

      const updated = await tx.challan.update({
        where: { id: (await params).id },
        data: { status: 'CANCELLED' },
      });

      return updated;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    if (error.message === 'Challan not found') {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error.message === 'Already cancelled') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
