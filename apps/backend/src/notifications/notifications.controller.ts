import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiExcludeEndpoint,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CreateBulkNotificationDto } from './dtos/create-bulk-notification.dto';
import { SendBulkNotificationDto } from './dtos/send-bulk-notification.dto';
import { NotificationsDispatchGuard } from './notifications.dispatch.guard';
import { Public } from '../aws/cognito/cognito.decorator';

@ApiTags('Notifications')
// @ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary:
      'Email all or every active Volunteer matching the given foster types',
  })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    description:
      'The notification was sent, or scheduled when sendAt was given',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'The request body failed validation',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Scheduling failed, or every email batch failed to send',
  })
  async createBulkNotification(
    @Body() body: CreateBulkNotificationDto,
  ): Promise<void> {
    await this.notificationsService.createBulkNotification(body);
  }

  /**
   * Sends a notification whose scheduled time has arrived.
   *
   * Called only by the dispatch Lambda, so it is hidden from Swagger. The Lambda
   * has no Cognito token, so the route skips Cognito (`@Public`) and
   * NotificationsDispatchGuard checks its shared secret instead. Recipients are
   * looked up at send time, not when the notification was scheduled, so
   * Volunteers who went inactive in between are left out. A retry after a
   * partial send repeats the batches that already went out, so each recipient
   * gets the email at least once.
   *
   * @param body - The subject, HTML body, and foster type filters.
   * @returns A promise that resolves when the send is complete.
   * @throws {BadRequestException} If the request body fails validation.
   * @throws {UnauthorizedException} If the dispatch secret header is missing or invalid.
   * @throws {InternalServerErrorException} If every batch fails to send.
   */
  @Post('send-scheduled')
  @Public()
  @UseGuards(NotificationsDispatchGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiExcludeEndpoint()
  async dispatchNotification(
    @Body() body: SendBulkNotificationDto,
  ): Promise<void> {
    return this.notificationsService.sendNow(body);
  }
}
