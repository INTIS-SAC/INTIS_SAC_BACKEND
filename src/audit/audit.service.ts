import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditRepo: Repository<AuditLog>,
  ) {}

  async log(
    userId: number | null,
    message: string,
    severity: 'info' | 'warning' | 'critical' = 'info',
  ) {
    const entry = this.auditRepo.create({ userId, message, severity });
    return this.auditRepo.save(entry);
  }

  findAll() {
    return this.auditRepo.find({
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }
}