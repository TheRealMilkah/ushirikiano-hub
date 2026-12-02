const { PrismaClient, OrganisationType, OrganisationVerificationStatus } = require('@prisma/client');

const prisma = new PrismaClient();

const organisations = [
  {
    name: 'World Bank Group',
    type: OrganisationType.MULTILATERAL,
    country: 'United States',
    website: 'https://www.worldbank.org',
    description: 'An international development institution providing financing, knowledge and expertise to support economic development and poverty reduction.',
    sourceUrl: 'https://www.worldbank.org/en/about',
  },
  {
    name: 'United Nations Development Programme',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'United States',
    website: 'https://www.undp.org',
    description: 'The UN development agency working with countries on poverty reduction, inequality, resilience and progress towards the Sustainable Development Goals.',
    sourceUrl: 'https://www.undp.org/about-us-1',
  },
  {
    name: 'United Nations Environment Programme',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'Kenya',
    website: 'https://www.unep.org',
    description: 'The UN body responsible for coordinating environmental activities and supporting global environmental action.',
    sourceUrl: 'https://www.unep.org/en/who-we-are/about-us/faqs',
  },
  {
    name: 'United Nations Children’s Fund (UNICEF)',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'United States',
    website: 'https://www.unicef.org',
    description: 'A UN organisation working to protect children’s rights, support their development and improve their wellbeing.',
    sourceUrl: 'https://www.un.org/en/about-us/un-system',
  },
  {
    name: 'World Food Programme',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'Italy',
    website: 'https://www.wfp.org',
    description: 'The UN organisation providing food assistance and working to address hunger and food insecurity around the world.',
    sourceUrl: 'https://www.adaptation-fund.org/apply-funding/implementing-entities/multilateral-implementing-entities/',
  },
  {
    name: 'World Health Organization',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'Switzerland',
    website: 'https://www.who.int',
    description: 'The UN specialised agency for international public health, working with countries and partners on health systems and global health priorities.',
    sourceUrl: 'https://www.who.int/about/who-we-are/',
  },
  {
    name: 'United Nations High Commissioner for Refugees (UNHCR)',
    type: OrganisationType.DEVELOPMENT_AGENCY,
    country: 'Switzerland',
    website: 'https://www.unhcr.org',
    description: 'The UN Refugee Agency, dedicated to protecting people forced to flee conflict and persecution and supporting solutions for displaced people.',
    sourceUrl: 'https://www.unhcr.org/contact.html',
  },
  {
    name: 'International Fund for Agricultural Development',
    type: OrganisationType.MULTILATERAL,
    country: 'Italy',
    website: 'https://www.ifad.org',
    description: 'An international financial institution focused on rural development, agriculture and improving opportunities for rural communities.',
    sourceUrl: 'https://www.adaptation-fund.org/apply-funding/implementing-entities/multilateral-implementing-entities/',
  },
  {
    name: 'African Development Bank Group',
    type: OrganisationType.MULTILATERAL,
    country: 'Côte d’Ivoire',
    website: 'https://www.afdb.org',
    description: 'A regional multilateral development finance institution supporting economic development and social progress across African countries.',
    sourceUrl: 'https://adf.afdb.org/faq/',
  },
  {
    name: 'Gates Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'United States',
    website: 'https://www.gatesfoundation.org',
    description: 'A philanthropic foundation supporting work in global health, global development and economic opportunity.',
    sourceUrl: 'https://www.gatesfoundation.org/about',
  },
  {
    name: 'Oxfam International',
    type: OrganisationType.NGO,
    country: 'Kenya',
    website: 'https://www.oxfam.org',
    description: 'An international confederation working with partners and communities on poverty, inequality, humanitarian response and social justice.',
    sourceUrl: 'https://www.oxfam.org/en/what-we-do/about/how-we-are-organized',
  },
];

async function main() {
  let created = 0;
  let skipped = 0;

  for (const organisation of organisations) {
    const existing = await prisma.organisation.findFirst({
      where: {
        name: {
          equals: organisation.name,
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      console.log(`SKIPPED: ${organisation.name} (record already exists)`);
      skipped++;
      continue;
    }

    await prisma.organisation.create({
      data: {
        ...organisation,
        isDirectoryListed: true,
        verificationStatus: OrganisationVerificationStatus.UNVERIFIED,
      },
    });

    console.log(`ADDED: ${organisation.name}`);
    created++;
  }

  console.log('\nDirectory seed completed.');
  console.log(`Created: ${created}`);
  console.log(`Skipped: ${skipped}`);
  console.log('Imported records have no memberships and are unclaimed.');
}

main()
  .catch((error) => {
    console.error('Directory seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
