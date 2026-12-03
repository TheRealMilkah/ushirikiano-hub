require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('DemoHub2026!', 12);

  // Create or update the demonstration users.
  const schoolUser = await prisma.user.upsert({
    where: { email: 'school.demo@ushirikianohub.test' },
    update: {
      firstName: 'Grace',
      lastName: 'SchoolDemo',
      passwordHash,
      isActive: true,
    },
    create: {
      firstName: 'Grace',
      lastName: 'SchoolDemo',
      email: 'school.demo@ushirikianohub.test',
      passwordHash,
    },
  });

  const businessUser = await prisma.user.upsert({
    where: { email: 'business.demo@ushirikianohub.test' },
    update: {
      firstName: 'David',
      lastName: 'BusinessDemo',
      passwordHash,
      isActive: true,
    },
    create: {
      firstName: 'David',
      lastName: 'BusinessDemo',
      email: 'business.demo@ushirikianohub.test',
      passwordHash,
    },
  });

  // Create or update the demonstration organisations.
  async function getOrganisation(name, data) {
    const existing = await prisma.organisation.findFirst({
      where: { name },
    });

    if (existing) {
      return prisma.organisation.update({
        where: { id: existing.id },
        data,
      });
    }

    return prisma.organisation.create({
      data: { name, ...data },
    });
  }

  const school = await getOrganisation(
    'DEMO - Green Valley Community School',
    {
      type: 'SCHOOL',
      description:
        'Demonstration organisation for showcasing how schools can publish needs and connect with potential partners on Ushirikiano Hub.',
      country: 'Kenya',
      county: 'Nairobi',
      contactEmail: 'school.demo@ushirikianohub.test',
      isDirectoryListed: true,
    },
  );

  const business = await getOrganisation(
    'DEMO - BrightPath Technology Ltd.',
    {
      type: 'COMPANY',
      description:
        'Demonstration organisation showing how businesses can publish offers and partner with organisations through Ushirikiano Hub.',
      country: 'Kenya',
      county: 'Nairobi',
      contactEmail: 'business.demo@ushirikianohub.test',
      isDirectoryListed: true,
    },
  );

  // Give each demo user ownership of their organisation.
  await prisma.organisationMember.upsert({
    where: {
      organisationId_userId: {
        organisationId: school.id,
        userId: schoolUser.id,
      },
    },
    update: { role: 'OWNER' },
    create: {
      organisationId: school.id,
      userId: schoolUser.id,
      role: 'OWNER',
    },
  });

  await prisma.organisationMember.upsert({
    where: {
      organisationId_userId: {
        organisationId: business.id,
        userId: businessUser.id,
      },
    },
    update: { role: 'OWNER' },
    create: {
      organisationId: business.id,
      userId: businessUser.id,
      role: 'OWNER',
    },
  });

  // The school needs 10 computers.
  const needTitle = 'DEMO: 10 computers for digital learning';

  const need = await prisma.need.upsert({
    where: { id: (
      await prisma.need.findFirst({
        where: {
          organisationId: school.id,
          title: needTitle,
        },
        select: { id: true },
      })
    )?.id || '00000000-0000-4000-8000-000000000000' },
    update: {
      description:
        'DEMONSTRATION LISTING: Green Valley Community School is seeking 10 desktop computers to establish a digital learning room for students. This sample listing is for platform demonstration only and is not a real funding or procurement request.',
      category: 'ICT Equipment',
      quantity: 10,
      unit: 'computers',
      status: 'ACTIVE',
      expiresAt: null,
    },
    create: {
      organisationId: school.id,
      title: needTitle,
      description:
        'DEMONSTRATION LISTING: Green Valley Community School is seeking 10 desktop computers to establish a digital learning room for students. This sample listing is for platform demonstration only and is not a real funding or procurement request.',
      category: 'ICT Equipment',
      quantity: 10,
      unit: 'computers',
    },
  });

  // The company offers 10 refurbished computers.
  const offerTitle = 'DEMO: 10 refurbished computers and setup support';

  const existingOffer = await prisma.offer.findFirst({
    where: {
      organisationId: business.id,
      title: offerTitle,
    },
    select: { id: true },
  });

  const offer = existingOffer
    ? await prisma.offer.update({
        where: { id: existingOffer.id },
        data: {
          description:
            'DEMONSTRATION LISTING: BrightPath Technology Ltd. is showcasing an offer of 10 refurbished desktop computers, including basic installation and setup support. This is sample content, not a real commercial commitment.',
          category: 'ICT Equipment',
          quantity: 10,
          unit: 'computers',
          status: 'ACTIVE',
          expiresAt: null,
        },
      })
    : await prisma.offer.create({
        data: {
          organisationId: business.id,
          title: offerTitle,
          description:
            'DEMONSTRATION LISTING: BrightPath Technology Ltd. is showcasing an offer of 10 refurbished desktop computers, including basic installation and setup support. This is sample content, not a real commercial commitment.',
          category: 'ICT Equipment',
          quantity: 10,
          unit: 'computers',
        },
      });

  console.log('\nDemo marketplace data created successfully.');
  console.log('School:', school.name);
  console.log('Business:', business.name);
  console.log('Need:', need.title);
  console.log('Offer:', offer.title);
  console.log('\nDEMO LOGIN DETAILS');
  console.log('School: school.demo@ushirikianohub.test');
  console.log('Business: business.demo@ushirikianohub.test');
  console.log('Password for both: DemoHub2026!');
}

main()
  .catch((error) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
