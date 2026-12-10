import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  findAll() {
    return this.userRepo.find({
      where: { active: true },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return user;
  }

  /**
   * Busca por email incluyendo password + campos de seguridad
   * (necesario para el login con bloqueo por intentos)
   */
  findByEmail(email: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.failedAttempts')
      .addSelect('user.lockedUntil')
      .addSelect('user.lastLoginAt')
      .where('user.email = :email', { email })
      .andWhere('user.active = :active', { active: true })
      .getOne();
  }

  async create(dto: CreateUserDto) {
    const exists = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (exists) throw new ConflictException('El correo ya está registrado');

    const user = this.userRepo.create(dto);
    const saved = await this.userRepo.save(user);
    const { password, ...result } = saved;
    return result;
  }

  async update(id: number, dto: Partial<CreateUserDto>) {
    const user = await this.findOne(id);
    Object.assign(user, dto);

    if (dto.password && dto.password.trim().length > 0) {
      user.password = await bcrypt.hash(dto.password, 10);
    }

    const saved = await this.userRepo.save(user);
    const { password, ...result } = saved;
    return result;
  }

  async remove(id: number) {
    const user = await this.findOne(id);
    user.active = false;
    return this.userRepo.save(user);
  }

  // ────────────────────────────────────────────────────
  // SEGURIDAD EXTRA AL BCRYPT — bloqueo por intentos
  // ────────────────────────────────────────────────────

  /** Actualiza contador de intentos y bloqueo temporal */
  async updateSecurity(
    id: number,
    failedAttempts: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await this.userRepo.update(id, { failedAttempts, lockedUntil });
  }

  /** Reset de contadores en login exitoso + registra lastLoginAt */
  async registerSuccessfulLogin(id: number): Promise<void> {
    await this.userRepo.update(id, {
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    });
  }
}