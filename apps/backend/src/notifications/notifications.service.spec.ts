import { Test, TestingModule } from '@nestjs/testing';
import { InternalServerErrorException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { AMAZON_SCHEDULER_CLIENT } from '../aws/scheduler/awsSchedulerClient.factory';
import { SchedulerService } from '../aws/scheduler/scheduler.service';
import { EmailsService } from '../aws/ses/email.service';
import { VolunteersService } from '../volunteers/volunteers.service';
import { FosterVolunteer } from '../volunteers/volunteers.entity';
import { FosterType } from '../volunteers/volunteers.types';
import { CreateBulkNotificationDto } from './dtos/create-bulk-notification.dto';

const SENDER = 'sender@mspca.org';

/** Builds `count` volunteers with distinct emails. */
const volunteers = (count: number) =>
  Array.from(
    { length: count },
    (_, i) => ({ email: `volunteer${i}@example.com` } as FosterVolunteer),
  );

describe('NotificationsService', () => {
  let service: NotificationsService;
  let emailsService: { sendEmail: jest.Mock };
  let volunteersService: { findActiveByFosterTypes: jest.Mock };
  let scheduler: { send: jest.Mock };

  const dto = {
    subject: 'Fosters needed',
    body: '<p>Please help.</p>',
    filters: [],
  } as CreateBulkNotificationDto;

  const ENV_VARS = [
    'AWS_SES_SENDER_EMAIL',
    'AWS_NOTIFICATION_DISPATCH_LAMBDA_ARN',
    'AWS_SCHEDULER_ROLE_ARN',
  ] as const;
  const originalEnv: Record<string, string | undefined> = {};

  /** The bccEmails array of each sendEmail call, in order. */
  const sentBatches = (): string[][] =>
    emailsService.sendEmail.mock.calls.map((c) => c[0].bccEmails);

  beforeEach(async () => {
    for (const name of ENV_VARS) {
      originalEnv[name] = process.env[name];
    }

    process.env.AWS_SES_SENDER_EMAIL = SENDER;

    process.env.AWS_NOTIFICATION_DISPATCH_LAMBDA_ARN = 'arn:aws:lambda:::fn';
    process.env.AWS_SCHEDULER_ROLE_ARN = 'arn:aws:iam:::role/scheduler';

    emailsService = { sendEmail: jest.fn().mockResolvedValue(undefined) };
    scheduler = { send: jest.fn().mockResolvedValue({}) };
    volunteersService = {
      findActiveByFosterTypes: jest.fn().mockResolvedValue(volunteers(1)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        // Real SchedulerService over the mocked client, so these tests pin the
        // exact CreateScheduleCommand Scheduler receives.
        SchedulerService,
        { provide: EmailsService, useValue: emailsService },
        { provide: VolunteersService, useValue: volunteersService },
        { provide: AMAZON_SCHEDULER_CLIENT, useValue: scheduler },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => {
    for (const name of ENV_VARS) {
      if (originalEnv[name] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = originalEnv[name];
      }
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendNow', () => {
    it('bccs the recipients and puts the sender in the to slot', async () => {
      volunteersService.findActiveByFosterTypes.mockResolvedValue(
        volunteers(3),
      );

      await service.sendNow(dto);

      expect(emailsService.sendEmail).toHaveBeenCalledTimes(1);
      expect(emailsService.sendEmail).toHaveBeenCalledWith({
        toEmail: SENDER,
        subject: 'Fosters needed',
        bodyHtml: '<p>Please help.</p>',
        bccEmails: [
          'volunteer0@example.com',
          'volunteer1@example.com',
          'volunteer2@example.com',
        ],
      });
    });

    it('passes the filters through to the volunteer lookup', async () => {
      await service.sendNow({
        ...dto,
        filters: [FosterType.DOG, FosterType.CAT],
      });

      expect(volunteersService.findActiveByFosterTypes).toHaveBeenCalledWith([
        FosterType.DOG,
        FosterType.CAT,
      ]);
    });

    it('looks up every active volunteer when no filters are given', async () => {
      await service.sendNow(dto);

      expect(volunteersService.findActiveByFosterTypes).toHaveBeenCalledWith(
        [],
      );
    });

    // SES rejects a message with more than 50 recipients across To, Cc and Bcc,
    // and the sender takes one of those slots, so a batch may hold at most 49.
    it.each([
      [48, [48]],
      [49, [49]],
      [50, [49, 1]],
      [98, [49, 49]],
      [99, [49, 49, 1]],
    ])('splits %i recipients into batches of %j', async (count, expected) => {
      volunteersService.findActiveByFosterTypes.mockResolvedValue(
        volunteers(count),
      );

      await service.sendNow(dto);

      expect(sentBatches().map((b) => b.length)).toEqual(expected);
    });

    it('sends to every recipient exactly once across the batches', async () => {
      volunteersService.findActiveByFosterTypes.mockResolvedValue(
        volunteers(60),
      );

      await service.sendNow(dto);

      expect(sentBatches().flat()).toEqual(volunteers(60).map((v) => v.email));
    });

    it('sends the later batches when an earlier one fails and logs the failures', async () => {
      const errorSpy = jest
        .spyOn(service['logger'], 'error')
        .mockImplementation(() => undefined);
      const warnSpy = jest
        .spyOn(service['logger'], 'warn')
        .mockImplementation(() => undefined);
      const sesError = new Error('SES rejected the send');
      volunteersService.findActiveByFosterTypes.mockResolvedValue(
        volunteers(98),
      );
      emailsService.sendEmail
        .mockRejectedValueOnce(sesError)
        .mockResolvedValueOnce(undefined);

      await expect(service.sendNow(dto)).resolves.toBeUndefined();

      expect(emailsService.sendEmail).toHaveBeenCalledTimes(2);
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        'Bulk notification failed for 49 recipient(s)',
        sesError,
      );
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledWith(
        'Bulk notification partially sent: 49 of 98 recipient(s) not emailed',
      );
    });

    it('fails when every batch fails to send', async () => {
      volunteersService.findActiveByFosterTypes.mockResolvedValue(
        volunteers(98),
      );
      emailsService.sendEmail.mockRejectedValue(
        new Error('SES rejected the send'),
      );

      await expect(service.sendNow(dto)).rejects.toThrow(
        new InternalServerErrorException(
          'Bulk notification failed: none of 98 recipient(s) were emailed',
        ),
      );

      expect(emailsService.sendEmail).toHaveBeenCalledTimes(2);
    });

    it('sends nothing and logs a warning when no volunteers match', async () => {
      const warnSpy = jest
        .spyOn(service['logger'], 'warn')
        .mockImplementation(() => undefined);
      volunteersService.findActiveByFosterTypes.mockResolvedValue([]);

      await service.sendNow(dto);

      expect(emailsService.sendEmail).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledWith(
        'No active Volunteers matched the notification filters. Nothing sent.',
      );
    });
  });

  describe('createBulkNotification', () => {
    const sendAt = new Date('2030-01-01T09:30:00.000Z');

    it('sends immediately and creates no schedule when sendAt is absent', async () => {
      const sendNowSpy = jest
        .spyOn(service, 'sendNow')
        .mockResolvedValue(undefined);

      await expect(
        service.createBulkNotification(dto),
      ).resolves.toBeUndefined();

      expect(sendNowSpy).toHaveBeenCalledTimes(1);
      expect(sendNowSpy).toHaveBeenCalledWith(dto);
      expect(scheduler.send).not.toHaveBeenCalled();
    });

    it('creates a schedule and emails nobody when sendAt is given (assumed to be in the future by the dto validators)', async () => {
      await expect(
        service.createBulkNotification({ ...dto, sendAt }),
      ).resolves.toBeUndefined();

      expect(scheduler.send).toHaveBeenCalledTimes(1);
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
      expect(volunteersService.findActiveByFosterTypes).not.toHaveBeenCalled();
    });

    it('schedules the notification with the right parameters', async () => {
      const scheduleOnceSpy = jest.spyOn(
        service['schedulerService'],
        'scheduleOnce',
      );

      await service.createBulkNotification({
        ...dto,
        sendAt,
        filters: [FosterType.DOG],
      });

      expect(scheduleOnceSpy).toHaveBeenCalledTimes(1);
      expect(scheduleOnceSpy).toHaveBeenCalledWith({
        // The backend's IAM policy only allows creating schedules named notification-*
        name: expect.stringMatching(/^notification-/),
        at: sendAt,
        targetArn: 'arn:aws:lambda:::fn',
        roleArn: 'arn:aws:iam:::role/scheduler',
        // Only the filters are stored, never the resolved recipients, so Volunteers
        // who go inactive before sendAt are left out when the dispatch runs
        input: {
          subject: 'Fosters needed',
          body: '<p>Please help.</p>',
          filters: [FosterType.DOG],
        },
        // Scheduler's default is up to 185 retries over 24 hours
        retryPolicy: {
          MaximumRetryAttempts: 2,
          MaximumEventAgeInSeconds: 600,
        },
      });
    });

    it('logs and throws when the scheduler rejects the schedule', async () => {
      const errorSpy = jest
        .spyOn(service['logger'], 'error')
        .mockImplementation(() => undefined);
      const schedulerError = new Error('AccessDenied');
      scheduler.send.mockRejectedValueOnce(schedulerError);

      await expect(
        service.createBulkNotification({ ...dto, sendAt }),
      ).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to schedule bulk notification',
        ),
      );

      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to schedule bulk notification',
        schedulerError,
      );
    });
  });
});
