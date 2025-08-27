import { IsString, MinLength, IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
  @ApiProperty({ 
    description: 'Email address associated with the reset token',
    example: 'john.doe@example.com',
    format: 'email'
  })
  @IsEmail()
  email: string;

  @ApiProperty({ 
    description: 'Password reset token received via email',
    example: 'reset_token_abc123def456'
  })
  @IsString()
  token: string;

  @ApiProperty({ 
    description: 'New password to replace the old one',
    example: 'newpassword123',
    minLength: 6,
    format: 'password'
  })
  @IsString()
  @MinLength(6)
  newPassword: string;
} 