import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  DISPATCH_SECRET_HEADER,
  NotificationsDispatchGuard,
} from './notifications.dispatch.guard';

const SECRET = 'a-very-secret-value';

const contextWith = (headers: Record<string, string>) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ get: (name: string) => headers[name] }),
    }),
  } as unknown as ExecutionContext);

describe('NotificationsDispatchGuard', () => {
  let guard: NotificationsDispatchGuard;
  let originalSecret: string | undefined;

  beforeEach(() => {
    originalSecret = process.env.NOTIFICATIONS_DISPATCH_SECRET;
    process.env.NOTIFICATIONS_DISPATCH_SECRET = SECRET;
    guard = new NotificationsDispatchGuard();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.NOTIFICATIONS_DISPATCH_SECRET;
    } else {
      process.env.NOTIFICATIONS_DISPATCH_SECRET = originalSecret;
    }
  });

  it('allows a request presenting the configured secret', () => {
    expect(
      guard.canActivate(contextWith({ [DISPATCH_SECRET_HEADER]: SECRET })),
    ).toBe(true);
  });

  it.each([
    ['a wrong secret', { [DISPATCH_SECRET_HEADER]: 'nope' }],
    [
      'a secret of matching length',
      { [DISPATCH_SECRET_HEADER]: 'b'.repeat(SECRET.length) },
    ],
  ])('rejects %s as an invalid secret', (_label, headers) => {
    expect(() => guard.canActivate(contextWith(headers))).toThrow(
      new UnauthorizedException('Invalid dispatch secret'),
    );
  });

  it('rejects a request with no secret header', () => {
    expect(() => guard.canActivate(contextWith({}))).toThrow(
      new UnauthorizedException(`Missing ${DISPATCH_SECRET_HEADER} header`),
    );
  });

  it('uses the same header name as the dispatch Lambda', () => {
    const lambda = readFileSync(
      join(__dirname, '../aws/scheduler/lambda/notif/index.mjs'),
      'utf8',
    );

    expect(lambda).toContain(
      `const DISPATCH_SECRET_HEADER = '${DISPATCH_SECRET_HEADER}';`,
    );
  });
});
