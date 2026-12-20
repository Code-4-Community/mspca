import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { CoordinatorsService } from './coordinators.service';
import { FosterCoordinator } from './coordinators.entity';
import { FosterVolunteer } from '../volunteers/volunteers.entity';
import { FosterStaff } from '../staff/staff.entity';
import { CreateCoordinatorDto } from './dtos/create-coordinator.dto';
import { ConfirmCoordinatorDto } from './dtos/confirm-coordinator.dto';
import { CognitoService } from '../aws/cognito/cognito.service';
import { CognitoRole } from '../aws/cognito/cognito.types';
import { Homebase } from '../types';

describe('CoordinatorsService', () => {
  let service: CoordinatorsService;
  let repo: jest.Mocked<Repository<FosterCoordinator>>;
  let volunteerRepo: jest.Mocked<Repository<FosterVolunteer>>;
  let cognitoService: jest.Mocked<CognitoService>;
  let transactionManager: {
    findOne: jest.Mock;
    createQueryBuilder: jest.Mock;
    save: jest.Mock;
  };
  let managerQueryBuilder: {
    where: jest.Mock;
    orderBy: jest.Mock;
    setLock: jest.Mock;
    innerJoin: jest.Mock;
    andWhere: jest.Mock;
    getMany: jest.Mock;
    getCount: jest.Mock;
  };
  let managerTransaction: jest.Mock;
  let loggerSpy: jest.SpyInstance;

  const dto: CreateCoordinatorDto = {
    firstName: 'Jane',
    lastName: 'Doe',
    phone: '+16175551234',
    secondaryPhone: null,
    email: 'jane.doe@mspca.org',
    password: 'Str0ng!Password',
    homebase: Homebase.BOSTON,
  };

  const confirmDto: ConfirmCoordinatorDto = {
    email: dto.email,
    code: '123456',
  };

  const coordinator = {
    coordinatorId: 1,
    firstName: dto.firstName,
    lastName: dto.lastName,
    phone: dto.phone,
    secondaryPhone: dto.secondaryPhone,
    email: dto.email,
    homebase: dto.homebase,
    active: true,
    cognitoSub: 'cognito-sub-123',
    assignedVolunteers: [],
  } as FosterCoordinator;

  beforeEach(async () => {
    transactionManager = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
      save: jest.fn(),
    };
    managerQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getCount: jest.fn(),
    };
    transactionManager.createQueryBuilder.mockReturnValue(managerQueryBuilder);
    managerTransaction = jest
      .fn()
      .mockImplementation(
        (callback: (manager: typeof transactionManager) => Promise<unknown>) =>
          callback(transactionManager),
      );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoordinatorsService,
        {
          provide: getRepositoryToken(FosterCoordinator),
          useValue: {
            findOneBy: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            save: jest.fn(),
            manager: { transaction: managerTransaction },
          },
        },
        {
          provide: getRepositoryToken(FosterVolunteer),
          useValue: { find: jest.fn() },
        },
        {
          provide: CognitoService,
          useValue: {
            signUpUser: jest.fn(),
            confirmUser: jest.fn(),
            deleteUser: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(CoordinatorsService);
    repo = module.get(getRepositoryToken(FosterCoordinator));
    volunteerRepo = module.get(getRepositoryToken(FosterVolunteer));
    cognitoService = module.get(CognitoService);

    loggerSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('create', () => {
    const bostonVolunteers = [
      { volunteerId: 1, homebase: Homebase.BOSTON },
      { volunteerId: 2, homebase: Homebase.BOSTON },
    ] as FosterVolunteer[];

    beforeEach(() => {
      volunteerRepo.find.mockResolvedValue(bostonVolunteers);
    });

    it('signs up with Cognito before saving', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('cognito-sub-123');
      repo.save.mockResolvedValue(coordinator);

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
          cognitoSub: 'cognito-sub-123',
        }),
      );

      expect(repo.save.mock.calls[0][0]).not.toHaveProperty('password');
      expect(result).toBe(coordinator);
    });

    it("assigns every volunteer at the coordinator's homebase", async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('cognito-sub-123');
      repo.save.mockResolvedValue(coordinator);

      await service.create(dto);

      expect(volunteerRepo.find).toHaveBeenCalledTimes(1);
      expect(volunteerRepo.find).toHaveBeenCalledWith({
        where: { homebase: Homebase.BOSTON },
      });
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ assignedVolunteers: bostonVolunteers }),
      );
    });

    it('saves an empty volunteer list when the homebase has no volunteers', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('cognito-sub-123');
      volunteerRepo.find.mockResolvedValue([]);
      repo.save.mockResolvedValue(coordinator);

      await service.create(dto);

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ assignedVolunteers: [] }),
      );
    });

    it('deletes the Cognito user when the volunteer lookup fails', async () => {
      repo.findOneBy.mockResolvedValue(null);
      cognitoService.signUpUser.mockResolvedValue('sub-123');
      volunteerRepo.find.mockRejectedValue(new Error('Database error'));
      cognitoService.deleteUser.mockResolvedValue(undefined);

      await expect(service.create(dto)).rejects.toThrow(
        InternalServerErrorException,
      );

      expect(cognitoService.deleteUser).toHaveBeenCalledWith(dto.email);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rejects duplicate coordinators', async () => {
      repo.findOneBy.mockResolvedValue(coordinator);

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
        `Failed to save coordinator ${dto.email}`,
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
        `Failed to save coordinator ${dto.email}`,
        databaseError,
      );

      expect(loggerSpy).toHaveBeenCalledWith(
        `Created Cognito user sub-123 for ${dto.email}, but failed to save the coordinator or delete the Cognito user`,
      );
    });
  });

  describe('confirm', () => {
    it('confirms an existing coordinator', async () => {
      repo.findOneBy.mockResolvedValue(coordinator);
      cognitoService.confirmUser.mockResolvedValue(undefined);

      await expect(service.confirm(confirmDto)).resolves.toBeUndefined();

      expect(repo.findOneBy).toHaveBeenCalledWith({
        email: confirmDto.email,
      });

      expect(cognitoService.confirmUser).toHaveBeenCalledWith(
        confirmDto.email,
        confirmDto.code,
        CognitoRole.FosterCoordinator,
      );
    });

    it('rejects confirmation when the coordinator does not exist', async () => {
      repo.findOneBy.mockResolvedValue(null);

      await expect(service.confirm(confirmDto)).rejects.toThrow(
        NotFoundException,
      );

      expect(cognitoService.confirmUser).not.toHaveBeenCalled();
    });

    it('propagates an invalid verification code error', async () => {
      const error = new BadRequestException('Invalid verification code');

      repo.findOneBy.mockResolvedValue(coordinator);
      cognitoService.confirmUser.mockRejectedValue(error);

      await expect(service.confirm(confirmDto)).rejects.toBe(error);

      expect(cognitoService.confirmUser).toHaveBeenCalledWith(
        confirmDto.email,
        confirmDto.code,
        CognitoRole.FosterCoordinator,
      );
    });

    it('propagates an expired verification code error', async () => {
      const error = new BadRequestException('Verification code expired');

      repo.findOneBy.mockResolvedValue(coordinator);
      cognitoService.confirmUser.mockRejectedValue(error);

      await expect(service.confirm(confirmDto)).rejects.toBe(error);
    });

    it('propagates Cognito server errors', async () => {
      const error = new InternalServerErrorException('Failed to confirm user');

      repo.findOneBy.mockResolvedValue(coordinator);
      cognitoService.confirmUser.mockRejectedValue(error);

      await expect(service.confirm(confirmDto)).rejects.toBe(error);
    });
  });

  describe('findByCognitoSubOrFail', () => {
    it('returns the coordinator with the matching Cognito sub and their volunteers', async () => {
      const volunteer = {
        volunteerId: 4,
        firstName: 'Vera',
      } as FosterVolunteer;
      const coordinatorWithVolunteers = {
        ...coordinator,
        assignedVolunteers: [volunteer],
      } as FosterCoordinator;
      repo.findOne.mockResolvedValue(coordinatorWithVolunteers);

      const result = await service.findByCognitoSubOrFail('cognito-sub-123');

      expect(repo.findOne).toHaveBeenCalledWith({
        where: { cognitoSub: 'cognito-sub-123' },
        relations: ['assignedVolunteers'],
      });
      expect(result).toBe(coordinatorWithVolunteers);
      expect(result.assignedVolunteers).toEqual([volunteer]);
    });

    it('throws NotFoundException when no coordinator has the Cognito sub', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(
        service.findByCognitoSubOrFail('unknown-sub'),
      ).rejects.toThrow(new NotFoundException('Coordinator not found'));
    });

    it('throws NotFoundException without querying when the sub is empty', async () => {
      await expect(service.findByCognitoSubOrFail('')).rejects.toThrow(
        new NotFoundException('Coordinator not found'),
      );

      expect(repo.findOne).not.toHaveBeenCalled();
    });
  });

  describe('findActiveByHomebase', () => {
    it('returns the active coordinators at the homebase ordered by id', async () => {
      const coordinators = [
        { coordinatorId: 5, homebase: Homebase.SALEM, active: true },
        { coordinatorId: 2, homebase: Homebase.SALEM, active: true },
      ] as FosterCoordinator[];
      repo.find.mockImplementation(async (options) => {
        const order = options?.order as { coordinatorId: 'ASC' | 'DESC' };
        const sign = order.coordinatorId === 'ASC' ? 1 : -1;
        return [...coordinators].sort(
          (a, b) => sign * (a.coordinatorId - b.coordinatorId),
        );
      });

      const result = await service.findActiveByHomebase(Homebase.SALEM);

      expect(result).toEqual([coordinators[1], coordinators[0]]);
      expect(repo.find).toHaveBeenCalledTimes(1);
      expect(repo.find).toHaveBeenCalledWith({
        where: { homebase: Homebase.SALEM, active: true },
        order: { coordinatorId: 'ASC' },
      });
    });

    it('does not return coordinators from other homebases', async () => {
      const coordinators = [
        { coordinatorId: 1, homebase: Homebase.BOSTON, active: true },
        { coordinatorId: 2, homebase: Homebase.SALEM, active: true },
        { coordinatorId: 3, homebase: Homebase.CAPE_COD, active: true },
        { coordinatorId: 4, homebase: Homebase.CAPE_COD, active: false },
      ] as FosterCoordinator[];
      repo.find.mockImplementation(async (options) => {
        const where = options?.where as Partial<FosterCoordinator>;
        return coordinators.filter(
          (c) => c.homebase === where.homebase && c.active === where.active,
        );
      });

      const result = await service.findActiveByHomebase(Homebase.SALEM);

      expect(result).toEqual([coordinators[1]]);
      expect(repo.find).toHaveBeenCalledTimes(1);
    });

    it('returns an empty array when the homebase has no active coordinators', async () => {
      const coordinators = [
        { coordinatorId: 1, homebase: Homebase.CAPE_COD, active: false },
        { coordinatorId: 2, homebase: Homebase.CAPE_COD, active: false },
      ] as FosterCoordinator[];
      repo.find.mockImplementation(async (options) => {
        const where = options?.where as Partial<FosterCoordinator>;
        return coordinators.filter(
          (c) => c.homebase === where.homebase && c.active === where.active,
        );
      });

      const result = await service.findActiveByHomebase(Homebase.CAPE_COD);

      expect(result).toEqual([]);
      expect(repo.find).toHaveBeenCalledTimes(1);
    });
  });

  describe('findActiveByIdsOrFail', () => {
    it('returns the active coordinators regardless of homebase', async () => {
      const coordinators = [
        { coordinatorId: 2, homebase: Homebase.BOSTON, active: true },
        { coordinatorId: 5, homebase: Homebase.SALEM, active: true },
      ] as FosterCoordinator[];
      repo.find.mockResolvedValue(coordinators);

      const result = await service.findActiveByIdsOrFail([5, 2]);

      expect(result).toEqual(coordinators);
      expect(repo.find).toHaveBeenCalledTimes(1);
      expect(repo.find).toHaveBeenCalledWith({
        where: { coordinatorId: In([5, 2]) },
        order: { coordinatorId: 'ASC' },
      });
    });

    it('throws NotFoundException listing the missing IDs', async () => {
      repo.find.mockResolvedValue([
        { coordinatorId: 2, active: true },
      ] as FosterCoordinator[]);

      await expect(service.findActiveByIdsOrFail([2, 4, 9])).rejects.toThrow(
        new NotFoundException('Coordinators with IDs not found: 4, 9'),
      );
    });

    it('throws BadRequestException listing the inactive IDs', async () => {
      repo.find.mockResolvedValue([
        { coordinatorId: 2, active: true },
        { coordinatorId: 7, active: false },
      ] as FosterCoordinator[]);

      await expect(service.findActiveByIdsOrFail([2, 7])).rejects.toThrow(
        new BadRequestException('Coordinators with IDs are not active: 7'),
      );
    });
  });

  describe('findByIdsOrFail', () => {
    it('returns coordinators regardless of active status', async () => {
      const coordinators = [
        { coordinatorId: 2, active: false },
        { coordinatorId: 5, active: true },
      ] as FosterCoordinator[];
      repo.find.mockResolvedValue(coordinators);

      const result = await service.findByIdsOrFail([5, 2]);

      expect(result).toEqual(coordinators);
      expect(repo.find).toHaveBeenCalledTimes(1);
      expect(repo.find).toHaveBeenCalledWith({
        where: { coordinatorId: In([5, 2]) },
        order: { coordinatorId: 'ASC' },
      });
    });

    it('locks coordinator rows when called inside a transaction', async () => {
      const coordinators = [
        { coordinatorId: 2, active: true } as FosterCoordinator,
      ];
      managerQueryBuilder.getMany.mockResolvedValue(coordinators);

      const result = await service.findByIdsOrFail(
        [2],
        transactionManager as unknown as EntityManager,
      );

      expect(result).toEqual(coordinators);
      expect(transactionManager.createQueryBuilder).toHaveBeenCalledTimes(1);
      expect(transactionManager.createQueryBuilder).toHaveBeenCalledWith(
        FosterCoordinator,
        'coordinator',
      );
      expect(managerQueryBuilder.setLock).toHaveBeenCalledTimes(1);
      expect(managerQueryBuilder.setLock).toHaveBeenCalledWith(
        'pessimistic_write',
      );
    });

    it('throws NotFoundException listing missing IDs', async () => {
      repo.find.mockResolvedValue([
        { coordinatorId: 2, active: false },
      ] as FosterCoordinator[]);

      await expect(service.findByIdsOrFail([2, 4, 9])).rejects.toThrow(
        new NotFoundException('Coordinators with IDs not found: 4, 9'),
      );
      expect(repo.find).toHaveBeenCalledTimes(1);
      expect(repo.find).toHaveBeenCalledWith({
        where: { coordinatorId: In([2, 4, 9]) },
        order: { coordinatorId: 'ASC' },
      });
    });
  });

  describe('deactivate', () => {
    it('deactivates an active coordinator', async () => {
      transactionManager.findOne.mockResolvedValue({ ...coordinator });
      managerQueryBuilder.getCount.mockResolvedValue(0);
      transactionManager.save.mockImplementation(
        async (value) => value as FosterCoordinator,
      );

      const result = await service.deactivate(1);

      expect(result.active).toBe(false);
      expect(managerTransaction).toHaveBeenCalledTimes(1);
      expect(transactionManager.findOne).toHaveBeenCalledTimes(2);
      expect(transactionManager.findOne).toHaveBeenNthCalledWith(
        1,
        FosterCoordinator,
        {
          where: { coordinatorId: 1 },
          lock: { mode: 'pessimistic_write' },
        },
      );
      expect(transactionManager.findOne).toHaveBeenNthCalledWith(
        2,
        FosterCoordinator,
        {
          where: { coordinatorId: 1 },
          relations: ['assignedVolunteers'],
        },
      );
      expect(transactionManager.createQueryBuilder).toHaveBeenCalledTimes(1);
      expect(transactionManager.createQueryBuilder).toHaveBeenCalledWith(
        FosterStaff,
        'staff',
      );
      expect(managerQueryBuilder.innerJoin).toHaveBeenCalledTimes(1);
      expect(managerQueryBuilder.innerJoin).toHaveBeenCalledWith(
        'staff.assignedCoordinators',
        'coordinator',
      );
      expect(managerQueryBuilder.where).toHaveBeenCalledTimes(1);
      expect(managerQueryBuilder.where).toHaveBeenCalledWith(
        'staff.active = :active',
        { active: true },
      );
      expect(managerQueryBuilder.andWhere).toHaveBeenCalledTimes(1);
      expect(managerQueryBuilder.andWhere).toHaveBeenCalledWith(
        'coordinator.coordinatorId = :coordinatorId',
        { coordinatorId: 1 },
      );
      expect(managerQueryBuilder.getCount).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).toHaveBeenCalledWith(
        expect.objectContaining({ coordinatorId: 1, active: false }),
      );
    });

    it('rejects an already inactive coordinator', async () => {
      transactionManager.findOne.mockResolvedValue({
        ...coordinator,
        active: false,
      });

      await expect(service.deactivate(1)).rejects.toThrow(
        new BadRequestException('Coordinator with ID 1 is already inactive'),
      );
      expect(transactionManager.createQueryBuilder).not.toHaveBeenCalled();
      expect(transactionManager.save).not.toHaveBeenCalled();
    });

    it('rejects deactivation while active staff remain assigned', async () => {
      transactionManager.findOne.mockResolvedValue({ ...coordinator });
      managerQueryBuilder.getCount.mockResolvedValue(1);

      await expect(service.deactivate(1)).rejects.toThrow(
        new ConflictException(
          'Coordinator with ID 1 still has active staff assignments',
        ),
      );
      expect(managerQueryBuilder.getCount).toHaveBeenCalledTimes(1);
      expect(transactionManager.save).not.toHaveBeenCalled();
    });
  });

  describe('activate', () => {
    it('activates an inactive coordinator', async () => {
      repo.findOne.mockResolvedValue({
        ...coordinator,
        active: false,
      });
      repo.save.mockImplementation(async (value) => value as FosterCoordinator);

      const result = await service.activate(1);

      expect(result.active).toBe(true);
    });

    it('rejects an already active coordinator', async () => {
      repo.findOne.mockResolvedValue({ ...coordinator });

      await expect(service.activate(1)).rejects.toThrow(BadRequestException);
    });

    it('rejects a missing coordinator', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.activate(999)).rejects.toThrow(NotFoundException);
    });
  });
});
