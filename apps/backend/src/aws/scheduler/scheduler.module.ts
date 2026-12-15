import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { AmazonSchedulerClientFactory } from './awsSchedulerClient.factory';

@Module({
  providers: [AmazonSchedulerClientFactory, SchedulerService],
  exports: [SchedulerService],
})
export class AWSSchedulerModule {}
