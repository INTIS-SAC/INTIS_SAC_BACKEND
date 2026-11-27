import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { ClientsService } from './clients/clients.service';
import { ResourcesService } from './resources/resources.service'; // ⚠️ asegúrate que existe

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const users = app.get(UsersService);
  const clients = app.get(ClientsService);
  const resources = app.get(ResourcesService);

  try {
    // ---------- CLIENTES ----------
    const c1 = await clients.create({
      name: 'INTIS SAC (Interno)',
      sector: 'Tecnología',
      areas: 'TI, Soporte, RRHH, Administración',
    });
    console.log('✅ Cliente 1:', c1.name);

    const c2 = await clients.create({
      name: 'Cliente A Corp',
      sector: 'Finanzas',
      areas: 'Operaciones, Sistemas, Caja',
    });
    console.log('✅ Cliente 2:', c2.name);

    const c3 = await clients.create({
      name: 'Empresa B S.A.',
      sector: 'Retail',
      areas: 'Ventas, Logística, Almacén',
    });
    console.log('✅ Cliente 3:', c3.name);

    // ---------- USUARIOS ----------
    // ⚠️ password en TEXTO PLANO. El @BeforeInsert lo hashea.
    const u1 = await users.create({
      name: 'Admin Sistema',
      email: 'admin@intis.com',
      password: 'admin123',
      role: 'Administrador',
      date: new Date().toISOString().split('T')[0],
      clientName: 'INTIS SAC (Interno)',
      area: 'TI',
      cargo: 'Administrador TI',
    });
    console.log('✅ Admin:', u1.email);

    const u2 = await users.create({
      name: 'Ana Silva',
      email: 'tecnico@intis.com',
      password: 'admin123',
      role: 'Técnico',
      date: new Date().toISOString().split('T')[0],
      clientName: 'INTIS SAC (Interno)',
      area: 'Soporte',
      cargo: 'Técnico L2',
    });
    console.log('✅ Técnico:', u2.email);

    const u3 = await users.create({
      name: 'Luis Rivas',
      email: 'auditor@intis.com',
      password: 'admin123',
      role: 'Auditor',
      date: new Date().toISOString().split('T')[0],
      clientName: 'Cliente A Corp',
      area: 'Auditoría',
      cargo: 'Auditor Interno',
    });
    console.log('✅ Auditor:', u3.email);

    const u4 = await users.create({
      name: 'María Torres',
      email: 'solicitante@intis.com',
      password: 'admin123',
      role: 'Solicitante',
      date: new Date().toISOString().split('T')[0],
      clientName: 'Empresa B S.A.',
      area: 'Ventas',
      cargo: 'Analista',
    });
    console.log('✅ Solicitante:', u4.email);

    // ---------- RECURSOS ----------
    await resources.create({
      name: 'Firewall Perimetral HQ',
      clientId: c1.id,
      type: 'Red',
      crit: 'Alta',
    });
    await resources.create({
      name: 'Servidor AD Central',
      clientId: c2.id,
      type: 'Sistemas',
      crit: 'Alta',
    });
    await resources.create({
      name: 'CCTV Recepción',
      clientId: c3.id,
      type: 'Cámaras',
      crit: 'Media',
    });
    await resources.create({
      name: 'Servidor Correo Exchange',
      clientId: c1.id,
      type: 'Correo',
      crit: 'Alta',
    });
    await resources.create({
      name: 'Impresora Piso 2',
      clientId: c2.id,
      type: 'Impresoras',
      crit: 'Baja',
    });
    await resources.create({
      name: 'Carpeta Contable',
      clientId: c3.id,
      type: 'Carpetas compartidas',
      crit: 'Media',
    });
    console.log('✅ 6 recursos creados');

    console.log('\n🎉 Seed completado con éxito');
  } catch (err: any) {
    console.error('❌ Seed error:', err?.message ?? err);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

seed();