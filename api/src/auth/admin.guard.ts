import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { PlatformRole } from '@prisma/client';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: {
        platformRole?: PlatformRole;
      };
    }>();

    if (request.user?.platformRole !== PlatformRole.ADMIN) {
      throw new ForbiddenException(
        'Administrator access is required.',
      );
    }

    return true;
  }
}
