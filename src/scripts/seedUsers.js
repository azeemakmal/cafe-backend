import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

const seedUsers = async () => {
  const users = [
    {
      username: 'admin',
      email: 'admin@gmail.com',
      password: await hashPassword('admin123'),
      role: 'Manager',
      firstName: 'Admin',
      lastName: 'User',
      isActive: true,
    },
    {
      username: 'john',
      email: 'john@gmail.com',
      password: await hashPassword('john123'),
      role: 'User',
      firstName: 'John',
      lastName: 'Doe',
      isActive: true,
    },
  ];

  for (const userData of users) {
    await prisma.user.upsert({
      where: { username: userData.username },
      update: {
        email: userData.email,
        username: userData.username,
        password: userData.password,
        role: userData.role,
        firstName: userData.firstName,
        lastName: userData.lastName,
        isActive: userData.isActive,
      },
      create: userData,
    });
    console.log(`Seeded user: ${userData.username} (${userData.role})`);
  }
};

const seedMenuItems = async () => {
  const menuItems = [
    {
      referenceNumber: 'FOOD-001',
      name: 'Chicken Burger',
      description: 'Grilled chicken patty with lettuce and sauce',
      price: 6.5,
      isActive: true,
    },
    {
      referenceNumber: 'FOOD-002',
      name: 'Cheese Pizza Slice',
      description: 'Classic cheese pizza with tomato sauce',
      price: 4.0,
      isActive: true,
    },
    {
      referenceNumber: 'FOOD-003',
      name: 'French Fries',
      description: 'Crispy salted fries',
      price: 2.5,
      isActive: true,
    },
    {
      referenceNumber: 'FOOD-004',
      name: 'Fresh Lemonade',
      description: 'Cold fresh lemonade',
      price: 2.0,
      isActive: true,
    },
  ];

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { referenceNumber: item.referenceNumber },
      update: {
        name: item.name,
        description: item.description,
        price: item.price,
        isActive: item.isActive,
      },
      create: item,
    });
    console.log(`Seeded menu item: ${item.referenceNumber} - ${item.name}`);
  }
};

const seedDeals = async () => {
  const dealDefinitions = [
    {
      referenceNumber: 'DEAL-001',
      name: 'Burger Combo',
      description: 'Chicken Burger + French Fries + Fresh Lemonade',
      price: 10.0,
      isActive: true,
      items: [
        { menuReferenceNumber: 'FOOD-001', quantity: 1 },
        { menuReferenceNumber: 'FOOD-003', quantity: 1 },
        { menuReferenceNumber: 'FOOD-004', quantity: 1 },
      ],
    },
    {
      referenceNumber: 'DEAL-002',
      name: 'Pizza Duo',
      description: '2 Cheese Pizza Slices + Fresh Lemonade',
      price: 9.0,
      isActive: true,
      items: [
        { menuReferenceNumber: 'FOOD-002', quantity: 2 },
        { menuReferenceNumber: 'FOOD-004', quantity: 1 },
      ],
    },
  ];

  for (const dealDef of dealDefinitions) {
    const deal = await prisma.deal.upsert({
      where: { referenceNumber: dealDef.referenceNumber },
      update: {
        name: dealDef.name,
        description: dealDef.description,
        price: dealDef.price,
        isActive: dealDef.isActive,
      },
      create: {
        referenceNumber: dealDef.referenceNumber,
        name: dealDef.name,
        description: dealDef.description,
        price: dealDef.price,
        isActive: dealDef.isActive,
      },
    });

    for (const item of dealDef.items) {
      const menuItem = await prisma.menuItem.findUnique({
        where: { referenceNumber: item.menuReferenceNumber },
        select: { id: true, name: true },
      });

      if (!menuItem) {
        throw new Error(
          `Menu item with reference ${item.menuReferenceNumber} not found for deal ${dealDef.referenceNumber}`
        );
      }

      await prisma.dealItem.upsert({
        where: {
          dealId_menuItemId: {
            dealId: deal.id,
            menuItemId: menuItem.id,
          },
        },
        update: { quantity: item.quantity },
        create: {
          dealId: deal.id,
          menuItemId: menuItem.id,
          quantity: item.quantity,
        },
      });
    }

    console.log(`Seeded deal: ${dealDef.referenceNumber} - ${dealDef.name}`);
  }
};

const seedDatabase = async () => {
  try {
    console.log('Starting seed...');

    await seedUsers();
    await seedMenuItems();
    await seedDeals();

    console.log('\nSeed completed.');
    console.log('\nTest credentials:');
    console.log('  Admin (Manager) - Username: admin, Email: admin@gmail.com, Password: admin123');
    console.log('  User           - Username: john,  Email: john@gmail.com,  Password: john123');
    console.log('');
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

seedDatabase();
