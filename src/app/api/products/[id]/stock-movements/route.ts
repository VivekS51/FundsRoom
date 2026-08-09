import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole, getUserFromRequest } from '@/lib/auth';

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']);
    if (authError) return authError;

    const movements = await db.stockMovement.findMany({
      where: { productId: (await params).id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: movements });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'WAREHOUSE']);
    if (authError) return authError;

    const user = getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { quantity, type, reason } = await req.json();

    const product = await db.product.findUnique({ where: { id: (await params).id } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (type === 'OUT' && product.currentStock < quantity) {
      return NextResponse.json({ error: `Cannot create OUT movement: insufficient stock. Current stock is ${product.currentStock}, requested ${quantity}.` }, { status: 422 });
    }

    const result = await db.$transaction(async (tx) => {
      const movement = await tx.stockMovement.create({
        data: {
          productId: (await params).id,
          quantity,
          type,
          reason,
          createdById: user.id,
        },
      });

      const updatedProduct = await tx.product.update({
        where: { id: (await params).id },
        data: {
          currentStock: type === 'IN' ? { increment: quantity } : { decrement: quantity },
        },
      });

      return { movement, product: updatedProduct };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
