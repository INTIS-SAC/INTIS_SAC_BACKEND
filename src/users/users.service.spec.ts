import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';

import { UsersService } from './users.service';
import { User } from './entities/user.entity';

describe('UsersService', () => {
  let service: UsersService;
  let repo: Mocked<Repository<User>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            create: vi.fn(),
            save: vi.fn(),
            update: vi.fn(),
            createQueryBuilder: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repo = module.get(getRepositoryToken(User));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. findOne
  // ══════════════════════════════════════════════
  describe('findOne', () => {
    it('debe devolver el usuario si existe', async () => {
      const u = { id: 1, email: 'a@b.com' } as User;
      repo.findOne.mockResolvedValue(u);

      const result = await service.findOne(1);
      expect(result).toEqual(u);
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ══════════════════════════════════════════════
  // 2. create
  // ══════════════════════════════════════════════
  describe('create', () => {
    it('debe crear usuario si email no existe', async () => {
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((d) => d as User);
      repo.save.mockImplementation(async (u) =>
        ({ ...u, id: 10, password: 'hashed' } as User),
      );

      const result = await service.create({
        name: 'Nuevo Usuario',
        email: 'nuevo@intis.com',
        password: 'admin123',
        role: 'Solicitante',
        date: '2024-01-01',
      } as any);

      expect(result).toHaveProperty('id', 10);
      expect(result).not.toHaveProperty('password'); // nunca debe exponerlo
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('debe lanzar ConflictException si email ya existe', async () => {
      repo.findOne.mockResolvedValue({ id: 1 } as User);

      await expect(
        service.create({ email: 'existe@intis.com' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ══════════════════════════════════════════════
  // 3. update
  // ══════════════════════════════════════════════
  describe('update', () => {
    it('debe hashear nueva contraseña con bcrypt', async () => {
      const existing = {
        id: 1,
        email: 'a@b.com',
        password: 'oldhash',
      } as User;
      repo.findOne.mockResolvedValue(existing);
      repo.save.mockImplementation(async (u) => u as User);

      await service.update(1, { password: 'nuevaClave123' } as any);

      expect(existing.password).not.toBe('nuevaClave123');
      expect(existing.password).not.toBe('oldhash');
      expect(existing.password.startsWith('$2')).toBe(true);
      expect(await bcrypt.compare('nuevaClave123', existing.password)).toBe(true);
    });

    it('debe lanzar NotFoundException si el usuario no existe', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ══════════════════════════════════════════════
  // 4. remove (soft delete)
  // ══════════════════════════════════════════════
  describe('remove', () => {
    it('debe desactivar usuario (soft delete)', async () => {
      const u = { id: 1, active: true } as User;
      repo.findOne.mockResolvedValue(u);
      repo.save.mockImplementation(async (x) => x as User);

      await service.remove(1);
      expect(u.active).toBe(false);
    });
  });

  // ══════════════════════════════════════════════
  // 5. updateSecurity (seguridad adicional al bcrypt)
  // ══════════════════════════════════════════════
  describe('updateSecurity', () => {
    it('debe actualizar failedAttempts y lockedUntil', async () => {
      repo.update.mockResolvedValue({ affected: 1 } as any);
      const future = new Date(Date.now() + 900_000);

      await service.updateSecurity(1, 5, future);

      expect(repo.update).toHaveBeenCalledWith(1, {
        failedAttempts: 5,
        lockedUntil: future,
      });
    });
  });

  // ══════════════════════════════════════════════
  // 6. registerSuccessfulLogin
  // ══════════════════════════════════════════════
  describe('registerSuccessfulLogin', () => {
    it('debe resetear intentos y actualizar lastLoginAt', async () => {
      repo.update.mockResolvedValue({ affected: 1 } as any);

      await service.registerSuccessfulLogin(1);

      expect(repo.update).toHaveBeenCalledWith(1, {
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: expect.any(Date),
      });
    });
  });
});