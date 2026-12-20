import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { FosterCoordinator } from './coordinators.entity';
import { FosterVolunteer } from '../volunteers/volunteers.entity';
import { FosterStaff } from '../staff/staff.entity';
import { Homebase } from '../types';
import { CreateCoordinatorDto } from './dtos/create-coordinator.dto';
import { ConfirmCoordinatorDto } from './dtos/confirm-coordinator.dto';
import { CognitoService } from '../aws/cognito/cognito.service';
import { CognitoRole } from '../aws/cognito/cognito.types';

@Injectable()
export class CoordinatorsService {
  private readonly logger = new Logger(CoordinatorsService.name);

  constructor(
    @InjectRepository(FosterCoordinator)
    private repo: Repository<FosterCoordinator>,
    @InjectRepository(FosterVolunteer)
    private volunteerRepo: Repository<FosterVolunteer>,
    private cognitoService: CognitoService,
  ) {}

  /**
   * Registers a coordinator with Cognito and saves their profile.
   * Coordinators are active immediately and do not require approval.
   * Assigns every Volunteer at the coordinator's homebase.
   *
   * @param dto - The coordinator's registration information.
   * @returns The newly created coordinator.
   * @throws {ConflictException} If a coordinator with the email already exists in the database.
   * @throws {BadRequestException} If Cognito rejects the registration request.
   * @throws {InternalServerErrorException} If saving the coordinator to the database fails (the Cognito user is deleted).
   */
  async create(dto: CreateCoordinatorDto): Promise<FosterCoordinator> {
    const { password, ...profile } = dto;
    const { email } = profile;

    const existing = await this.repo.findOneBy({ email });

    if (existing) {
      throw new ConflictException(
        'A coordinator with this email already exists',
      );
    }

    const cognitoSub = await this.cognitoService.signUpUser({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email,
      password,
    });

    // Inside the try so a failed lookup also deletes the Cognito user.
    try {
      const assignedVolunteers = await this.volunteerRepo.find({
        where: { homebase: profile.homebase },
      });

      return await this.repo.save({
        ...profile,
        active: true,
        cognitoSub,
        assignedVolunteers,
      });
    } catch (error) {
      this.logger.error(`Failed to save coordinator ${email}`, error);

      try {
        await this.cognitoService.deleteUser(email);
      } catch {
        this.logger.error(
          `Created Cognito user ${cognitoSub} for ${email}, but failed to save the coordinator or delete the Cognito user`,
        );
      }

      throw new InternalServerErrorException('Failed to save the coordinator');
    }
  }

  /**
   * Confirms a coordinator's email and assigns the FosterCoordinator Cognito role.
   *
   * @param dto - The coordinator's email and verification code.
   * @returns A promise that resolves when confirmation is complete.
   * @throws {NotFoundException} If no coordinator exists with the given email in the database.
   * @throws {BadRequestException} If Cognito rejects the verification code or confirmation request.
   * @throws {InternalServerErrorException} If Cognito fails to complete the confirmation.
   */
  async confirm(dto: ConfirmCoordinatorDto): Promise<void> {
    const { email } = dto;

    const coordinator = await this.repo.findOneBy({ email });

    if (!coordinator) {
      throw new NotFoundException('No coordinator with this email exists');
    }

    await this.cognitoService.confirmUser(
      email,
      dto.code,
      CognitoRole.FosterCoordinator,
    );
  }

  /**
   * Fetches a coordinator by their ID, including their assigned volunteers.
   *
   * @param id - The ID of the coordinator to retrieve.
   * @returns The coordinator with their assigned volunteers.
   * @throws {NotFoundException} If no coordinator exists with the given ID.
   */
  async findByIdOrFail(id: number): Promise<FosterCoordinator> {
    const coordinator = await this.repo.findOne({
      where: { coordinatorId: id },
      relations: ['assignedVolunteers'],
    });

    if (!coordinator) {
      throw new NotFoundException(`Coordinator with ID ${id} not found`);
    }

    return coordinator;
  }

  /**
   * Fetches the coordinator who owns a Cognito account, with their assigned
   * volunteers. Used to look up the signed-in user from their token.
   *
   * @param cognitoSub - The `sub` claim from the user's Cognito access token.
   * @returns The coordinator with their assigned volunteers.
   * @throws {NotFoundException} If no coordinator has this Cognito sub.
   */
  async findByCognitoSubOrFail(cognitoSub: string): Promise<FosterCoordinator> {
    // Older rows default to an empty sub, so never match on ''.
    if (!cognitoSub) {
      throw new NotFoundException('Coordinator not found');
    }

    const coordinator = await this.repo.findOne({
      where: { cognitoSub },
      relations: ['assignedVolunteers'],
    });

    if (!coordinator) {
      throw new NotFoundException('Coordinator not found');
    }

    return coordinator;
  }

  /**
   * Fetches the active Coordinators at a homebase.
   *
   * @param homebase - The homebase to look up.
   * @returns The active Coordinators, ordered by ID, or an empty array if none.
   */
  findActiveByHomebase(homebase: Homebase): Promise<FosterCoordinator[]> {
    return this.repo.find({
      where: { homebase, active: true },
      order: { coordinatorId: 'ASC' },
    });
  }

  /**
   * Fetches coordinators by their IDs, requiring that every one exists and is
   * active. Homebase does not matter.
   *
   * @param ids - The IDs of the coordinators to retrieve.
   * @param manager - Optional transaction manager for locking coordinators during updates.
   * @returns The active coordinators, ordered by ID.
   * @throws {NotFoundException} If any ID does not match a coordinator.
   * @throws {BadRequestException} If any coordinator is inactive.
   */
  async findActiveByIdsOrFail(
    ids: number[],
    manager?: EntityManager,
  ): Promise<FosterCoordinator[]> {
    const coordinators = await this.findByIdsOrFail(ids, manager);

    const inactive = coordinators
      .filter((c) => !c.active)
      .map((c) => c.coordinatorId);

    if (inactive.length > 0) {
      throw new BadRequestException(
        `Coordinators with IDs are not active: ${inactive.join(', ')}`,
      );
    }

    return coordinators;
  }

  /**
   * Fetches coordinators by their IDs, regardless of their active status.
   *
   * @param ids - The IDs of the coordinators to retrieve.
   * @param manager - Optional transaction manager for locking coordinators during updates.
   * @returns The coordinators, ordered by ID.
   * @throws {NotFoundException} If any ID does not match a coordinator.
   */
  async findByIdsOrFail(
    ids: number[],
    manager?: EntityManager,
  ): Promise<FosterCoordinator[]> {
    const coordinators = manager
      ? await manager
          .createQueryBuilder(FosterCoordinator, 'coordinator')
          .where('coordinator.coordinatorId IN (:...ids)', { ids })
          .orderBy('coordinator.coordinatorId', 'ASC')
          .setLock('pessimistic_write')
          .getMany()
      : await this.repo.find({
          where: { coordinatorId: In(ids) },
          order: { coordinatorId: 'ASC' },
        });

    const foundIds = new Set(
      coordinators.map((coordinator) => coordinator.coordinatorId),
    );
    const missing = ids.filter((id) => !foundIds.has(id));

    if (missing.length > 0) {
      throw new NotFoundException(
        `Coordinators with IDs not found: ${missing.join(', ')}`,
      );
    }

    return coordinators;
  }

  /**
   * Deactivates an active coordinator.
   *
   * @param id - The ID of the coordinator to deactivate.
   * @returns The updated coordinator.
   * @throws {NotFoundException} If the coordinator does not exist.
   * @throws {BadRequestException} If the coordinator is already inactive.
   * @throws {ConflictException} If active staff members are still assigned to the coordinator.
   */
  async deactivate(id: number): Promise<FosterCoordinator> {
    return this.repo.manager.transaction(async (manager) => {
      const coordinator = await manager.findOne(FosterCoordinator, {
        where: { coordinatorId: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!coordinator) {
        throw new NotFoundException(`Coordinator with ID ${id} not found`);
      }

      if (!coordinator.active) {
        throw new BadRequestException(
          `Coordinator with ID ${id} is already inactive`,
        );
      }

      const activeStaffCount = await manager
        .createQueryBuilder(FosterStaff, 'staff')
        .innerJoin('staff.assignedCoordinators', 'coordinator')
        .where('staff.active = :active', { active: true })
        .andWhere('coordinator.coordinatorId = :coordinatorId', {
          coordinatorId: id,
        })
        .getCount();

      if (activeStaffCount > 0) {
        throw new ConflictException(
          `Coordinator with ID ${id} still has active staff assignments`,
        );
      }

      const coordinatorWithVolunteers = await manager.findOne(
        FosterCoordinator,
        {
          where: { coordinatorId: id },
          relations: ['assignedVolunteers'],
        },
      );

      if (!coordinatorWithVolunteers) {
        throw new NotFoundException(`Coordinator with ID ${id} not found`);
      }

      coordinatorWithVolunteers.active = false;

      return manager.save(coordinatorWithVolunteers);
    });
  }

  /**
   * Reactivates an inactive coordinator.
   *
   * @param id - The ID of the coordinator to activate.
   * @returns The updated coordinator.
   * @throws {NotFoundException} If the coordinator does not exist.
   * @throws {BadRequestException} If the coordinator is already active.
   */
  async activate(id: number): Promise<FosterCoordinator> {
    const coordinator = await this.findByIdOrFail(id);

    if (coordinator.active) {
      throw new BadRequestException(
        `Coordinator with ID ${id} is already active`,
      );
    }

    coordinator.active = true;

    return this.repo.save(coordinator);
  }
}
