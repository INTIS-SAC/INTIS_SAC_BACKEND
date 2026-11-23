import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { ClientsService } from './clients/clients.service';
import { ResourcesService } from './resources/resources.service';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const users = app.get(UsersService);
  const clients = app.get(ClientsService);
  const resources = app.get(ResourcesService);

  const c1 = await clients.create({
    name: 'INTIS SAC (Interno)',
    sector: 'Tecnología',
    areas: 'TI, Soporte, RRHH',
  }).catch(() => null);

  await clients.create({
    name: 'Cliente A Corp',
    sector: 'Finanzas',
    areas: 'Operaciones, Sistemas',
  }).catch(() => null);

  await users.create({
    name: 'Admin Sistema',
    email: 'admin@intis.com',
    password: 'admin123',
    role: 'Administrador',
    date: new Date().toISOString().split('T')[0],
    area: 'TI',
    cargo: 'Administrador TI',
  }).catch((e) => console.log('Admin ya existe:', e.message));

  await users.create({
    name: 'Ana Silva',
    email: 'tecnico@intis.com',
    password: 'tecnico123',
    role: 'Técnico',
    date: new Date().toISOString().split('T')[0],
    area: 'Soporte',
    cargo: 'Técnico L2',
  }).catch((e) => console.log('Técnico ya existe:', e.message));

  if (c1) {
    await resources.create({
      name: 'Firewall Perimetral HQ',
      clientId: c1.id,
      type: 'Red',
      crit: 'Alta',
    }).catch((e) => console.log('Recurso ya existe:', e.message));
  }

  console.log('✅ Seed completado');
  await app.close();
}

seed().catch((e) => {
  console.error('❌ Seed error:', e);
  process.exit(1);
});