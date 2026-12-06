import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { RateLimitGuard } from './rate-limit.guard';
import { DEFAULT_THROTTLERS } from './rate-limit.utils';

/**
 * Sets up rate limiting: registers the default throttler and provides
 * RateLimitGuard. It doesn't depend on authentication, so it can be used
 * without CognitoModule. AppModule combines the two in its global guard,
 * AuthThenRateLimitGuard.
 */
@Module({
  imports: [ThrottlerModule.forRoot(DEFAULT_THROTTLERS)],
  providers: [RateLimitGuard],
  exports: [RateLimitGuard],
})
export class RateLimitModule {}
