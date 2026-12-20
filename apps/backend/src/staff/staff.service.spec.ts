import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StaffService } from './staff.service';
import { FosterStaff } from './staff.entity';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { ConfirmStaffDto } from './dtos/confirm-staff.dto';
import { CognitoService } from '../aws/cognito/cognito.service';
import { CognitoRole } from '../aws/cognito/cognito.types';
import { Homebase } from '../types';
import { StaffType } from './staff.types';
import { CoordinatorsService } from '../coordinators/coordinators.service';
import { FosterCoordinator } from '../coordinators/coordinators.entity';
import { EmailsService } from '../aws/ses/email.service';
import { coordinatorGainedStaffEmail } from '../coordinators/emails/coordinatorGainedStaff';
import { coordinatorLostStaffEmail } from '../coordinators/emails/coordinatorLostStaff';

describe('StaffService', () => {
  let service: StaffService;
  let repo: jest.Mocked<Repository<FosterStaff>>;
  let transactionManager: { findOne: jest.Mock; save: jest.Mock };
  let transaction: jest.Mock;
  let cognitoService: jest.Mocked<CognitoService>;
  let coordinatorsService: {
    findActiveByIdsOrFail: jest.Mock;
    findByIdsOrFail: jest.Mock;
  };
  let emailsService: { sendEmail: jest.Mock };
  let loggerSpy: jest.SpyInstance;

  const dto = {
    firstName: 'Jane',
    lastName: 'Doe',
    phone: '+16175551234',
    secondaryPhone: null,
    email: 'jane.doe@mspca.org',
    password: 'Str0ng!Password',
    address: '123 Main St',
    city: 'Boston',
    zipcode: '02101',
    homebase: Homebase.BOSTON,
    notes: null,
    staffType: StaffType.SHELTER,
  } as CreateStaffDto;

  const confirmDto = {
    email: dto.email,
    code: '123456',
  } as ConfirmStaffDto;

  const staff = {
    staffId: 1,
    firstName: dto.firstName,
    lastName: dto.lastName,
    phone: dto.phone,
    secondaryPhone: dto.secondaryPhone,
    email: dto.email,
    address: dto.address,
    city: dto.city,
    zipcode: dto.zipcode,
    homebase: dto.homebase,
    notes: dto.notes,
    staffType: dto.staffType,
    active: true,
    mostRecentWaiverSigned: true,
    cognitoSub: 'cognito-sub-123',
    assignedCoordinators: [],
  } as FosterStaff;

  beforeEach(async () => {
    transactionManager = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    transaction = jest
      .fn()
      .mockImplementation(
        (callback: (manager: typeof transactionManager) => Promise<unknown>) =>
          callback(transactionManager),
      );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        {
          provide: getRepositoryToken(FosterStaff),
          useValue: {
            findOneBy: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            manager: { transaction },
          },
        },
        {
          provide: CognitoService,
          useValue: {
            signUpUser: jest.fn(),
            confirmUser: jest.fn(),
            deleteUser: jest.fn(),
          },
        },
        {
          provide: CoordinatorsService,
          useValue: {
            findActiveByIdsOrFail: jest.fn(),
            findByIdsOrFail: jest.fn(),
          },
        },
        {
          provide: EmailsService,
          useValue: { sendEmail: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(StaffService);
    repo = module.get(getRepositoryToken(FosterStaff));
    cognitoService = module.get(CognitoService);
    coordinatorsService = module.get(CoordinatorsService);
    emailsService = module.get(EmailsService);

    loggerSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('create', () => {
    it('signs up with Cognito before saving', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('cognito-sub-123');
      repo.save.mockResolvedValue(staff);

      const result = await service.create(dto);

      expect(repo.findOneBy).toHaveBeenCalledWith({
        email: dto.email,
      });

      expect(cognitoService.signUpUser).toHaveBeenCalledWith({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        password: dto.password,
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          email: dto.email,
          active: true,
          mostRecentWaiverSigned: true,
          cognitoSub: 'cognito-sub-123',
        }),
      );

      expect(repo.save.mock.calls[0][0]).not.toHaveProperty('password');
      expect(result).toBe(staff);
    });

    it('saves with an empty coordinator list', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('cognito-sub-123');
      repo.save.mockResolvedValue(staff);

      await service.create(dto);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ assignedCoordinators: [] }),
      );
    });

    it('rejects duplicate staff members', async () => {
      repo.findOneBy.mockResolvedValue(staff);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);

      expect(cognitoService.signUpUser).not.toHaveBeenCalled();
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('does not save if Cognito sign-up fails', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockRejectedValue(
        new ConflictException('Cognito user already exists'),
      );

      await expect(service.create(dto)).rejects.toThrow(ConflictException);

      expect(repo.save).not.toHaveBeenCalled();
    });

    it('deletes the Cognito user when saving fails and logs the error', async () => {
      const databaseError = new Error('Database error');

      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('sub-123');
      repo.save.mockRejectedValue(databaseError);
      cognitoService.deleteUser.mockResolvedValue(undefined);

      await expect(service.create(dto)).rejects.toThrow(
        InternalServerErrorException,
      );

      expect(cognitoService.deleteUser).toHaveBeenCalledWith(dto.email);

      expect(loggerSpy).toHaveBeenCalledWith(
        `Failed to save staff member ${dto.email}`,
        databaseError,
      );
    });

    it('returns a server error and logs when Cognito cleanup fails', async () => {
      const databaseError = new Error('Database error');
      const cleanupError = new Error('Cleanup failed');

      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('sub-123');
      repo.save.mockRejectedValue(databaseError);
      cognitoService.deleteUser.mockRejectedValue(cleanupError);

      await expect(service.create(dto)).rejects.toThrow(
        InternalServerErrorException,
      );

      expect(cognitoService.deleteUser).toHaveBeenCalledWith(dto.email);

      expect(loggerSpy).toHaveBeenCalledWith(
        `Failed to save staff member ${dto.email}`,
        databaseError,
      );

      expect(loggerSpy).toHaveBeenCalledWith(
        `Created Cognito user sub-123 for ${dto.email}, but failed to save the staff member or delete the Cognito user`,
      );
    });
  });

  describe('confirm', () => {
    it('confirms an existing staff member', async () => {
      repo.findOneBy.mockResolvedValue(staff);
      cognitoService.confirmUser.mockResolvedValue(undefined);

      await expect(service.confirm(confirmDto)).resolves.toBeUndefined();

      expect(repo.findOneBy).toHaveBeenCalledWith({
        email: confirmDto.email,
      });

      expect(cognitoService.confirmUser).toHaveBeenCalledWith(
        confirmDto.email,
        confirmDto.code,
        CognitoRole.Staff,
      );
    });

    it('rejects confirmation when the staff member does not exist', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.confirm(confirmDto)).rejects.toThrow(
        NotFoundException,
      );

      expect(cognitoService.confirmUser).not.toHaveBeenCalled();
    });

    it('propagates errors from Cognito', async () => {
      const error = new BadRequestException('Invalid verification code');

      repo.findOneBy.mockResolvedValue(staff);
      cognitoService.confirmUser.mockRejectedValue(error);

      await expect(service.confirm(confirmDto)).rejects.toBe(error);

      expect(cognitoService.confirmUser).toHaveBeenCalledWith(
        confirmDto.email,
        confirmDto.code,
        CognitoRole.Staff,
      );
    });
  });

  describe('findByCognitoSubOrFail', () => {
    it('returns the staff member with the matching Cognito sub', async () => {
      repo.findOne.mockResolvedValue(staff);

      const result = await service.findByCognitoSubOrFail('cognito-sub-123');

      expect(repo.findOne).toHaveBeenCalledWith({
        where: { cognitoSub: 'cognito-sub-123' },
        relations: ['assignedCoordinators'],
      });
      expect(result).toBe(staff);
    });

    it('throws NotFoundException when no staff member has the Cognito sub', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(
        service.findByCognitoSubOrFail('unknown-sub'),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException without querying when the sub is empty', async () => {
      await expect(service.findByCognitoSubOrFail('')).rejects.toThrow(
        NotFoundException,
      );

      expect(repo.findOne).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('deactivates an active staff member', async () => {
      repo.findOne.mockResolvedValue({ ...staff });
      repo.save.mockImplementation(async (value) => value as FosterStaff);

      const result = await service.deactivate(1);

      expect(result.active).toBe(false);
      expect(repo.save).toHaveBeenCalled();
    });

    it('rejects an already inactive staff member', async () => {
      repo.findOne.mockResolvedValue({
        ...staff,
        active: false,
      });

      await expect(service.deactivate(1)).rejects.toThrow(BadRequestException);
    });
  });

  describe('activate', () => {
    it('activates an inactive staff member', async () => {
      repo.findOne.mockResolvedValue({
        ...staff,
        active: false,
      });
      repo.save.mockImplementation(async (value) => value as FosterStaff);

      const result = await service.activate(1);

      expect(result.active).toBe(true);
    });

    it('rejects an already active staff member', async () => {
      repo.findOne.mockResolvedValue({ ...staff });

      await expect(service.activate(1)).rejects.toThrow(BadRequestException);
    });

    it('rejects a missing staff member', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.activate(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateAssignedCoordinators', () => {
    const senderEmail = process.env.AWS_SES_SENDER_EMAIL ?? '';

    const oldCoordinator = {
      coordinatorId: 1,
      email: 'old@mspca.org',
      active: true,
    } as FosterCoordinator;

    const inactiveCoordinator = {
      coordinatorId: 4,
      email: 'inactive@mspca.org',
      active: false,
    } as FosterCoordinator;

    const keptCoordinator = {
      coordinatorId: 5,
      email: 'kept@mspca.org',
      active: true,
    } as FosterCoordinator;

    const newCoordinators = [
      {
        coordinatorId: 2,
        firstName: 'Cora',
        lastName: 'Two',
        email: 'two@mspca.org',
        active: true,
      },
      {
        coordinatorId: 3,
        firstName: 'Cole',
        lastName: 'Three',
        email: 'three@mspca.org',
        active: true,
      },
    ] as FosterCoordinator[];

    const manyCoordinators = Array.from(
      { length: 51 },
      (_, index) =>
        ({
          coordinatorId: index + 10,
          email: `coordinator${index + 1}@mspca.org`,
          active: true,
        } as FosterCoordinator),
    );

    it('adds and removes coordinators, saves, and emails the affected coordinators', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [
          oldCoordinator,
          inactiveCoordinator,
          keptCoordinator,
        ],
      });
      coordinatorsService.findActiveByIdsOrFail.mockResolvedValue(
        newCoordinators,
      );
      coordinatorsService.findByIdsOrFail.mockResolvedValue([
        oldCoordinator,
        inactiveCoordinator,
      ]);
      transactionManager.save.mockImplementation(
        async (value) => value as FosterStaff,
      );

      const result = await service.updateAssignedCoordinators(1, {
        added: [2, 3],
        removed: [1, 4],
      });

      const expectedCoordinators = [keptCoordinator, ...newCoordinators];
      expect(result.assignedCoordinators).toEqual(expectedCoordinators);
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(transactionManager.findOne).toHaveBeenNthCalledWith(
        1,
        FosterStaff,
        {
          where: { staffId: 1 },
          lock: { mode: 'pessimistic_write' },
        },
      );
      expect(transactionManager.findOne).toHaveBeenNthCalledWith(
        2,
        FosterStaff,
        {
          where: { staffId: 1 },
          relations: ['assignedCoordinators'],
        },
      );
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledTimes(
        1,
      );
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledWith(
        [2, 3],
        transactionManager,
      );
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [2, 3, 1, 4],
        transactionManager,
      );
      expect(transactionManager.save).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: 1,
          assignedCoordinators: expectedCoordinators,
        }),
      );
      expect(emailsService.sendEmail).toHaveBeenCalledTimes(2);
      expect(emailsService.sendEmail).toHaveBeenNthCalledWith(1, {
        toEmail: senderEmail,
        ccEmails: ['old@mspca.org'],
        ...coordinatorLostStaffEmail(result),
      });
      expect(emailsService.sendEmail).toHaveBeenNthCalledWith(2, {
        toEmail: senderEmail,
        ccEmails: ['two@mspca.org', 'three@mspca.org'],
        ...coordinatorGainedStaffEmail(result),
      });
      expect(emailsService.sendEmail).not.toHaveBeenCalledWith(
        expect.objectContaining({ toEmail: staff.email }),
      );
      expect(loggerSpy).not.toHaveBeenCalled();
    });

    it('only removes and emails the removed coordinator when nothing is added', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator, keptCoordinator],
      });
      coordinatorsService.findByIdsOrFail.mockResolvedValue([oldCoordinator]);
      transactionManager.save.mockImplementation(
        async (value) => value as FosterStaff,
      );

      const result = await service.updateAssignedCoordinators(1, {
        removed: [1],
      });

      expect(result.assignedCoordinators).toEqual([keptCoordinator]);
      expect(coordinatorsService.findActiveByIdsOrFail).not.toHaveBeenCalled();
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [1],
        transactionManager,
      );
      expect(transactionManager.save).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: 1,
          assignedCoordinators: [keptCoordinator],
        }),
      );
      expect(emailsService.sendEmail).toHaveBeenCalledTimes(1);
      expect(emailsService.sendEmail).toHaveBeenCalledWith({
        toEmail: senderEmail,
        ccEmails: ['old@mspca.org'],
        ...coordinatorLostStaffEmail(result),
      });
    });

    it('sends coordinator emails in batches of 49 plus the sender', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: manyCoordinators,
      });
      coordinatorsService.findByIdsOrFail.mockResolvedValue(manyCoordinators);
      transactionManager.save.mockImplementation(
        async (value) => value as FosterStaff,
      );

      const result = await service.updateAssignedCoordinators(1, {
        removed: manyCoordinators.map(
          (coordinator) => coordinator.coordinatorId,
        ),
      });

      expect(result.assignedCoordinators).toEqual([]);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        manyCoordinators.map((coordinator) => coordinator.coordinatorId),
        transactionManager,
      );
      expect(transactionManager.save).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: 1,
          assignedCoordinators: [],
        }),
      );
      expect(emailsService.sendEmail).toHaveBeenCalledTimes(2);
      expect(emailsService.sendEmail).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          ccEmails: manyCoordinators
            .slice(0, 49)
            .map((coordinator) => coordinator.email),
        }),
      );
      expect(emailsService.sendEmail).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          ccEmails: manyCoordinators
            .slice(49)
            .map((coordinator) => coordinator.email),
        }),
      );
    });

    it('returns a missing staff error before looking up coordinators', async () => {
      transactionManager.findOne.mockResolvedValue(null);

      await expect(
        service.updateAssignedCoordinators(999, { added: [999] }),
      ).rejects.toThrow(
        new NotFoundException('Staff member with ID 999 not found'),
      );

      expect(transaction).toHaveBeenCalledTimes(1);
      expect(transactionManager.findOne).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).not.toHaveBeenCalled();
      expect(coordinatorsService.findActiveByIdsOrFail).not.toHaveBeenCalled();
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('does not save or email when the staff member is inactive', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        active: false,
      });
      coordinatorsService.findActiveByIdsOrFail.mockResolvedValue(
        newCoordinators,
      );

      await expect(
        service.updateAssignedCoordinators(1, { added: [2, 3] }),
      ).rejects.toThrow(
        new BadRequestException('Staff member with ID 1 is not active'),
      );
      expect(transactionManager.findOne).toHaveBeenCalledTimes(1);
      expect(transactionManager.findOne).toHaveBeenCalledWith(FosterStaff, {
        where: { staffId: 1 },
        lock: { mode: 'pessimistic_write' },
      });
      expect(coordinatorsService.findActiveByIdsOrFail).not.toHaveBeenCalled();
      expect(coordinatorsService.findByIdsOrFail).not.toHaveBeenCalled();
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('does not save or email when an ID is both added and removed', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator],
      });
      coordinatorsService.findActiveByIdsOrFail.mockResolvedValue(
        newCoordinators,
      );

      await expect(
        service.updateAssignedCoordinators(1, {
          added: [2, 3],
          removed: [1, 2],
        }),
      ).rejects.toThrow(
        new BadRequestException(
          'Coordinator IDs cannot be both added and removed: 2',
        ),
      );
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(coordinatorsService.findActiveByIdsOrFail).not.toHaveBeenCalled();
      expect(coordinatorsService.findByIdsOrFail).not.toHaveBeenCalled();
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('does not save or email when an added coordinator is already assigned', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator],
      });
      coordinatorsService.findActiveByIdsOrFail.mockResolvedValue([
        oldCoordinator,
        newCoordinators[0],
      ]);

      await expect(
        service.updateAssignedCoordinators(1, { added: [1, 2] }),
      ).rejects.toThrow(
        new BadRequestException(
          'Coordinators with IDs already assigned to staff member 1: 1',
        ),
      );
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [1, 2],
        transactionManager,
      );
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledTimes(
        1,
      );
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledWith(
        [1, 2],
        transactionManager,
      );
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('does not save or email when a removed coordinator is not assigned', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator],
      });
      coordinatorsService.findByIdsOrFail.mockResolvedValue([
        oldCoordinator,
        { coordinatorId: 9 } as FosterCoordinator,
      ]);

      await expect(
        service.updateAssignedCoordinators(1, { removed: [1, 9] }),
      ).rejects.toThrow(
        new BadRequestException(
          'Coordinators with IDs not assigned to staff member 1: 9',
        ),
      );
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [1, 9],
        transactionManager,
      );
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('returns not found when a removed coordinator does not exist', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator],
      });
      coordinatorsService.findByIdsOrFail.mockRejectedValue(
        new NotFoundException('Coordinators with IDs not found: 9'),
      );

      await expect(
        service.updateAssignedCoordinators(1, { removed: [9] }),
      ).rejects.toThrow(
        new NotFoundException('Coordinators with IDs not found: 9'),
      );
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [9],
        transactionManager,
      );
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(transactionManager.save).not.toHaveBeenCalled();
      expect(emailsService.sendEmail).not.toHaveBeenCalled();
    });

    it('still sends the other emails and logs when one email fails', async () => {
      const error = new Error('SES down');
      transactionManager.findOne.mockResolvedValue({
        ...staff,
        assignedCoordinators: [oldCoordinator],
      });
      coordinatorsService.findActiveByIdsOrFail.mockResolvedValue(
        newCoordinators,
      );
      coordinatorsService.findByIdsOrFail.mockResolvedValue([
        oldCoordinator,
        ...newCoordinators,
      ]);
      transactionManager.save.mockImplementation(
        async (value) => value as FosterStaff,
      );
      emailsService.sendEmail
        .mockRejectedValueOnce(error)
        .mockResolvedValue(undefined);

      const result = await service.updateAssignedCoordinators(1, {
        added: [2, 3],
        removed: [1],
      });

      expect(result.assignedCoordinators).toEqual(newCoordinators);
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledTimes(
        1,
      );
      expect(coordinatorsService.findActiveByIdsOrFail).toHaveBeenCalledWith(
        [2, 3],
        transactionManager,
      );
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledTimes(1);
      expect(coordinatorsService.findByIdsOrFail).toHaveBeenCalledWith(
        [2, 3, 1],
        transactionManager,
      );
      expect(transactionManager.save).toHaveBeenCalledTimes(1);
      expect(emailsService.sendEmail).toHaveBeenCalledTimes(2);
      expect(emailsService.sendEmail).toHaveBeenNthCalledWith(2, {
        toEmail: senderEmail,
        ccEmails: ['two@mspca.org', 'three@mspca.org'],
        ...coordinatorGainedStaffEmail(result),
      });
      expect(emailsService.sendEmail).not.toHaveBeenCalledWith(
        expect.objectContaining({ toEmail: staff.email }),
      );
      expect(loggerSpy).toHaveBeenCalledTimes(1);
      expect(loggerSpy).toHaveBeenCalledWith(
        'Failed to send "Staff member no longer assigned to you" email for staff member: { staffId: 1 }',
        error,
      );
    });
  });
});
