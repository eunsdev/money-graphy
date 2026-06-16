import './global/config/load-env'; // ⚠️ 반드시 첫 import — 이후 모듈이 env 를 읽기 전에 .env 로드
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app/app.module';
import { ResponseInterceptor } from './global/interceptor/ResponseInterceptor';
import { HttpExceptionFilter } from './global/filter/HttpExceptionFilter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS — Expo 웹 dev 서버(localhost:8081) 등 로컬 오리진 허용.
  // CORS_ORIGINS(.env)에 콤마구분으로 추가 지정 가능. '*' 면 전체 허용.
  const corsEnv = process.env.CORS_ORIGINS?.trim();
  app.enableCors({
    origin:
      corsEnv === '*'
        ? true
        : corsEnv
          ? corsEnv.split(',').map((o) => o.trim())
          : [
              'http://localhost:8081',
              'http://127.0.0.1:8081',
              'http://localhost:19006', // Expo web (구버전 포트)
            ],
    credentials: true,
  });

  // 전역 prefix + URI 버저닝 → /api/v{N}/...
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // 요청 검증 (DTO 의 class-validator 규칙 적용)
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // 응답/에러를 BaseResponse 로 통일
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger (OpenAPI) — http://localhost:{PORT}/docs , JSON: /docs-json
  const swaggerConfig = new DocumentBuilder()
    .setTitle('머니 그라피 API')
    .setDescription('청소년 경제 교육 앱 — REST API 문서')
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token', // @ApiBearerAuth('access-token') 와 매칭
    )
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  Logger.log(`🚀 Application is running on: http://localhost:${port}/api`);
  Logger.log(`📖 Swagger docs: http://localhost:${port}/docs`);
}

bootstrap();
