import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
   * Busca por email incluyendo password + campos de seguridad.
   * NO filtramos `active` aquí: el AuthService valida `user.active`
   * para distinguir "no existe" de "inactivo" en los logs.
   */
  findByEmail(email: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.failedAttempts')
      .addSelect('user.lockedUntil')
      .addSelect('user.lastLoginAt')
      .where('user.email = :email', { email })
      .getOne();
  }

  /**
   * ✅ FIX: ya NO hasheamos aquí.
   * El hash lo hace @BeforeInsert() de la entidad User.
   * Así evitamos DOBLE HASH si el password ya viene hasheado
   * o si el servicio se invoca desde otro lugar.
   */
  async create(dto: CreateUserDto) {
    const exists = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (exists) throw new ConflictException('El correo ya está registrado');

    const user = this.userRepo.create(dto); // password en texto plano → entidad lo hashea
    const saved = await this.userRepo.save(user);
    const { password, ...result } = saved;
    return result;
  }

  /**
   * ✅ FIX: si dto.password viene en texto plano, la entidad lo hashea
   * en @BeforeUpdate. Si viene ya hasheado ($2...), la entidad lo respeta.
   * Si NO viene password, no se toca.
   */
  async update(id: number, dto: Partial<CreateUserDto>) {
    const user = await this.findOne(id);
    Object.assign(user, dto);
    // ⚠️ NO hasheamos aquí: lo hace @BeforeUpdate de la entidad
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

  async updateSecurity(
    id: number,
    failedAttempts: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await this.userRepo.update(id, { failedAttempts, lockedUntil });
  }

  async registerSuccessfulLogin(id: number): Promise<void> {
    await this.userRepo.update(id, {
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    });
  }
}