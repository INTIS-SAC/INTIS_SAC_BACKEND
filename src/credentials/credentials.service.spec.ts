import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';

import { CredentialsService } from './credentials.service';
import { Credential } from './entities/credential.entity';
import { AuditService } from '../audit/audit.service';

describe('CredentialsService', () => {
  let service: CredentialsService;
  let repo: Mocked<Repository<Credential>>;
  let audit: Mocked<AuditService>;

  const AES_KEY =
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const AES_IV = '0123456789abcdef0123456789abcdef';

  const mockCredential = {
    id: 1,
    resId: 1,
    user: 'admin_fw',
    encryptedPass: '',
    expiryDays: 90,
    resource: { id: 1, name: 'Firewall Perimetral HQ' },
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CredentialsService,
        {
          provide: getRepositoryToken(Credential),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            create: vi.fn(),
            save: vi.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string) => {
              if (key === 'AES_KEY') return AES_KEY;
              if (key === 'AES_IV') return AES_IV;
              return undefined;
            }),
          },
        },
        {
          provide: AuditService,
          useValue: {
            log: vi.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<CredentialsService>(CredentialsService);
    repo = module.get(getRepositoryToken(Credential));
    audit = module.get(AuditService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. ENCRYPT / DECRYPT
  // ══════════════════════════════════════════════
  describe('encrypt / decrypt', () => {
    it('debe cifrar en formato hexadecimal', () => {
      const encrypted = service.encrypt('MiClaveSecreta123');
      expect(encrypted).toMatch(/^[0-9a-f]+$/i);
      expect(encrypted).not.toBe('MiClaveSecreta123');
      expect(encrypted.length).toBeGreaterThan(0);
    });

    it('debe descifrar correctamente (round-trip)', () => {
      const original = 'PasswordSuperSegura!2024';
      const encrypted = service.encrypt(original);
      const decrypted = service.decrypt(encrypted);
      expect(decrypted).toBe(original);
    });

    it('dos cifrados del mismo texto producen el mismo hash (AES-CBC con IV fijo)', () => {
      const a = service.encrypt('abc');
      const b = service.encrypt('abc');
      expect(a).toBe(b);
    });

    it('debe lanzar error si el ciphertext está corrupto', () => {
      expect(() => service.decrypt('zzzz-invalid-hex')).toThrow();
    });
  });

  // ══════════════════════════════════════════════
  // 2. findAll (no expone password)
  // ══════════════════════════════════════════════
  describe('findAll', () => {
    it('debe devolver lista sin exponer encryptedPass', async () => {
      repo.find.mockResolvedValue([
        {
          ...mockCredential,
          encryptedPass: service.encrypt('clave'),
        },
      ]);

      const result = await service.findAll();

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('id', 1);
      expect(result[0]).toHaveProperty('resName', 'Firewall Perimetral HQ');
      expect(result[0]).not.toHaveProperty('encryptedPass');
      expect(result[0]).not.toHaveProperty('pass');
    });

    it('debe devolver arreglo vacío si no hay credenciales', async () => {
      repo.find.mockResolvedValue([]);
      const result = await service.findAll();
      expect(result).toEqual([]);
    });
  });

  // ══════════════════════════════════════════════
  // 3. reveal (con auditoría)
  // ══════════════════════════════════════════════
  describe('reveal', () => {
    it('debe descifrar y registrar auditoría', async () => {
      const encrypted = service.encrypt('claveReal');
      repo.findOne.mockResolvedValue({
        ...mockCredential,
        encryptedPass: encrypted,
      });

      const result = await service.reveal(1, 99);

      expect(result.pass).toBe('claveReal');
      expect(result.user).toBe('admin_fw');
      expect(result.resName).toBe('Firewall Perimetral HQ');
      expect(audit.log).toHaveBeenCalledWith(
        99,
        expect.stringContaining('revelar credencial'),
        'warning',
      );
    });

    it('debe lanzar NotFoundException si la credencial no existe', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.reveal(999, 1)).rejects.toThrow(NotFoundException);
      expect(audit.log).not.toHaveBeenCalled();
    });
  });

  // ══════════════════════════════════════════════
  // 4. create
  // ══════════════════════════════════════════════
  describe('create', () => {
    it('debe cifrar el password antes de guardar', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (c) => ({ ...c, id: 5 }) as any);

      const result = await service.create({
        resId: 2,
        user: 'nuevo_user',
        pass: 'ClavePlana123',
      });

      expect(result.id).toBe(5);
      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          resId: 2,
          user: 'nuevo_user',
          encryptedPass: expect.not.stringMatching(/ClavePlana123/),
          expiryDays: 90,
        }),
      );

      // El password NO debe guardarse en plano
      const args = repo.create.mock.calls[0][0];
      expect(args.encryptedPass).not.toBe('ClavePlana123');
      expect(service.decrypt(args.encryptedPass)).toBe('ClavePlana123');
    });

    it('debe respetar expiryDays si viene en el DTO', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (c) => c as any);

      await service.create({
        resId: 1,
        user: 'x',
        pass: 'y',
        expiryDays: 30,
      });

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ expiryDays: 30 }),
      );
    });

    it('debe usar expiryDays=90 por defecto', async () => {
      repo.create.mockImplementation((d) => d as any);
      repo.save.mockImplementation(async (c) => c as any);

      await service.create({ resId: 1, user: 'x', pass: 'y' });

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ expiryDays: 90 }),
      );
    });
  });
});