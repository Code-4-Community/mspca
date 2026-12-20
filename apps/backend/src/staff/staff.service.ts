import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { FosterStaff } from './staff.entity';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { ConfirmStaffDto } from './dtos/confirm-staff.dto';
import { CognitoService } from '../aws/cognito/cognito.service';
import { CognitoRole } from '../aws/cognito/cognito.types';
import { CoordinatorsService } from '../coordinators/coordinators.service';
import { EmailsService } from '../aws/ses/email.service';
import { SendEmailDTO } from '../aws/ses/sendEmail.dto';
import { coordinatorGainedStaffEmail } from '../coordinators/emails/coordinatorGainedStaff';
import { coordinatorLostStaffEmail } from '../coordinators/emails/coordinatorLostStaff';
import { FosterCoordinator } from '../coordinators/coordinators.entity';
import { EmailContent } from '../utils/emails.utils';
import { UpdateAssignedCoordinatorsDto } from './dtos/update-assigned-coordinators.dto';

@Injectable()
export class StaffService {
  private readonly logger = new Logger(StaffService.name);

  constructor(
    @InjectRepository(FosterStaff)
    private repo: Repository<FosterStaff>,
    private cognitoService: CognitoService,
    private coordinatorsService: CoordinatorsService,
    private emailsService: EmailsService,
  ) {}

  /**
   * Registers a staff member with Cognito and saves their profile.
   * Staff are active immediately and do not require approval.
   * Coordinator assignments are left empty for now.
   *
   * @param dto - The staff member's registration information.
   * @returns The newly created staff member.
   * @throws {ConflictException} If a staff member with the email already exists in the database.
   * @throws {BadRequestException} If Cognito rejects the registration request.
   * @throws {InternalServerErrorException} If saving the staff member to the database fails (the Cognito user is deleted).
   */
  async create(dto: CreateStaffDto): Promise<FosterStaff> {
    const { password, ...profile } = dto;
    const { email } = profile;

    const existing = await this.repo.findOneBy({ email });

    if (existing) {
      throw new ConflictException(
        'A staff member with this email already exists',
      );
    }

    const cognitoSub = await this.cognitoService.signUpUser({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email,
      password,
    });

    try {
      return await this.repo.save({
        ...profile,
        active: true,
        mostRecentWaiverSigned: true,
        cognitoSub,
        assignedCoordinators: [],
      });
    } catch (error) {
      this.logger.error(`Failed to save staff member ${email}`, error);

      try {
        await this.cognitoService.deleteUser(email);
      } catch {
        this.logger.error(
          `Created Cognito user ${cognitoSub} for ${email}, but failed to save the staff member or delete the Cognito user`,
        );
      }

      throw new InternalServerErrorException('Failed to save the staff member');
    }
  }

  /**
   * Confirms a staff member's email and assigns the Staff Cognito role.
   *
   * @param dto - The staff member's email and verification code.
   * @returns A promise that resolves when confirmation is complete.
   * @throws {NotFoundException} If no staff member exists with the given email in the database.
   * @throws {BadRequestException} If Cognito rejects the verification code or confirmation request.
   * @throws {InternalServerErrorException} If Cognito fails to complete the confirmation.
   */
  async confirm(dto: ConfirmStaffDto): Promise<void> {
    const { email } = dto;

    const staff = await this.repo.findOneBy({ email });

    if (!staff) {
      throw new NotFoundException('No staff member with this email exists');
    }

    await this.cognitoService.confirmUser(email, dto.code, CognitoRole.Staff);
  }

  /**
   * Fetches a staff member by their ID, including their assigned coordinators.
   *
   * @param id - The ID of the staff member to retrieve.
   * @returns The staff member with their assigned coordinators.
   * @throws {NotFoundException} If no staff member exists with the given ID.
   */
  async findByIdOrFail(id: number): Promise<FosterStaff> {
    const staff = await this.repo.findOne({
      where: { staffId: id },
      relations: ['assignedCoordinators'],
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with ID ${id} not found`);
    }

    return staff;
  }

  /**
   * Fetches a staff member by their ID and verifies they are active.
   *
   * @param id - The ID of the staff member to retrieve.
   * @param manager - Optional transaction manager used to lock the staff member during updates.
   * @returns The staff member.
   * @throws {NotFoundException} If no staff member exists with the given ID.
   * @throws {BadRequestException} If the staff member is not active.
   */
  async findActiveOrFail(
    id: number,
    manager?: EntityManager,
  ): Promise<FosterStaff> {
    if (manager) {
      const lockedStaff = await manager.findOne(FosterStaff, {
        where: { staffId: id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedStaff) {
        throw new NotFoundException(`Staff member with ID ${id} not found`);
      }

      if (!lockedStaff.active) {
        throw new BadRequestException(
          `Staff member with ID ${id} is not active`,
        );
      }

      const staffWithCoordinators = await manager.findOne(FosterStaff, {
        where: { staffId: id },
        relations: ['assignedCoordinators'],
      });

      if (!staffWithCoordinators) {
        throw new NotFoundException(`Staff member with ID ${id} not found`);
      }

      return staffWithCoordinators;
    }

    const staff = await this.findByIdOrFail(id);

    if (!staff.active) {
      throw new BadRequestException(`Staff member with ID ${id} is not active`);
    }

    return staff;
  }

  /**
   * Fetches a staff member by their Cognito sub, including their assigned
   * coordinators. Used to look up the signed-in user from their token.
   *
   * @param cognitoSub - The `sub` claim from the user's Cognito access token.
   * @returns The staff member.
   * @throws {NotFoundException} If no staff member has this Cognito sub.
   */
  async findByCognitoSubOrFail(cognitoSub: string): Promise<FosterStaff> {
    if (!cognitoSub) {
      throw new NotFoundException('Staff member not found');
    }

    const staff = await this.repo.findOne({
      where: { cognitoSub },
      relations: ['assignedCoordinators'],
    });

    if (!staff) {
      throw new NotFoundException('Staff member not found');
    }

    return staff;
  }

  /**
   * Deactivates an active staff member.
   *
   * @param id - The ID of the staff member to deactivate.
   * @returns The updated staff member.
   * @throws {NotFoundException} If the staff member does not exist.
   * @throws {BadRequestException} If the staff member is already inactive.
   */
  async deactivate(id: number): Promise<FosterStaff> {
    const staff = await this.findByIdOrFail(id);

    if (!staff.active) {
      throw new BadRequestException(
        `Staff member with ID ${id} is already inactive`,
      );
    }

    staff.active = false;

    return this.repo.save(staff);
  }

  /**
   * Reactivates an inactive staff member.
   *
   * @param id - The ID of the staff member to activate.
   * @returns The updated staff member.
   * @throws {NotFoundException} If the staff member does not exist.
   * @throws {BadRequestException} If the staff member is already active.
   */
  async activate(id: number): Promise<FosterStaff> {
    const staff = await this.findByIdOrFail(id);

    if (staff.active) {
      throw new BadRequestException(
        `Staff member with ID ${id} is already active`,
      );
    }

    staff.active = true;

    return this.repo.save(staff);
  }

  /**
   * Adds and removes foster coordinators assigned to a staff member, then emails
   * the removed coordinators and the added coordinators.
   *
   * A staff member usually has one coordinator; adding and removing in one request switches coordinators.
   * Added coordinators must exist and be active.
   * Removed coordinators must currently be assigned, may be inactive.
   * Only active removed coordinators are emailed.
   * The update is serialized per staff member and coordinator. Notifications are
   * sent after the transaction commits and are best-effort: a failed send is logged,
   * and one failed send does not stop the others.
   *
   * @param id - The ID of the staff member.
   * @param dto - The coordinator IDs to add and/or remove.
   * @returns The staff member with their updated assigned coordinators.
   * @throws {NotFoundException} If staff or a referenced coordinator does not exist.
   * @throws {BadRequestException} If the staff member is inactive, an added coordinator is inactive or already assigned, an ID is in both lists, or a removed coordinator is not assigned to the staff member.
   */
  async updateAssignedCoordinators(
    id: number,
    dto: UpdateAssignedCoordinatorsDto,
  ): Promise<FosterStaff> {
    const { added = [], removed = [] } = dto;
    const { saved, removedCoordinators, addedCoordinators } =
      await this.repo.manager.transaction(async (manager) => {
        const staff = await this.findActiveOrFail(id, manager);
        const removedSet = new Set(removed);
        const overlapping = added.filter((coordinatorId) =>
          removedSet.has(coordinatorId),
        );
        if (overlapping.length > 0) {
          throw new BadRequestException(
            `Coordinator IDs cannot be both added and removed: ${overlapping.join(
              ', ',
            )}`,
          );
        }

        const requestedIds = [...new Set([...added, ...removed])];
        if (requestedIds.length > 0) {
          await this.coordinatorsService.findByIdsOrFail(requestedIds, manager);
        }

        const addedCoordinators =
          added.length > 0
            ? await this.coordinatorsService.findActiveByIdsOrFail(
                added,
                manager,
              )
            : [];

        const assignedIds = new Set(
          staff.assignedCoordinators.map(
            (coordinator) => coordinator.coordinatorId,
          ),
        );
        const alreadyAssigned = added.filter((coordinatorId) =>
          assignedIds.has(coordinatorId),
        );
        if (alreadyAssigned.length > 0) {
          throw new BadRequestException(
            `Coordinators with IDs already assigned to staff member ${id}: ${alreadyAssigned.join(
              ', ',
            )}`,
          );
        }

        const notAssigned = removed.filter(
          (coordinatorId) => !assignedIds.has(coordinatorId),
        );
        if (notAssigned.length > 0) {
          throw new BadRequestException(
            `Coordinators with IDs not assigned to staff member ${id}: ${notAssigned.join(
              ', ',
            )}`,
          );
        }

        const removedCoordinators = staff.assignedCoordinators.filter(
          (coordinator) => removedSet.has(coordinator.coordinatorId),
        );
        staff.assignedCoordinators = [
          ...staff.assignedCoordinators.filter(
            (coordinator) => !removedSet.has(coordinator.coordinatorId),
          ),
          ...addedCoordinators,
        ];
        const saved = await manager.save(staff);

        return { saved, removedCoordinators, addedCoordinators };
      });

    await Promise.all([
      this.notifyCoordinators(
        removedCoordinators.filter((c) => c.active),
        coordinatorLostStaffEmail(saved),
        saved,
      ),
      this.notifyCoordinators(
        addedCoordinators,
        coordinatorGainedStaffEmail(saved),
        saved,
      ),
    ]);

    return saved;
  }

  /**
   * Sends coordinator notification emails to the sender address with the
   * coordinators cc'd in batches of 49, leaving room for the sender address
   * within SES's 50-recipient limit. Sends nothing when there are no coordinators.
   *
   * @param coordinators - The coordinators to cc.
   * @param email - The email's subject and body.
   * @param staff - The staff member the email is about, for log messages.
   * @returns A promise that resolves when the send is attempted.
   */
  private async notifyCoordinators(
    coordinators: FosterCoordinator[],
    email: EmailContent,
    staff: FosterStaff,
  ): Promise<void> {
    if (coordinators.length === 0) {
      return;
    }

    const batchSize = 49;
    const batches = Array.from(
      { length: Math.ceil(coordinators.length / batchSize) },
      (_, index) =>
        coordinators.slice(index * batchSize, (index + 1) * batchSize),
    );

    await Promise.all(
      batches.map((batch) =>
        this.sendEmailOrLog(
          {
            toEmail: process.env.AWS_SES_SENDER_EMAIL ?? '',
            ccEmails: batch.map((coordinator) => coordinator.email),
            ...email,
          },
          staff,
        ),
      ),
    );
  }

  /**
   * Sends an email, logging a failed send instead of throwing.
   *
   * @param email - The email to send.
   * @param staff - The staff member the email is about, for log messages.
   * @returns A promise that resolves when the send is attempted.
   */
  private async sendEmailOrLog(
    email: SendEmailDTO,
    staff: FosterStaff,
  ): Promise<void> {
    try {
      await this.emailsService.sendEmail(email);
    } catch (error) {
      this.logger.error(
        `Failed to send "${email.subject}" email for staff member: { staffId: ${staff.staffId} }`,
        error,
      );
    }
  }
}
