import { Module } from '@nestjs/common';

import { PartnershipsController } from './partnerships.controller';
import { AdminPartnershipsController } from './admin-partnerships.controller';
import { PartnershipsService } from './partnerships.service';

@Module({
  controllers: [PartnershipsController, AdminPartnershipsController],
  providers: [PartnershipsService],
  exports: [PartnershipsService],
})
export class PartnershipsModule {}
