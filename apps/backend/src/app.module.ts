import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import typeorm from './config/typeorm';
import { CognitoModule } from './aws/cognito/cognito.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { MatchesModule } from './matches/matches.module';
import { CoordinatorsModule } from './coordinators/coordinators.module';
import { VolunteersModule } from './volunteers/volunteers.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OwnersModule } from './owners/owners.module';
import { AnimalsModule } from './animals/animals.module';
import { StaffModule } from './staff/staff.module';
import { AuthModule } from './auth/auth.module';
import { JobsModule } from './jobs/jobs.module';
import { APP_GUARD } from '@nestjs/core';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { AuthThenRateLimitGuard } from './rate-limit/auth-then-rate-limit.guard';

/**
 * Root module. Registers AuthThenRateLimitGuard as the app's only global guard:
 * it runs CognitoJWTGuard (from CognitoModule), then RateLimitGuard (from
 * RateLimitModule), so every route requires a login unless marked @Public(),
 * and every route is rate limited.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [typeorm],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        configService.getOrThrow('typeorm'),
    }),
    ScheduleModule.forRoot(),
    CognitoModule,
    RateLimitModule,
    RecommendationsModule,
    MatchesModule,
    CoordinatorsModule,
    VolunteersModule,
    NotificationsModule,
    OwnersModule,
    AnimalsModule,
    StaffModule,
    AuthModule,
    JobsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: AuthThenRateLimitGuard }],
})
export class AppModule {}
