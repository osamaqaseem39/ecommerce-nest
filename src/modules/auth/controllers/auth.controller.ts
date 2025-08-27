import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService, AuthResponse } from '../services/auth.service';
import { 
  LoginDto, 
  RegisterDto, 
  ForgotPasswordDto, 
  ResetPasswordDto,
  AuthResponseDto,
  RefreshTokenDto,
  ProfileResponseDto
} from '../dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { LocalAuthGuard } from '../guards/local-auth.guard';
import { Public } from '../decorators/public.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Public()
  @ApiOperation({ 
    summary: 'Register new user',
    description: 'Create a new user account with email, password, and personal information. Returns authentication tokens upon successful registration.'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'User registered successfully',
    type: AuthResponseDto
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - Invalid input data'
  })
  @ApiResponse({ 
    status: 409, 
    description: 'Conflict - User already exists with this email'
  })
  async register(@Body() registerDto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @Public()
  @UseGuards(LocalAuthGuard)
  @ApiOperation({ 
    summary: 'User login',
    description: 'Authenticate user with email and password. Returns JWT access and refresh tokens upon successful authentication.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Login successful',
    type: AuthResponseDto
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Invalid email or password'
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - Invalid input data'
  })
  async login(@Body() loginDto: LoginDto, @Request() req): Promise<AuthResponse> {
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ 
    summary: 'Refresh access token',
    description: 'Obtain a new access token using a valid refresh token. This endpoint allows users to maintain authentication without re-entering credentials.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Token refreshed successfully',
    type: AuthResponseDto
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Invalid or expired refresh token'
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - Missing or invalid refresh token'
  })
  async refresh(@Body() body: RefreshTokenDto): Promise<AuthResponse> {
    return this.authService.refreshToken(body.refreshToken);
  }

  @Post('forgot-password')
  @Public()
  @ApiOperation({ 
    summary: 'Request password reset',
    description: 'Send a password reset email to the specified email address. The user will receive a reset token via email.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Password reset email sent successfully'
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - Invalid email address'
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Not found - Email address not registered'
  })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto): Promise<void> {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('reset-password')
  @Public()
  @ApiOperation({ 
    summary: 'Reset password with token',
    description: 'Reset user password using the token received via email. The token must be valid and not expired.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Password reset successfully'
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Bad request - Invalid input data'
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Invalid or expired reset token'
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Not found - User not found with specified email'
  })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto): Promise<void> {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get user profile',
    description: 'Retrieve the authenticated user\'s profile information. Requires valid JWT access token.'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'User profile retrieved successfully',
    type: ProfileResponseDto
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized - Invalid or missing access token'
  })
  async getProfile(@Request() req): Promise<ProfileResponseDto> {
    return { user: req.user };
  }
} 