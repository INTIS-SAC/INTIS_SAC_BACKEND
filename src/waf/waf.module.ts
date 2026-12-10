import { Module } from '@nestjs/common';
import { WafService } from './waf.service';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  providers: [WafService],
  exports: [WafService],
})
export class WafModule {}