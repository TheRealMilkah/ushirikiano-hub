import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { OrganisationsModule } from './organisations/organisations.module';
import { NeedsModule } from './needs/needs.module';
import { OffersModule } from './offers/offers.module';
import { PartnershipsModule } from './partnerships/partnerships.module';
import { AdminModule } from './admin/admin.module';
import { FundingOpportunitiesModule } from './funding-opportunities/funding-opportunities.module';
import { TendersModule } from './tenders/tenders.module';
import { ResourcesModule } from './resources/resources.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
    PrismaModule,
    AuthModule,
    OrganisationsModule,
    NeedsModule,
    OffersModule,
    PartnershipsModule,
    AdminModule,
    FundingOpportunitiesModule,
    TendersModule,
    ResourcesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
