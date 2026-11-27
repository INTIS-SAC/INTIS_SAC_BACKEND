import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';

export type AppRole = 'admin' | 'tech' | 'auditor' | 'solicitante';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  private mapRole(dbRole: string): AppRole {
    switch (dbRole) {
      case 'Administrador': return 'admin';
      case 'Técnico':       return 'tech';
      case 'Auditor':       return 'auditor';
      case 'Solicitante':   return 'solicitante';
      default:              return 'solicitante';
    }
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.active) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Credenciales inválidas');

    const role = this.mapRole(user.role);
    const payload = { sub: user.id, email: user.email, role };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
        clientName: user.clientName,
        area: user.area,
      },
    };
  }
}