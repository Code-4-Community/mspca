import { NotificationsModule } from './notifications.module';

// VolunteersModule reaches CognitoModule, whose guard imports jwks-rsa. Its ESM
// `jose` dependency cannot be parsed by Jest, so it is stubbed out here.
jest.mock('jwks-rsa', () => ({ __esModule: true, default: jest.fn() }));

describe('NotificationsModule', () => {
  const REQUIRED = [
    'AWS_REGION',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_SES_SENDER_EMAIL',
    'AWS_NOTIFICATION_DISPATCH_LAMBDA_ARN',
    'AWS_SCHEDULER_ROLE_ARN',
    'NOTIFICATIONS_DISPATCH_SECRET',
  ] as const;

  const originalEnv: Record<string, string | undefined> = {};
  let module: NotificationsModule;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    for (const name of REQUIRED) {
      originalEnv[name] = process.env[name];
    }

    // Default to a fully-configured setup; individual tests override.
    process.env.AWS_REGION = 'us-east-2';
    process.env.AWS_ACCESS_KEY_ID = 'test-access-key-id';
    process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-access-key';
    process.env.AWS_SES_SENDER_EMAIL = 'sender@example.com';
    process.env.AWS_NOTIFICATION_DISPATCH_LAMBDA_ARN = 'arn:aws:lambda:::fn';
    process.env.AWS_SCHEDULER_ROLE_ARN = 'arn:aws:iam:::role/scheduler';
    process.env.NOTIFICATIONS_DISPATCH_SECRET = 'test-secret';

    module = new NotificationsModule();
    logSpy = jest
      .spyOn(module['logger'], 'log')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    for (const name of REQUIRED) {
      if (originalEnv[name] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = originalEnv[name];
      }
    }
    jest.restoreAllMocks();
  });

  it('logs that notifications are enabled when every var is set', () => {
    module.onModuleInit();

    expect(logSpy).toHaveBeenCalledWith('Notifications enabled');
  });

  it('throws naming every missing var and does not log enabled', () => {
    delete process.env.AWS_REGION;
    delete process.env.NOTIFICATIONS_DISPATCH_SECRET;

    expect(() => module.onModuleInit()).toThrow(
      new Error(
        'Notifications misconfigured: missing env vars (AWS_REGION, NOTIFICATIONS_DISPATCH_SECRET)',
      ),
    );
    expect(logSpy).not.toHaveBeenCalled();
  });
});
