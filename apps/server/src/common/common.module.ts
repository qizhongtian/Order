import { Global, Module } from '@nestjs/common';
import { AuditService } from './services/audit.service';
import { FamilyAccessService } from './services/family-access.service';

@Global()
@Module({
  providers: [FamilyAccessService, AuditService],
  exports: [FamilyAccessService, AuditService],
})
export class CommonModule {}
