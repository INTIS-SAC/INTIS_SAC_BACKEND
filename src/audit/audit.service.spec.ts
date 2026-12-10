import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from './audit.service';
import { AuditLog } from './entities/audit.entity';

describe('AuditService', () => {
  let service: AuditService;
  let repo: Mocked<Repository<AuditLog>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        {
          provide: getRepositoryToken(AuditLog),
          useValue: {
            create: vi.fn(),
            save: vi.fn(),
            find: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    repo = module.get(getRepositoryToken(AuditLog));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. log
  // ══════════════════════════════════════════════
  describe('log', () => {
    it('debe persistir un log con severity por defecto "info"', async () => {
      const entry = {
        id: 1,
        userId: 5,
        message: 'Login exitoso',
        severity: 'info',
      };
      repo.create.mockReturnValue(entry as any);
      repo.save.mockResolvedValue(entry as any);

      const result = await service.log(5, 'Login exitoso');

      expect(repo.create).toHaveBeenCalledWith({
        userId: 5,
        message: 'Login exitoso',
        severity: 'info',
      });
      expect(result).toEqual(entry);
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('debe persistir con severity "warning"', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (d) => ({ ...d, id: 2 }) as any);

      const result = await service.log(1, 'Intento fallido', 'warning');

      expect(repo.create).toHaveBeenCalledWith({
        userId: 1,
        message: 'Intento fallido',
        severity: 'warning',
      });
      expect(result.severity).toBe('warning');
    });

    it('debe persistir con severity "critical"', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (d) => d as any);

      const result = await service.log(
        1,
        'Cuenta bloqueada',
        'critical',
      );

      expect(result.severity).toBe('critical');
    });

    it('debe aceptar userId null (eventos anonimos)', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (d) => d as any);

      const result = await service.log(
        null,
        'Intento de login con email inexistente',
        'warning',
      );

      expect(repo.create).toHaveBeenCalledWith({
        userId: null,
        message: 'Intento de login con email inexistente',
        severity: 'warning',
      });
      expect(result.userId).toBeNull();
    });

    it('debe registrar un bloqueo del WAF', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (d) => d as any);

      const result = await service.log(
        null,
        'WAF BLOQUEO SQL_INJECTION en POST /api/auth/login',
        'critical',
      );

      expect(result.message).toContain('WAF BLOQUEO');
      expect(result.severity).toBe('critical');
    });
  });

  // ══════════════════════════════════════════════
  // 2. findAll
  // ══════════════════════════════════════════════
  describe('findAll', () => {
    it('debe devolver max 100 logs ordenados por fecha DESC', async () => {
      const logs = [
        { id: 3, message: 'C', severity: 'info', createdAt: new Date() },
        { id: 2, message: 'B', severity: 'warning', createdAt: new Date() },
        { id: 1, message: 'A', severity: 'critical', createdAt: new Date() },
      ] as any;
      repo.find.mockResolvedValue(logs);

      const result = await service.findAll();

      expect(result).toEqual(logs);
      expect(repo.find).toHaveBeenCalledWith({
        order: { createdAt: 'DESC' },
        take: 100,
      });
    });

    it('debe devolver arreglo vacio si no hay logs', async () => {
      repo.find.mockResolvedValue([]);
      const result = await service.findAll();
      expect(result).toEqual([]);
    });
  });
});