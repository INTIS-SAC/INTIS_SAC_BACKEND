import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Token inválido');
    }
    const user = await this.usersService.findOne(payload.sub);
    if (!user || !user.active) {
      throw new UnauthorizedException('Usuario inactivo o inexistente');
    }
    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      clientName: user.clientName,
      area: user.area,
    };
  }
}