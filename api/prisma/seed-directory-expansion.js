const {
  PrismaClient,
  OrganisationType,
  OrganisationVerificationStatus,
} = require('@prisma/client');

const prisma = new PrismaClient();

const organisations = [
  // INTERNATIONAL NGOS
  {
    name: 'ActionAid International',
    type: OrganisationType.NGO,
    country: 'South Africa',
    website: 'https://actionaid.org',
    sourceUrl: 'https://actionaid.org',
    description: 'An international organization working with communities and partners to address poverty, inequality and injustice.',
  },
  {
    name: 'Action Against Hunger',
    type: OrganisationType.NGO,
    country: 'France',
    website: 'https://www.actionagainsthunger.org',
    sourceUrl: 'https://www.actionagainsthunger.org',
    description: 'An international humanitarian organization addressing hunger, malnutrition and the causes of food insecurity.',
  },
  {
    name: 'CARE International',
    type: OrganisationType.NGO,
    country: 'Switzerland',
    website: 'https://www.care-international.org',
    sourceUrl: 'https://www.care-international.org',
    description: 'An international humanitarian and development organization working to address poverty and inequality.',
  },
  {
    name: 'Catholic Relief Services',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.crs.org',
    sourceUrl: 'https://www.crs.org',
    description: 'An international humanitarian and development organization supporting communities affected by poverty and crisis.',
  },
  {
    name: 'Christian Aid',
    type: OrganisationType.NGO,
    country: 'United Kingdom',
    website: 'https://www.christianaid.org.uk',
    sourceUrl: 'https://www.christianaid.org.uk',
    description: 'An international development organization working with local partners on poverty, justice and humanitarian response.',
  },
  {
    name: 'Concern Worldwide',
    type: OrganisationType.NGO,
    country: 'Ireland',
    website: 'https://www.concern.net',
    sourceUrl: 'https://www.concern.net',
    description: 'An international humanitarian organization working to reduce poverty and support people affected by crises.',
  },
  {
    name: 'Danish Refugee Council',
    type: OrganisationType.NGO,
    country: 'Denmark',
    website: 'https://drc.ngo',
    sourceUrl: 'https://drc.ngo',
    description: 'A humanitarian organization supporting displaced people and communities affected by conflict and displacement.',
  },
  {
    name: 'Deutsche Welthungerhilfe',
    type: OrganisationType.NGO,
    country: 'Germany',
    website: 'https://www.welthungerhilfe.org',
    sourceUrl: 'https://www.welthungerhilfe.org',
    description: 'A German development and humanitarian organization working to end hunger and poverty.',
  },
  {
    name: 'Habitat for Humanity International',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.habitat.org',
    sourceUrl: 'https://www.habitat.org',
    description: 'An international nonprofit organization working with communities to improve access to adequate housing.',
  },
  {
    name: 'Humanity & Inclusion',
    type: OrganisationType.NGO,
    country: 'France',
    website: 'https://www.hi.org',
    sourceUrl: 'https://www.hi.org',
    description: 'An international humanitarian organization supporting people with disabilities and people affected by conflict and crisis.',
  },
  {
    name: 'International Rescue Committee',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.rescue.org',
    sourceUrl: 'https://www.rescue.org',
    description: 'An international humanitarian organization supporting people affected by conflict and humanitarian crises.',
  },
  {
    name: 'Islamic Relief Worldwide',
    type: OrganisationType.NGO,
    country: 'United Kingdom',
    website: 'https://islamic-relief.org',
    sourceUrl: 'https://islamic-relief.org',
    description: 'An international humanitarian and development organization providing assistance and supporting community development.',
  },
  {
    name: 'Mercy Corps',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.mercycorps.org',
    sourceUrl: 'https://www.mercycorps.org',
    description: 'An international organization working with communities to address crisis, poverty and economic insecurity.',
  },
  {
    name: 'Norwegian Refugee Council',
    type: OrganisationType.NGO,
    country: 'Norway',
    website: 'https://www.nrc.no',
    sourceUrl: 'https://www.nrc.no',
    description: 'An independent humanitarian organization supporting people forced to flee their homes.',
  },
  {
    name: 'Plan International',
    type: OrganisationType.NGO,
    country: 'United Kingdom',
    website: 'https://plan-international.org',
    sourceUrl: 'https://plan-international.org',
    description: 'An international development and humanitarian organization advancing children’s rights and equality for girls.',
  },
  {
    name: 'Relief International',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.ri.org',
    sourceUrl: 'https://www.ri.org',
    description: 'An international humanitarian organization working with communities affected by conflict and crisis.',
  },
  {
    name: 'Save the Children International',
    type: OrganisationType.NGO,
    country: 'United Kingdom',
    website: 'https://www.savethechildren.net',
    sourceUrl: 'https://www.savethechildren.net',
    description: 'An international organization working to protect children’s rights and improve children’s lives.',
  },
  {
    name: 'Terre des Hommes International Federation',
    type: OrganisationType.NGO,
    country: 'Switzerland',
    website: 'https://www.terredeshommes.org',
    sourceUrl: 'https://www.terredeshommes.org',
    description: 'An international federation of organizations working to protect children’s rights and promote child wellbeing.',
  },
  {
    name: 'World Vision International',
    type: OrganisationType.NGO,
    country: 'United States',
    website: 'https://www.wvi.org',
    sourceUrl: 'https://www.wvi.org',
    description: 'An international humanitarian and development organization working with children, families and communities.',
  },
  {
    name: 'BRAC',
    type: OrganisationType.NGO,
    country: 'Bangladesh',
    website: 'https://www.brac.net',
    sourceUrl: 'https://www.brac.net',
    description: 'A global development organization working across education, health, livelihoods, financial inclusion and social development.',
  },
  {
    name: 'Doctors Without Borders / Médecins Sans Frontières',
    type: OrganisationType.NGO,
    country: 'Switzerland',
    website: 'https://www.msf.org',
    sourceUrl: 'https://www.msf.org',
    description: 'An international medical humanitarian organization providing assistance to people affected by conflict, epidemics and disasters.',
  },
  {
    name: 'International Federation of Red Cross and Red Crescent Societies',
    type: OrganisationType.NGO,
    country: 'Switzerland',
    website: 'https://www.ifrc.org',
    sourceUrl: 'https://www.ifrc.org',
    description: 'A global humanitarian network supporting national Red Cross and Red Crescent societies in disaster response and community resilience.',
  },

  // DEVELOPMENT CONTRACTORS
  {
    name: 'Palladium',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://thepalladiumgroup.com',
    sourceUrl: 'https://thepalladiumgroup.com',
    description: 'An international development and management consulting firm delivering programs in economic development, health and social impact.',
  },
  {
    name: 'NIRAS',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'Denmark',
    website: 'https://www.niras.com',
    sourceUrl: 'https://www.niras.com',
    description: 'An international consulting company providing engineering, development consulting and project management services.',
  },
  {
    name: 'The Cadmus Group',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://www.cadmusgroup.com',
    sourceUrl: 'https://www.cadmusgroup.com',
    description: 'A consulting firm providing technical and analytical services across international development, environment and public health.',
  },
  {
    name: 'Cowater International',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'Canada',
    website: 'https://www.cowater.com',
    sourceUrl: 'https://www.cowater.com',
    description: 'An international development consulting firm managing technical assistance and development programs.',
  },
  {
    name: 'DAI Global',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://www.dai.com',
    sourceUrl: 'https://www.dai.com',
    description: 'An international development company delivering programs in economic growth, governance, environment and social development.',
  },
  {
    name: 'Itad',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United Kingdom',
    website: 'https://www.itad.com',
    sourceUrl: 'https://www.itad.com',
    description: 'An international consultancy specializing in monitoring, evaluation, research and learning for development programs.',
  },
  {
    name: 'Tetra Tech',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://www.tetratech.com',
    sourceUrl: 'https://www.tetratech.com',
    description: 'A global consulting and engineering company providing technical services across development, infrastructure and environmental sectors.',
  },
  {
    name: 'Chemonics International',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://www.chemonics.com',
    sourceUrl: 'https://www.chemonics.com',
    description: 'An international development consulting firm implementing programs in health, economic growth, governance and resilience.',
  },
  {
    name: 'Abt Global',
    type: OrganisationType.DEVELOPMENT_CONTRACTOR,
    country: 'United States',
    website: 'https://www.abtglobal.com',
    sourceUrl: 'https://www.abtglobal.com',
    description: 'An international research and consulting organization working across health, social policy, environment and economic development.',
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
      console.log(`SKIPPED: ${organisation.name}`);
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

  console.log('\nDirectory expansion completed.');
  console.log(`Created: ${created}`);
  console.log(`Skipped: ${skipped}`);
  console.log('All imported records remain unclaimed and unverified.');
}

main()
  .catch((error) => {
    console.error('Directory expansion failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
