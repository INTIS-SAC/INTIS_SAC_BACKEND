import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mocked } from 'vitest';

import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: Mocked<UsersService>;
  let jwtService: Mocked<JwtService>;
  let configService: Mocked<ConfigService>;
  let auditService: Mocked<AuditService>;

  const mockUser = {
    id: 1,
    name: 'Admin Sistema',
    email: 'admin@intis.com',
    password: '$2b$10$hashedpassword',
    role: 'Administrador',
    clientName: 'INTIS SAC',
    area: 'TI',
    cargo: 'Administrador TI',
    active: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    date: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: vi.fn(),
            findOne: vi.fn(),
            updateSecurity: vi.fn(),
            registerSuccessfulLogin: vi.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: vi.fn().mockReturnValue('fake.jwt.token'),
            signAsync: vi.fn().mockResolvedValue('fake.jwt.token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string, def?: any) => {
              const map: Record<string, any> = {
                MAX_LOGIN_ATTEMPTS: 5,
                LOCK_MINUTES: 15,
                JWT_SECRET: 'test-secret',
                JWT_EXPIRES_IN: '24h',
              };
              return map[key] ?? def;
            }),
          },
        },
        {
          provide: AuditService,
          useValue: {
            log: vi.fn().mockResolvedValue(undefined),
            findAll: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
    configService = module.get(ConfigService);
    auditService = module.get(AuditService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ══════════════════════════════════════════════
  // 1. LOGIN EXITOSO
  // ══════════════════════════════════════════════
  describe('login - caso exitoso', () => {
    it('debe devolver access_token si las credenciales son válidas', async () => {
      const realHash = await bcrypt.hash('admin123', 10);
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        password: realHash,
      });

      const result = await service.login(
        'admin@intis.com',
        'admin123',
        '127.0.0.1',
      );

      expect(result).toHaveProperty('access_token', 'fake.jwt.token');
      expect(result).toHaveProperty('token_type', 'Bearer');
      expect(result.user.email).toBe('admin@intis.com');
      expect(result.user.role).toBe('Administrador');
      expect(jwtService.sign).toHaveBeenCalledTimes(1);
      expect(usersService.registerSuccessfulLogin).toHaveBeenCalledWith(1);
      expect(auditService.log).toHaveBeenCalledWith(
        1,
        expect.stringContaining('Login exitoso'),
        'info',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 2. USUARIO INEXISTENTE
  // ══════════════════════════════════════════════
  describe('login - usuario inexistente', () => {
    it('debe lanzar UnauthorizedException', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login('noexiste@intis.com', 'algo', '127.0.0.1'),
      ).rejects.toThrow(UnauthorizedException);

      expect(auditService.log).toHaveBeenCalledWith(
        null,
        expect.stringContaining('usuario inexistente'),
        'warning',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 3. USUARIO INACTIVO
  // ══════════════════════════════════════════════
  describe('login - usuario inactivo', () => {
    it('debe rechazar el login', async () => {
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        active: false,
      });

      await expect(
        service.login('admin@intis.com', 'admin123', '127.0.0.1'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // ══════════════════════════════════════════════
  // 4. CONTRASEÑA INCORRECTA (1 intento)
  // ══════════════════════════════════════════════
  describe('login - contraseña incorrecta', () => {
    it('debe incrementar failedAttempts y lanzar UnauthorizedException', async () => {
      const realHash = await bcrypt.hash('admin123', 10);
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        password: realHash,
        failedAttempts: 0,
      });

      await expect(
        service.login('admin@intis.com', 'mala', '127.0.0.1'),
      ).rejects.toThrow(UnauthorizedException);

      expect(usersService.updateSecurity).toHaveBeenCalledWith(1, 1, null);
      expect(auditService.log).toHaveBeenCalledWith(
        1,
        expect.stringContaining('Intento fallido 1/5'),
        'warning',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 5. BLOQUEO POR 5 INTENTOS
  // ══════════════════════════════════════════════
  describe('login - bloqueo por intentos', () => {
    it('debe bloquear la cuenta al 5to intento fallido', async () => {
      const realHash = await bcrypt.hash('admin123', 10);
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        password: realHash,
        failedAttempts: 4,
      });

      await expect(
        service.login('admin@intis.com', 'mala', '127.0.0.1'),
      ).rejects.toThrow(UnauthorizedException);

      expect(usersService.updateSecurity).toHaveBeenCalledWith(
        1,
        5,
        expect.any(Date),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        1,
        expect.stringContaining('BLOQUEADA'),
        'critical',
      );
    });
  });

  // ══════════════════════════════════════════════
  // 6. CUENTA YA BLOQUEADA
  // ══════════════════════════════════════════════
  describe('login - cuenta bloqueada', () => {
    it('debe rechazar si lockedUntil está en el futuro', async () => {
      const futureDate = new Date(Date.now() + 10 * 60_000);
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        lockedUntil: futureDate,
      });

      await expect(
        service.login('admin@intis.com', 'admin123', '127.0.0.1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ══════════════════════════════════════════════
  // 7. CUENTA DESBLOQUEADA (lockedUntil en el pasado)
  // ══════════════════════════════════════════════
  describe('login - cuenta con bloqueo expirado', () => {
    it('debe permitir login si lockedUntil ya pasó', async () => {
      const realHash = await bcrypt.hash('admin123', 10);
      const pastDate = new Date(Date.now() - 60_000);
      usersService.findByEmail.mockResolvedValue({
        ...mockUser,
        password: realHash,
        lockedUntil: pastDate,
        failedAttempts: 5,
      });

      const result = await service.login(
        'admin@intis.com',
        'admin123',
        '127.0.0.1',
      );

      expect(result).toHaveProperty('access_token');
      expect(usersService.registerSuccessfulLogin).toHaveBeenCalledWith(1);
    });
  });
});