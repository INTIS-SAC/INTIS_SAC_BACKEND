import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { Credential } from './entities/credential.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CredentialsService {
  private aesKey: Buffer;
  private aesIv: Buffer;

  constructor(
    @InjectRepository(Credential)
    private credRepo: Repository<Credential>,
    private config: ConfigService,
    private audit: AuditService,
  ) {
    this.aesKey = Buffer.from(config.get<string>('AES_KEY'), 'hex');
    this.aesIv = Buffer.from(config.get<string>('AES_IV'), 'hex');
  }

  encrypt(text: string): string {
    const cipher = crypto.createCipheriv('aes-256-cbc', this.aesKey, this.aesIv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return encrypted.toString('hex');
  }

  decrypt(encryptedHex: string): string {
    const decipher = crypto.createDecipheriv('aes-256-cbc', this.aesKey, this.aesIv);
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  async findAll() {
    const creds = await this.credRepo.find({ relations: ['resource'] });
    return creds.map((c) => ({
      id: c.id,
      resId: c.resId,
      resName: c.resource?.name,
      user: c.user,
      expiryDays: c.expiryDays,
    }));
  }

  async reveal(id: number, userId: number) {
    const cred = await this.credRepo.findOne({
      where: { id },
      relations: ['resource'],
    });
    if (!cred) throw new NotFoundException('Credencial no encontrada');

    await this.audit.log(
      userId,
      `ALERTA: Técnico solicitó revelar credencial del recurso "${cred.resource?.name}". Acción registrada.`,
      'warning',
    );

    return {
      id: cred.id,
      resName: cred.resource?.name,
      user: cred.user,
      pass: this.decrypt(cred.encryptedPass),
    };
  }

  async create(data: {
    resId: number;
    user: string;
    pass: string;
    expiryDays?: number;
  }) {
    const cred = this.credRepo.create({
      resId: data.resId,
      user: data.user,
      encryptedPass: this.encrypt(data.pass),
      expiryDays: data.expiryDays ?? 90,
    });
    return this.credRepo.save(cred);
  }
}