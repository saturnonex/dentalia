import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { AppConfig } from './config/app-config.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  setupApp(app);
  const config = app.get(AppConfig);
  await app.listen(config.port);
  Logger.log(`API escuchando en el puerto ${config.port}`, 'Bootstrap');
}

await bootstrap();
