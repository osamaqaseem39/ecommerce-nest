import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment, PaymentStatus, PaymentMethod, PaymentProvider } from '../entities/payment.entity';
import { PaymentRepository } from '../repositories/payment.repository';
import { StripeService } from './stripe.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { ProcessPaymentDto } from '../dto/process-payment.dto';
import { RefundPaymentDto } from '../dto/refund-payment.dto';
import { IBaseService, IPaginatedService } from '@/common/interfaces/base-service.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';
import { Order, OrderStatus, PaymentStatus as OrderPaymentStatus } from '@/modules/orders/entities/order.entity';
import { User, UserRole } from '@/modules/users/entities/user.entity';
import { EmailService } from '@/common/services/email.service';
import { LoggerService } from '@/common/services/logger.service';

@Injectable()
export class PaymentService implements IBaseService<Payment>, IPaginatedService<Payment> {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly stripeService: StripeService,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly logger: LoggerService,
  ) {}

  async create(createPaymentDto: CreatePaymentDto, userId: string): Promise<Payment> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate order exists and belongs to user
    const order = await this.orderRepository.findOne({ where: { id: createPaymentDto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== userId) {
      throw new BadRequestException('Order does not belong to user');
    }

    // Check if payment already exists for this order
    const existingPayment = await this.paymentRepository.findByOrderId(createPaymentDto.orderId);
    if (existingPayment.length > 0) {
      throw new ConflictException('Payment already exists for this order');
    }

    // Create payment record
    const payment = await this.paymentRepository.create({
      userId,
      orderId: createPaymentDto.orderId,
      amount: createPaymentDto.amount,
      paymentMethod: createPaymentDto.paymentMethod,
      provider: createPaymentDto.provider,
      paymentIntentId: createPaymentDto.paymentIntentId,
      paymentDetails: createPaymentDto.paymentDetails,
      metadata: createPaymentDto.metadata,
      status: PaymentStatus.PENDING,
    });

    return await this.paymentRepository.findById(payment.id);
  }

  async processPayment(processPaymentDto: ProcessPaymentDto, userId: string): Promise<Payment> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate order exists and belongs to user
    const order = await this.orderRepository.findOne({ where: { id: processPaymentDto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== userId) {
      throw new BadRequestException('Order does not belong to user');
    }

    // Check if payment already exists
    const existingPayments = await this.paymentRepository.findByOrderId(processPaymentDto.orderId);
    let payment: Payment;

    if (existingPayments.length > 0) {
      payment = existingPayments[0];
      if (payment.status === PaymentStatus.COMPLETED) {
        throw new ConflictException('Payment already completed for this order');
      }
    } else {
      // Create new payment record
      payment = await this.paymentRepository.create({
        userId,
        orderId: processPaymentDto.orderId,
        amount: order.total,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        provider: PaymentProvider.STRIPE,
        status: PaymentStatus.PENDING,
        metadata: processPaymentDto.metadata,
      });
    }

    try {
      // Create Stripe payment intent
      const paymentIntent = await this.stripeService.createPaymentIntent(
        order.total,
        'usd',
        {
          orderId: order.id,
          userId: userId,
          paymentId: payment.id,
        }
      );

      // Create charge using the payment method
      const charge = await this.stripeService.createCharge(
        order.total,
        'usd',
        processPaymentDto.paymentMethodId,
        {
          orderId: order.id,
          userId: userId,
          paymentId: payment.id,
        }
      );

      // Update payment record
      payment = await this.paymentRepository.update(payment.id, {
        status: PaymentStatus.COMPLETED,
        transactionId: charge.id,
        paymentIntentId: paymentIntent.id,
        chargeId: charge.id,
        processedAt: new Date(),
        paymentDetails: {
          chargeId: charge.id,
          paymentIntentId: paymentIntent.id,
          paymentMethodId: processPaymentDto.paymentMethodId,
        },
      });

      // Update order payment status
      await this.orderRepository.update(order.id, {
        paymentStatus: OrderPaymentStatus.PAID,
      });

      // Send payment confirmation email
      try {
        await this.emailService.sendPaymentConfirmationEmail(user.email, {
          orderNumber: order.orderNumber,
          amount: order.total,
          paymentId: payment.id,
        });
      } catch (error) {
        this.logger.error('Failed to send payment confirmation email', error);
      }

      return await this.paymentRepository.findById(payment.id);
    } catch (error) {
      // Update payment status to failed
      await this.paymentRepository.update(payment.id, {
        status: PaymentStatus.FAILED,
        failureReason: error.message,
      });

      throw new BadRequestException(`Payment failed: ${error.message}`);
    }
  }

  async refundPayment(paymentId: string, refundPaymentDto: RefundPaymentDto, userId: string): Promise<Payment> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get payment
    let payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Check if payment belongs to user or user is admin
    if (payment.userId !== userId && user.role !== UserRole.ADMIN) {
      throw new BadRequestException('Unauthorized access to payment');
    }

    // Check if payment can be refunded
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException('Payment cannot be refunded');
    }

    if (payment.isRefunded) {
      throw new ConflictException('Payment has already been refunded');
    }

    const refundAmount = refundPaymentDto.amount || payment.remainingAmount;

    if (refundAmount > payment.remainingAmount) {
      throw new BadRequestException('Refund amount exceeds remaining amount');
    }

    try {
      // Process refund through Stripe
      if (payment.provider === PaymentProvider.STRIPE && payment.chargeId) {
        await this.stripeService.refundCharge(
          payment.chargeId,
          refundAmount,
          refundPaymentDto.reason
        );
      }

      // Update payment record
      const newRefundedAmount = payment.refundedAmount + refundAmount;
      const newStatus = newRefundedAmount >= payment.amount 
        ? PaymentStatus.REFUNDED 
        : PaymentStatus.PARTIALLY_REFUNDED;

      payment = await this.paymentRepository.updateRefundAmount(payment.id, newRefundedAmount);
      payment = await this.paymentRepository.updateStatus(payment.id, newStatus);

      // Update order status if fully refunded
      if (newStatus === PaymentStatus.REFUNDED) {
        await this.orderRepository.update(payment.orderId, {
          paymentStatus: OrderPaymentStatus.REFUNDED,
        });
      }

      // Send refund confirmation email
      try {
        await this.emailService.sendRefundConfirmationEmail(user.email, {
          orderNumber: payment.order.orderNumber,
          refundAmount,
          totalAmount: payment.amount,
          reason: refundPaymentDto.reason,
        });
      } catch (error) {
        this.logger.error('Failed to send refund confirmation email', error);
      }

      return await this.paymentRepository.findById(payment.id);
    } catch (error) {
      throw new BadRequestException(`Refund failed: ${error.message}`);
    }
  }

  async findById(id: string): Promise<Payment | null> {
    return await this.paymentRepository.findById(id);
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.paymentRepository.findById(id);
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    return payment;
  }

  async findAll(): Promise<Payment[]> {
    return await this.paymentRepository.findAll();
  }

  async update(id: string, data: Partial<Payment>): Promise<Payment | null> {
    return await this.paymentRepository.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.paymentRepository.delete(id);
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Payment[]; total: number }> {
    return await this.paymentRepository.findPaginated(paginationDto);
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Payment[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return await this.paymentRepository.findWithPagination(page, limit);
  }

  async findByUserId(userId: string): Promise<Payment[]> {
    return await this.paymentRepository.findByUserId(userId);
  }

  async findByOrderId(orderId: string): Promise<Payment[]> {
    return await this.paymentRepository.findByOrderId(orderId);
  }

  async findByStatus(status: PaymentStatus): Promise<Payment[]> {
    return await this.paymentRepository.findByStatus(status);
  }

  async findByProvider(provider: PaymentProvider): Promise<Payment[]> {
    return await this.paymentRepository.findByProvider(provider);
  }

  async getPaymentStats(): Promise<{
    totalPayments: number;
    totalAmount: number;
    completedPayments: number;
    failedPayments: number;
    pendingPayments: number;
    totalRefunded: number;
  }> {
    return await this.paymentRepository.getPaymentStats();
  }

  async createPaymentIntent(amount: number, metadata?: Record<string, any>): Promise<any> {
    return await this.stripeService.createPaymentIntent(amount, 'usd', metadata);
  }

  async getPaymentMethod(paymentMethodId: string): Promise<any> {
    return await this.stripeService.getPaymentMethod(paymentMethodId);
  }

  async handleWebhookEvent(payload: string, signature: string): Promise<void> {
    try {
      const secret = process.env.STRIPE_WEBHOOK_SECRET;
      const event = await this.stripeService.createWebhookEvent(payload, signature, secret);

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentIntentSucceeded(event.data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentIntentFailed(event.data.object);
          break;
        case 'charge.refunded':
          await this.handleChargeRefunded(event.data.object);
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      this.logger.error('Webhook event handling failed', error);
      throw error;
    }
  }

  private async handlePaymentIntentSucceeded(paymentIntent: any): Promise<void> {
    const payment = await this.paymentRepository.findByPaymentIntentId(paymentIntent.id);
    if (payment) {
      await this.paymentRepository.updateStatus(payment.id, PaymentStatus.COMPLETED);
      await this.orderRepository.update(payment.orderId, {
        paymentStatus: OrderPaymentStatus.PAID,
      });
    }
  }

  private async handlePaymentIntentFailed(paymentIntent: any): Promise<void> {
    const payment = await this.paymentRepository.findByPaymentIntentId(paymentIntent.id);
    if (payment) {
      await this.paymentRepository.updateStatus(payment.id, PaymentStatus.FAILED);
    }
  }

  private async handleChargeRefunded(charge: any): Promise<void> {
    const payment = await this.paymentRepository.findByChargeId(charge.id);
    if (payment) {
      const refundAmount = charge.amount_refunded / 100; // Convert from cents
      await this.paymentRepository.updateRefundAmount(payment.id, refundAmount);
      
      if (refundAmount >= payment.amount) {
        await this.paymentRepository.updateStatus(payment.id, PaymentStatus.REFUNDED);
      } else {
        await this.paymentRepository.updateStatus(payment.id, PaymentStatus.PARTIALLY_REFUNDED);
      }
    }
  }
} 