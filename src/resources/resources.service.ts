import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resource } from './entities/resource.entity';
import { CreateResourceDto } from './dto/create-resource.dto';
import { CredentialsService } from '../credentials/credentials.service';

@Injectable()
export class ResourcesService {
  constructor(
    @InjectRepository(Resource)
    private resourceRepo: Repository<Resource>,
    private credentialsService: CredentialsService,
  ) {}

  findAll() {
    return this.resourceRepo.find({
      relations: ['client'],
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const r = await this.resourceRepo.findOne({
      where: { id },
      relations: ['client'],
    });
    if (!r) throw new NotFoundException(`Recurso ${id} no encontrado`);
    return r;
  }

  async create(dto: CreateResourceDto) {
    // 1. Crear el recurso
    const resource = await this.resourceRepo.save(this.resourceRepo.create(dto));

    // 2. Auto-crear la credencial vacía
    // ⚠️ Ajusta 'pass' vs 'encryptedPass' según tu DTO
    await this.credentialsService.create({
      resId: resource.id,
      user: 'Por asignar',
      pass: 'N/A',
      expiryDays: 90,
    });

    return resource;
  }

  async update(id: number, dto: Partial<CreateResourceDto>) {
    const r = await this.findOne(id);
    Object.assign(r, dto);
    return this.resourceRepo.save(r);
  }

  async remove(id: number) {
    const r = await this.findOne(id);
    return this.resourceRepo.remove(r);
  }
}