import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding the new Neon Database...');

  // Hash the password 'password123'
  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Create the Admin User
  console.log('Creating Admin user (admin@test.com)...');
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {
      password: hashedPassword,
      role: 'ADMIN'
    },
    create: {
      name: 'System Admin',
      email: 'admin@test.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  });
  console.log(`✅ Admin account created successfully!`);

  // 2. Create the Customer Accessing (Sales) User
  console.log('Creating Sales/Customer Access user (sales@test.com)...');
  const salesUser = await prisma.user.upsert({
    where: { email: 'sales@test.com' },
    update: {
      password: hashedPassword,
      role: 'SALES'
    },
    create: {
      name: 'Sales Rep',
      email: 'sales@test.com',
      password: hashedPassword,
      role: 'SALES'
    }
  });
  console.log(`✅ Sales account created successfully!`);

  // 3. Create a Dummy Customer Record to test with
  console.log('Creating a dummy Customer record...');
  const existingCustomer = await prisma.customer.findFirst({
    where: { email: 'hello@testcustomer.com' }
  });

  if (existingCustomer) {
    await prisma.customer.update({
      where: { id: existingCustomer.id },
      data: { password: hashedPassword }
    });
  } else {
    await prisma.customer.create({
      data: {
        name: 'Test Customer Co.',
        mobile: '9876543210',
        email: 'hello@testcustomer.com',
        password: hashedPassword,
        businessName: 'Test Enterprises Ltd.',
        customerType: 'RETAIL',
        status: 'ACTIVE'
      }
    });
  }
  console.log(`✅ Dummy customer created successfully!`);

  console.log('\nAll test accounts and dummy data restored to the Neon database successfully! 🎉');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
