import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';

import { ResourcesService } from './resources.service';
import { Resource } from './entities/resource.entity';
import { CredentialsService } from '../credentials/credentials.service';

describe('ResourcesService', () => {
  let service: ResourcesService;
  let repo: Mocked<Repository<Resource>>;
  let credentialsService: Mocked<CredentialsService>;

  const mockResource = {
    id: 1,
    name: 'Firewall Perimetral HQ',
    clientId: 1,
    type: 'Red',
    crit: 'Alta',
    client: { id: 1, name: 'INTIS SAC' },
    createdAt: new Date(),
    updatedAt: new Date(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResourcesService,
        {
          provide: getRepositoryToken(Resource),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            create: vi.fn(),
            save: vi.fn(),
            remove: vi.fn(),
          },
        },
        {
          provide: CredentialsService,
          useValue: {
            create: vi.fn().mockResolvedValue({ id: 1 }),
            findAll: vi.fn(),
            reveal: vi.fn(),
            encrypt: vi.fn(),
            decrypt: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ResourcesService>(ResourcesService);
    repo = module.get(getRepositoryToken(Resource));
    credentialsService = module.get(CredentialsService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. findAll
  // ══════════════════════════════════════════════
  describe('findAll', () => {
    it('debe devolver todos los recursos con su cliente', async () => {
      repo.find.mockResolvedValue([mockResource]);

      const result = await service.findAll();

      expect(result).toEqual([mockResource]);
      expect(repo.find).toHaveBeenCalledWith({
        relations: ['client'],
        order: { id: 'ASC' },
      });
    });

    it('debe devolver arreglo vacio si no hay recursos', async () => {
      repo.find.mockResolvedValue([]);
      const result = await service.findAll();
      expect(result).toEqual([]);
    });
  });

  // ══════════════════════════════════════════════
  // 2. findOne
  // ══════════════════════════════════════════════
  describe('findOne', () => {
    it('debe devolver el recurso si existe', async () => {
      repo.findOne.mockResolvedValue(mockResource);

      const result = await service.findOne(1);

      expect(result).toEqual(mockResource);
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['client'],
      });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(999)).rejects.toThrow(
        'Recurso 999 no encontrado',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 3. create (con auto-creacion de credencial)
  // ══════════════════════════════════════════════
  describe('create', () => {
    it('debe crear el recurso y auto-crear su credencial', async () => {
      const dto = {
        name: 'Servidor Nuevo',
        clientId: 2,
        type: 'Sistemas',
        crit: 'Alta',
      } as any;

      const savedResource = { ...dto, id: 10 };
      repo.create.mockReturnValue(dto);
      repo.save.mockResolvedValue(savedResource);

      const result = await service.create(dto);

      expect(result).toEqual(savedResource);
      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(credentialsService.create).toHaveBeenCalledWith({
        resId: 10,
        user: 'Por asignar',
        pass: 'N/A',
        expiryDays: 90,
      });
    });

    it('debe fallar si la credencial no se puede crear', async () => {
      const dto = {
        name: 'X',
        clientId: 1,
        type: 'Red',
        crit: 'Media',
      } as any;
      repo.create.mockReturnValue(dto);
      repo.save.mockResolvedValue({ ...dto, id: 5 });
      credentialsService.create.mockRejectedValueOnce(new Error('DB error'));

      await expect(service.create(dto)).rejects.toThrow('DB error');
    });
  });

  // ══════════════════════════════════════════════
  // 4. update
  // ══════════════════════════════════════════════
  describe('update', () => {
    it('debe actualizar campos enviados', async () => {
      repo.findOne.mockResolvedValue({ ...mockResource });
      repo.save.mockImplementation(async (r) => r as Resource);

      const result = await service.update(1, { name: 'Renombrado' } as any);

      expect(result.name).toBe('Renombrado');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('debe lanzar NotFoundException si el recurso no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ══════════════════════════════════════════════
  // 5. remove (hard delete)
  // ══════════════════════════════════════════════
  describe('remove', () => {
    it('debe eliminar el recurso', async () => {
      repo.findOne.mockResolvedValue(mockResource);
      repo.remove.mockResolvedValue(mockResource);

      const result = await service.remove(1);

      expect(result).toEqual(mockResource);
      expect(repo.remove).toHaveBeenCalledWith(mockResource);
    });

    it('debe lanzar NotFoundException si el recurso no existe', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});