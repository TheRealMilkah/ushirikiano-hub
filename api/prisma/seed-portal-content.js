const {
  PrismaClient,
  OrganisationType,
  OrganisationVerificationStatus,
} = require('@prisma/client');

const prisma = new PrismaClient();

const organisations = [
  // Multilateral and UN organisations
  ['World Bank Group', 'MULTILATERAL'],
  ['United Nations Development Programme', 'DEVELOPMENT_AGENCY'],
  ['United Nations Environment Programme', 'DEVELOPMENT_AGENCY'],
  ['United Nations Children’s Fund (UNICEF)', 'DEVELOPMENT_AGENCY'],
  ['World Food Programme', 'DEVELOPMENT_AGENCY'],
  ['World Health Organization', 'DEVELOPMENT_AGENCY'],
  ['United Nations High Commissioner for Refugees (UNHCR)', 'DEVELOPMENT_AGENCY'],
  ['International Fund for Agricultural Development', 'MULTILATERAL'],
  ['African Development Bank Group', 'MULTILATERAL'],
  ['International Federation of Red Cross and Red Crescent Societies (IFRC)', 'DEVELOPMENT_AGENCY'],

  // NGOs and humanitarian organisations
  ['ActionAid', 'NGO'],
  ['Action Against Hunger (ACF)', 'NGO'],
  ['CARE International', 'NGO'],
  ['Catholic Relief Services (CRS)', 'NGO'],
  ['Christian Aid', 'NGO'],
  ['Concern Worldwide', 'NGO'],
  ['Danish Refugee Council (DRC)', 'NGO'],
  ['Welthungerhilfe', 'NGO'],
  ['Habitat for Humanity', 'NGO'],
  ['Humanity & Inclusion', 'NGO'],
  ['International Rescue Committee (IRC)', 'NGO'],
  ['Islamic Relief', 'NGO'],
  ['Mercy Corps', 'NGO'],
  ['Norwegian Refugee Council (NRC)', 'NGO'],
  ['Oxfam International', 'NGO'],
  ['Plan International', 'NGO'],
  ['Relief International', 'NGO'],
  ['Save the Children', 'NGO'],
  ['Terre des Hommes', 'NGO'],
  ['World Vision', 'NGO'],
  ['BRAC', 'NGO'],
  ['Médecins Sans Frontières (MSF)', 'NGO'],

  // Development contractors and consulting companies
  ['Palladium', 'DEVELOPMENT_CONTRACTOR'],
  ['NIRAS', 'DEVELOPMENT_CONTRACTOR'],
  ['Cadmus', 'DEVELOPMENT_CONTRACTOR'],
  ['Cowater', 'DEVELOPMENT_CONTRACTOR'],
  ['DAI', 'DEVELOPMENT_CONTRACTOR'],
  ['Itad', 'DEVELOPMENT_CONTRACTOR'],
  ['Tetra Tech', 'DEVELOPMENT_CONTRACTOR'],
  ['Chemonics', 'DEVELOPMENT_CONTRACTOR'],
  ['Abt Associates', 'DEVELOPMENT_CONTRACTOR'],
  ['Esteio / Nova Engevix', 'DEVELOPMENT_CONTRACTOR'],

  // Foundations and philanthropic organisations
  ['Gates Foundation', 'FOUNDATION'],
  ['Ford Foundation', 'FOUNDATION'],
  ['IKEA Foundation', 'FOUNDATION'],
  ['Mastercard Foundation', 'FOUNDATION'],
  ['Walmart Foundation', 'FOUNDATION'],
  ['Wellcome', 'FOUNDATION'],
  ['Carlos Slim Foundation', 'FOUNDATION'],
  ['Carnegie', 'FOUNDATION'],
  ['Kering Foundation', 'FOUNDATION'],
  ['Schneider Electric Foundation', 'FOUNDATION'],
  ['BBVA Foundation', 'FOUNDATION'],
  ['Ecobank', 'COMPANY'],
  ['MTN', 'COMPANY'],
  ['Novo Nordisk Foundation', 'FOUNDATION'],
  ["L'Oréal", 'COMPANY'],
  ['Airbus', 'COMPANY'],
  ['Atlassian', 'COMPANY'],

  // Corporate actors
  ['Takeda', 'COMPANY'],
  ['Mitsubishi', 'COMPANY'],
  ['Reliance', 'COMPANY'],
  ['Samsung', 'COMPANY'],
  ['Vanke', 'COMPANY'],
  ['Abbott', 'COMPANY'],
  ['Pfizer', 'COMPANY'],
  ['Merck', 'COMPANY'],
  ['Meta', 'COMPANY'],
];

async function main() {
  let created = 0;
  let updated = 0;

  for (const [name, type] of organisations) {
    const existing = await prisma.organisation.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
      },
    });

    if (existing) {
      if (!existing.isDirectoryListed) {
        await prisma.organisation.update({
          where: { id: existing.id },
          data: { isDirectoryListed: true },
        });
        console.log(`PUBLISHED: ${name}`);
        updated++;
      } else {
        console.log(`ALREADY LISTED: ${name}`);
      }
      continue;
    }

    await prisma.organisation.create({
      data: {
        name,
        type: OrganisationType[type],
        country: 'International',
        isDirectoryListed: true,
        verificationStatus: OrganisationVerificationStatus.UNVERIFIED,
      },
    });

    console.log(`ADDED: ${name}`);
    created++;
  }

  console.log('\nOrganisation directory import completed.');
  console.log(`New records: ${created}`);
  console.log(`Existing records made visible: ${updated}`);
  console.log(`Organisations processed: ${organisations.length}`);
}

main()
  .catch((error) => {
    console.error('Import failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
