import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  Headers,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentService } from '../services/payment.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { ProcessPaymentDto } from '../dto/process-payment.dto';
import { RefundPaymentDto } from '../dto/refund-payment.dto';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { UserRole } from '@/modules/users/entities/user.entity';
import { PaymentStatus, PaymentProvider } from '../entities/payment.entity';
import { PaginationDto } from '@/common/dto/pagination.dto';

@ApiTags('Payments')
@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new payment record' })
  @ApiResponse({ status: 201, description: 'Payment record created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid data' })
  @ApiResponse({ status: 404, description: 'Order or user not found' })
  @ApiResponse({ status: 409, description: 'Payment already exists for this order' })
  async create(@Body() createPaymentDto: CreatePaymentDto, @Request() req) {
    return await this.paymentService.create(createPaymentDto, req.user.id);
  }

  @Post('process')
  @ApiOperation({ summary: 'Process a payment using Stripe' })
  @ApiResponse({ status: 201, description: 'Payment processed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - payment failed' })
  @ApiResponse({ status: 404, description: 'Order or user not found' })
  @ApiResponse({ status: 409, description: 'Payment already completed' })
  async processPayment(@Body() processPaymentDto: ProcessPaymentDto, @Request() req) {
    return await this.paymentService.processPayment(processPaymentDto, req.user.id);
  }

  @Post('intent')
  @ApiOperation({ summary: 'Create a payment intent for Stripe' })
  @ApiResponse({ status: 201, description: 'Payment intent created successfully' })
  async createPaymentIntent(@Body() body: { amount: number; metadata?: Record<string, any> }) {
    return await this.paymentService.createPaymentIntent(body.amount, body.metadata);
  }

  @Post(':id/refund')
  @ApiOperation({ summary: 'Refund a payment' })
  @ApiResponse({ status: 200, description: 'Payment refunded successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - refund failed' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  @ApiResponse({ status: 409, description: 'Payment already refunded' })
  async refundPayment(
    @Param('id') paymentId: string,
    @Body() refundPaymentDto: RefundPaymentDto,
    @Request() req,
  ) {
    return await this.paymentService.refundPayment(paymentId, refundPaymentDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all payments (Admin only)' })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findAll(@Query() paginationDto: PaginationDto) {
    return await this.paymentService.findPaginated(paginationDto);
  }

  @Get('my-payments')
  @ApiOperation({ summary: 'Get current user payments' })
  @ApiResponse({ status: 200, description: 'User payments retrieved successfully' })
  async findMyPayments(@Request() req) {
    return await this.paymentService.findByUserId(req.user.id);
  }

  @Get('order/:orderId')
  @ApiOperation({ summary: 'Get payments for a specific order' })
  @ApiResponse({ status: 200, description: 'Order payments retrieved successfully' })
  async findByOrderId(@Param('orderId') orderId: string, @Request() req) {
    const payments = await this.paymentService.findByOrderId(orderId);
    
    // Users can only view payments for their own orders
    if (payments.length > 0 && payments[0].userId !== req.user.id && req.user.role !== UserRole.ADMIN) {
      throw new Error('Unauthorized');
    }
    
    return payments;
  }

  @Get('status/:status')
  @ApiOperation({ summary: 'Get payments by status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Payments by status retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findByStatus(@Param('status') status: PaymentStatus) {
    return await this.paymentService.findByStatus(status);
  }

  @Get('provider/:provider')
  @ApiOperation({ summary: 'Get payments by provider (Admin only)' })
  @ApiResponse({ status: 200, description: 'Payments by provider retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findByProvider(@Param('provider') provider: PaymentProvider) {
    return await this.paymentService.findByProvider(provider);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get payment statistics (Admin only)' })
  @ApiResponse({ status: 200, description: 'Payment stats retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async getPaymentStats() {
    return await this.paymentService.getPaymentStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment by ID' })
  @ApiResponse({ status: 200, description: 'Payment retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async findOne(@Param('id') id: string, @Request() req) {
    const payment = await this.paymentService.findById(id);
    
    if (!payment) {
      throw new Error('Payment not found');
    }
    
    // Users can only view their own payments, admins can view all
    if (req.user.role !== UserRole.ADMIN && payment.userId !== req.user.id) {
      throw new Error('Unauthorized');
    }
    
    return payment;
  }

  @Post('webhook/stripe')
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  @ApiResponse({ status: 200, description: 'Webhook processed successfully' })
  async handleStripeWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const payload = request.rawBody?.toString() || '';
    await this.paymentService.handleWebhookEvent(payload, signature);
    return { received: true };
  }

  @Get('method/:paymentMethodId')
  @ApiOperation({ summary: 'Get payment method details' })
  @ApiResponse({ status: 200, description: 'Payment method retrieved successfully' })
  async getPaymentMethod(@Param('paymentMethodId') paymentMethodId: string) {
    return await this.paymentService.getPaymentMethod(paymentMethodId);
  }
} 