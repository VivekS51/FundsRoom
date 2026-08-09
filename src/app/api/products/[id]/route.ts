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

    const product = await db.product.findUnique({ where: { id: (await params).id } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ data: product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN', 'WAREHOUSE']);
    if (authError) return authError;

    const data = await req.json();
    if (data.sku) {
      const existing = await db.product.findUnique({ where: { sku: data.sku } });
      if (existing && existing.id !== (await params).id) {
        return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });
      }
    }

    const product = await db.product.update({
      where: { id: (await params).id },
      data,
    });
    return NextResponse.json({ data: product });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  try {
    const authError = requireRole(req, ['ADMIN']);
    if (authError) return authError;

    const product = await db.product.findUnique({ where: { id: (await params).id } });
    if (product) {
      await db.product.delete({ where: { id: (await params).id } });
      const user = getUserFromRequest(req);
      if (user) {
        await db.activityLog.create({
          data: {
            action: 'DELETED',
            entity: 'PRODUCT',
            details: `Removed product: ${product.name}`,
            userId: user.id,
          },
        });
      }
    }
    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
