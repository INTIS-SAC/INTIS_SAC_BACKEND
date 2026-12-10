import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ─── Helmet: cabeceras HTTP de seguridad (OWASP A05) ───
  app.use(
    helmet({
      contentSecurityPolicy: false, // desactivar CSP si Angular corre aparte
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: 'http://localhost:4200',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  await app.listen(3000);
  console.log(' INTIS CORP API en http://localhost:3000/api');
}
bootstrap();