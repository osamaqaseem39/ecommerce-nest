import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ 
    description: 'User email address to send password reset instructions',
    example: 'john.doe@example.com',
    format: 'email'
  })
  @IsEmail()
  email: string;
} 