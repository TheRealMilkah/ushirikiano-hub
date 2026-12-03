const {
  PrismaClient,
  OrganisationType,
  OrganisationVerificationStatus,
} = require('@prisma/client');

const prisma = new PrismaClient();

const organisations = [
  // FOUNDATIONS
  {
    name: 'Ford Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'United States',
    website: 'https://www.fordfoundation.org',
    sourceUrl: 'https://www.fordfoundation.org',
    description: 'An independent philanthropic organization supporting social justice, equity and inclusive development.',
  },
  {
    name: 'IKEA Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Netherlands',
    website: 'https://www.ikeafoundation.org',
    sourceUrl: 'https://www.ikeafoundation.org',
    description: 'A philanthropic foundation supporting initiatives addressing climate change, poverty and children’s wellbeing.',
  },
  {
    name: 'Mastercard Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Canada',
    website: 'https://mastercardfdn.org',
    sourceUrl: 'https://mastercardfdn.org',
    description: 'A philanthropic organization supporting education, skills development and dignified work opportunities.',
  },
  {
    name: 'Walmart Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'United States',
    website: 'https://walmart.org',
    sourceUrl: 'https://walmart.org',
    description: 'A corporate philanthropic foundation supporting communities and initiatives in areas including economic opportunity and sustainability.',
  },
  {
    name: 'Wellcome',
    type: OrganisationType.FOUNDATION,
    country: 'United Kingdom',
    website: 'https://wellcome.org',
    sourceUrl: 'https://wellcome.org',
    description: 'A global charitable foundation supporting research to improve health and address major health challenges.',
  },
  {
    name: 'Carlos Slim Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Mexico',
    website: 'https://fundacioncarlosslim.org',
    sourceUrl: 'https://fundacioncarlosslim.org',
    description: 'A philanthropic foundation supporting programs in health, education, employment and social development.',
  },
  {
    name: 'Carnegie Corporation of New York',
    type: OrganisationType.FOUNDATION,
    country: 'United States',
    website: 'https://www.carnegie.org',
    sourceUrl: 'https://www.carnegie.org',
    description: 'A philanthropic foundation supporting education, democracy and international peace.',
  },
  {
    name: 'Kering Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'France',
    website: 'https://www.keringfoundation.org',
    sourceUrl: 'https://www.keringfoundation.org',
    description: 'A corporate foundation supporting efforts to combat violence against women and promote women’s empowerment.',
  },
  {
    name: 'Schneider Electric Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'France',
    website: 'https://www.se.com',
    sourceUrl: 'https://www.se.com',
    description: 'A corporate foundation supporting education, skills development and access to energy.',
  },
  {
    name: 'BBVA Microfinance Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Spain',
    website: 'https://www.fundacionmicrofinanzasbbva.org',
    sourceUrl: 'https://www.fundacionmicrofinanzasbbva.org',
    description: 'A philanthropic organization supporting financial inclusion and microenterprise development.',
  },
  {
    name: 'Ecobank Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Togo',
    website: 'https://www.ecobank.com',
    sourceUrl: 'https://www.ecobank.com',
    description: 'A corporate foundation associated with Ecobank Group, supporting social and economic development initiatives.',
  },
  {
    name: 'MTN Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'South Africa',
    website: 'https://www.mtn.com',
    sourceUrl: 'https://www.mtn.com',
    description: 'A corporate philanthropic organization supporting education, health and community development initiatives.',
  },
  {
    name: 'Novo Nordisk Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'Denmark',
    website: 'https://novonordiskfonden.dk/en',
    sourceUrl: 'https://novonordiskfonden.dk/en',
    description: 'A philanthropic foundation supporting scientific research, health, sustainability and social development.',
  },
  {
    name: 'Fondation L’Oréal',
    type: OrganisationType.FOUNDATION,
    country: 'France',
    website: 'https://www.fondationloreal.com',
    sourceUrl: 'https://www.fondationloreal.com',
    description: 'A corporate foundation supporting women in science and initiatives advancing women’s empowerment.',
  },
  {
    name: 'Airbus Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'France',
    website: 'https://www.airbus.com',
    sourceUrl: 'https://www.airbus.com',
    description: 'A corporate foundation supporting humanitarian action, education and community initiatives.',
  },
  {
    name: 'Atlassian Foundation International',
    type: OrganisationType.FOUNDATION,
    country: 'Australia',
    website: 'https://www.atlassianfoundation.org',
    sourceUrl: 'https://www.atlassianfoundation.org',
    description: 'A philanthropic foundation supporting social impact and initiatives that help communities thrive.',
  },
  {
    name: 'Vanke Foundation',
    type: OrganisationType.FOUNDATION,
    country: 'China',
    website: 'https://www.vankefoundation.com',
    sourceUrl: 'https://www.vankefoundation.com',
    description: 'A philanthropic foundation associated with Vanke, supporting environmental and social development initiatives.',
  },

  // CORPORATE PARTNERS
  {
    name: 'Takeda',
    type: OrganisationType.COMPANY,
    country: 'Japan',
    website: 'https://www.takeda.com',
    sourceUrl: 'https://www.takeda.com',
    description: 'A global biopharmaceutical company involved in healthcare innovation and community health initiatives.',
  },
  {
    name: 'Mitsubishi Corporation',
    type: OrganisationType.COMPANY,
    country: 'Japan',
    website: 'https://www.mitsubishicorp.com',
    sourceUrl: 'https://www.mitsubishicorp.com',
    description: 'A global integrated business enterprise operating across energy, infrastructure, mobility, food and industrial sectors.',
  },
  {
    name: 'Reliance Industries',
    type: OrganisationType.COMPANY,
    country: 'India',
    website: 'https://www.ril.com',
    sourceUrl: 'https://www.ril.com',
    description: 'An Indian multinational company operating across energy, retail, telecommunications and other business sectors.',
  },
  {
    name: 'Samsung Electronics',
    type: OrganisationType.COMPANY,
    country: 'South Korea',
    website: 'https://www.samsung.com',
    sourceUrl: 'https://www.samsung.com',
    description: 'A global technology company operating in consumer electronics, digital technology and semiconductor industries.',
  },
  {
    name: 'Abbott',
    type: OrganisationType.COMPANY,
    country: 'United States',
    website: 'https://www.abbott.com',
    sourceUrl: 'https://www.abbott.com',
    description: 'A global healthcare company developing medical devices, diagnostics, nutrition products and medicines.',
  },
  {
    name: 'Pfizer',
    type: OrganisationType.COMPANY,
    country: 'United States',
    website: 'https://www.pfizer.com',
    sourceUrl: 'https://www.pfizer.com',
    description: 'A global biopharmaceutical company developing medicines and vaccines.',
  },
  {
    name: 'Merck & Co.',
    type: OrganisationType.COMPANY,
    country: 'United States',
    website: 'https://www.merck.com',
    sourceUrl: 'https://www.merck.com',
    description: 'A global biopharmaceutical company focused on medicines, vaccines and healthcare research.',
  },
  {
    name: 'Meta',
    type: OrganisationType.COMPANY,
    country: 'United States',
    website: 'https://about.meta.com',
    sourceUrl: 'https://about.meta.com',
    description: 'A global technology company operating digital communication platforms and developing technology products.',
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

  console.log('\nFoundation and corporate directory expansion completed.');
  console.log(`Created: ${created}`);
  console.log(`Skipped: ${skipped}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
