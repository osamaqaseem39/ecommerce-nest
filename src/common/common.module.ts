import { Module } from '@nestjs/common';
import { EmailService } from './services/email.service';
import { FileService } from './services/file.service';
import { LoggerService } from './services/logger.service';

@Module({
  providers: [EmailService, FileService, LoggerService],
  exports: [EmailService, FileService, LoggerService],
})
export class CommonModule {} 