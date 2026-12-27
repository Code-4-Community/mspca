import { OmitType } from '@nestjs/swagger';
import { CreateBulkNotificationDto } from './create-bulk-notification.dto';

export class SendBulkNotificationDto extends OmitType(
  CreateBulkNotificationDto,
  ['sendAt'] as const,
) {}
