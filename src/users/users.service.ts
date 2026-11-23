import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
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
    return this.userRepo.find({ where: { active: true }, order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return user;
  }

  findByEmail(email: string) {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  async create(dto: CreateUserDto) {
    const exists = await this.userRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('El correo ya está registrado');

    const user = this.userRepo.create(dto); // dispara @BeforeInsert (hash)
    const saved = await this.userRepo.save(user);
    const { password, ...result } = saved;
    return result;
  }

  async update(id: number, dto: Partial<CreateUserDto>) {
    const user = await this.findOne(id);
    Object.assign(user, dto);
    if (dto.password) {
      user.password = await bcrypt.hash(dto.password, 10);
    }
    return this.userRepo.save(user);
  }

  async remove(id: number) {
    const user = await this.findOne(id);
    user.active = false; // soft delete
    return this.userRepo.save(user);
  }
}