import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment, PaymentStatus, PaymentProvider } from '../entities/payment.entity';
import { IBaseRepository, IPaginatedRepository } from '@/common/interfaces/base-repository.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';

@Injectable()
export class PaymentRepository implements IBaseRepository<Payment>, IPaginatedRepository<Payment> {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
  ) {}

  async create(data: Partial<Payment>): Promise<Payment> {
    const payment = this.paymentRepository.create(data);
    return await this.paymentRepository.save(payment);
  }

  async findById(id: string): Promise<Payment | null> {
    return await this.paymentRepository.findOne({
      where: { id },
      relations: ['user', 'order'],
    });
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.findById(id);
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    return payment;
  }

  async findByIds(ids: string[]): Promise<Payment[]> {
    return await this.paymentRepository.findByIds(ids);
  }

  async findAll(): Promise<Payment[]> {
    return await this.paymentRepository.find({
      relations: ['user', 'order'],
    });
  }

  async update(id: string, data: Partial<Payment>): Promise<Payment | null> {
    await this.paymentRepository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const result = await this.paymentRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Payment not found');
    }
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Payment[]; total: number }> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.paymentRepository.findAndCount({
      relations: ['user', 'order'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data, total };
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Payment[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    const [data, total] = await this.paymentRepository.findAndCount({
      relations: ['user', 'order'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const totalPages = Math.ceil(total / limit);

    return { data, total, page, limit, totalPages };
  }

  async findByUserId(userId: string): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: { userId },
      relations: ['order'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByOrderId(orderId: string): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: { orderId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByStatus(status: PaymentStatus): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: { status },
      relations: ['user', 'order'],
    });
  }

  async findByProvider(provider: PaymentProvider): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: { provider },
      relations: ['user', 'order'],
    });
  }

  async findByTransactionId(transactionId: string): Promise<Payment | null> {
    return await this.paymentRepository.findOne({
      where: { transactionId },
      relations: ['user', 'order'],
    });
  }

  async findByPaymentIntentId(paymentIntentId: string): Promise<Payment | null> {
    return await this.paymentRepository.findOne({
      where: { paymentIntentId },
      relations: ['user', 'order'],
    });
  }

  async findByChargeId(chargeId: string): Promise<Payment | null> {
    return await this.paymentRepository.findOne({
      where: { chargeId },
      relations: ['user', 'order'],
    });
  }

  async updateStatus(id: string, status: PaymentStatus): Promise<Payment | null> {
    await this.paymentRepository.update(id, { status });
    return await this.findById(id);
  }

  async updateRefundAmount(id: string, refundedAmount: number): Promise<Payment | null> {
    await this.paymentRepository.update(id, { 
      refundedAmount,
      refundedAt: new Date(),
    });
    return await this.findById(id);
  }

  async getPaymentStats(): Promise<{
    totalPayments: number;
    totalAmount: number;
    completedPayments: number;
    failedPayments: number;
    pendingPayments: number;
    totalRefunded: number;
  }> {
    const [
      totalPayments,
      totalAmount,
      completedPayments,
      failedPayments,
      pendingPayments,
      totalRefunded,
    ] = await Promise.all([
      this.paymentRepository.count(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('SUM(payment.amount)', 'total')
        .where('payment.status = :status', { status: PaymentStatus.COMPLETED })
        .getRawOne()
        .then(result => parseFloat(result?.total || '0')),
      this.paymentRepository.count({ where: { status: PaymentStatus.COMPLETED } }),
      this.paymentRepository.count({ where: { status: PaymentStatus.FAILED } }),
      this.paymentRepository.count({ where: { status: PaymentStatus.PENDING } }),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('SUM(payment.refundedAmount)', 'total')
        .getRawOne()
        .then(result => parseFloat(result?.total || '0')),
    ]);

    return {
      totalPayments,
      totalAmount,
      completedPayments,
      failedPayments,
      pendingPayments,
      totalRefunded,
    };
  }

  async getPaymentsByDateRange(startDate: Date, endDate: Date): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: {
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        } as any,
      },
      relations: ['user', 'order'],
      order: { createdAt: 'DESC' },
    });
  }

  async getSuccessfulPaymentsByDateRange(startDate: Date, endDate: Date): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: {
        status: PaymentStatus.COMPLETED,
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        } as any,
      },
      relations: ['user', 'order'],
      order: { createdAt: 'DESC' },
    });
  }

  async count(options?: any): Promise<number> {
    return await this.paymentRepository.count(options);
  }
} 