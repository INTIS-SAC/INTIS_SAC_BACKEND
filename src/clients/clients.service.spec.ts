import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';

import { ClientsService } from './clients.service';
import { Client } from './entities/client.entity';

describe('ClientsService', () => {
  let service: ClientsService;
  let repo: Mocked<Repository<Client>>;

  const mockClient = {
    id: 1,
    name: 'INTIS Soluciones Corporativas SAC',
    sector: 'Tecnología',
    areas: 'TI, Soporte, RRHH',
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        {
          provide: getRepositoryToken(Client),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            create: vi.fn(),
            save: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ClientsService>(ClientsService);
    repo = module.get(getRepositoryToken(Client));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. findAll
  // ══════════════════════════════════════════════
  describe('findAll', () => {
    it('debe devolver solo clientes activos ordenados por id', async () => {
      repo.find.mockResolvedValue([mockClient]);

      const result = await service.findAll();

      expect(result).toEqual([mockClient]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { active: true },
        order: { id: 'ASC' },
      });
    });

    it('debe devolver arreglo vacío si no hay clientes', async () => {
      repo.find.mockResolvedValue([]);
      const result = await service.findAll();
      expect(result).toEqual([]);
    });
  });

  // ══════════════════════════════════════════════
  // 2. findOne
  // ══════════════════════════════════════════════
  describe('findOne', () => {
    it('debe devolver el cliente si existe', async () => {
      repo.findOne.mockResolvedValue(mockClient);

      const result = await service.findOne(1);

      expect(result).toEqual(mockClient);
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(999)).rejects.toThrow(
        'Cliente 999 no encontrado',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 3. create
  // ══════════════════════════════════════════════
  describe('create', () => {
    it('debe crear un cliente nuevo', async () => {
      const dto = {
        name: 'Nuevo Cliente SAC',
        sector: 'Retail',
        areas: 'Ventas',
      } as any;
      repo.create.mockReturnValue(dto as Client);
      repo.save.mockResolvedValue({ ...dto, id: 10 } as Client);

      const result = await service.create(dto);

      expect(result).toHaveProperty('id', 10);
      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(repo.save).toHaveBeenCalledTimes(1);
    });
  });

  // ══════════════════════════════════════════════
  // 4. update
  // ══════════════════════════════════════════════
  describe('update', () => {
    it('debe actualizar los campos enviados', async () => {
      repo.findOne.mockResolvedValue({ ...mockClient });
      repo.save.mockImplementation(async (c) => c as Client);

      const result = await service.update(1, {
        name: 'Nombre Actualizado',
      } as any);

      expect(result.name).toBe('Nombre Actualizado');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('debe lanzar NotFoundException si el cliente no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ══════════════════════════════════════════════
  // 5. remove (soft delete)
  // ══════════════════════════════════════════════
  describe('remove', () => {
    it('debe desactivar el cliente (active=false)', async () => {
      const c = { ...mockClient, active: true };
      repo.findOne.mockResolvedValue(c);
      repo.save.mockImplementation(async (x) => x as Client);

      const result = await service.remove(1);

      expect(result.active).toBe(false);
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('debe lanzar NotFoundException si el cliente no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});