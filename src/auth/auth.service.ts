import {
  Injectable,
  Logger,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';

export type AppRole = 'Administrador' | 'Técnico' | 'Auditor' | 'Solicitante';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private auditService: AuditService,
    private config: ConfigService,
  ) {}

  async login(email: string, password: string, ip: string) {
    const maxAttempts = parseInt(
      this.config.get<string>('MAX_LOGIN_ATTEMPTS', '5'),
      10,
    );
    const lockMinutes = parseInt(
      this.config.get<string>('LOCK_MINUTES', '15'),
      10,
    );

    const user = await this.usersService.findByEmail(email);

    // ── 1) Usuario inexistente o inactivo ──
    if (!user || !user.active) {
      await this.auditService.log(
        null,
        `Intento de login fallido (usuario inexistente/inactivo): ${email} desde ${ip}`,
        'warning',
      );
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // ── 2) Cuenta bloqueada temporalmente ──
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      const mins = Math.ceil(
        (new Date(user.lockedUntil).getTime() - Date.now()) / 60_000,
      );
      await this.auditService.log(
        user.id,
        `Intento en cuenta bloqueada (${mins} min restantes) desde ${ip}`,
        'warning',
      );
      throw new ForbiddenException(
        `Cuenta bloqueada. Intenta nuevamente en ${mins} minuto(s).`,
      );
    }

    // ── 3) Comparación bcrypt ──
    const passwordOk = await bcrypt.compare(password, user.password);

    if (!passwordOk) {
      const attempts = (user.failedAttempts || 0) + 1;
      const shouldLock = attempts >= maxAttempts;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + lockMinutes * 60_000)
        : null;

      await this.usersService.updateSecurity(
        user.id,
        attempts,
        lockedUntil,
      );

      await this.auditService.log(
        user.id,
        shouldLock
          ? `Cuenta BLOQUEADA ${lockMinutes} min tras ${attempts} intentos fallidos (IP ${ip}).`
          : `Intento fallido ${attempts}/${maxAttempts} desde ${ip}.`,
        shouldLock ? 'critical' : 'warning',
      );

      throw new UnauthorizedException(
        shouldLock
          ? `Cuenta bloqueada por ${lockMinutes} minutos por demasiados intentos.`
          : 'Credenciales inválidas',
      );
    }

    // ── 4) Login exitoso → reset de contadores + lastLoginAt ──
    await this.usersService.registerSuccessfulLogin(user.id);

    await this.auditService.log(
      user.id,
      `Login exitoso desde ${ip}. Rol: ${user.role}`,
      'info',
    );

    // ── 5) Emitir JWT ──
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    return {
      access_token: this.jwtService.sign(payload),
      token_type: 'Bearer',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        clientName: user.clientName,
        area: user.area,
        cargo: user.cargo,
      },
    };
  }
}