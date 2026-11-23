import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './entities/client.entity';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientRepo: Repository<Client>,
  ) {}

  findAll() {
    return this.clientRepo.find({ where: { active: true }, order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const c = await this.clientRepo.findOne({ where: { id } });
    if (!c) throw new NotFoundException(`Cliente ${id} no encontrado`);
    return c;
  }

  create(dto: CreateClientDto) {
    return this.clientRepo.save(this.clientRepo.create(dto));
  }

  async update(id: number, dto: Partial<CreateClientDto>) {
    const c = await this.findOne(id);
    Object.assign(c, dto);
    return this.clientRepo.save(c);
  }

  async remove(id: number) {
    const c = await this.findOne(id);
    c.active = false;
    return this.clientRepo.save(c);
  }
}