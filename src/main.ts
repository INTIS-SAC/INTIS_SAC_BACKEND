import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ─── Helmet: cabeceras HTTP de seguridad (OWASP A05) ───
  app.use(
    helmet({
      contentSecurityPolicy: false, // Desactivado para que Angular cargue sin problemas
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.setGlobalPrefix('api');

  // ─── CORS: Permitir tu frontend en Cloudflare y desarrollo local ───
  app.enableCors({
    origin: [
      'http://localhost:4200', // Desarrollo local
      'https://intis-corp-frontend.keanob-2005.workers.dev', // Tu frontend en producción
    ],
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization',
  });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  // ─── CRÍTICO PARA RENDER: Usar el puerto dinámico y escuchar en 0.0.0.0 ───
  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  
  console.log(`🚀 INTIS CORP API corriendo en el puerto ${port}`);
}

bootstrap();