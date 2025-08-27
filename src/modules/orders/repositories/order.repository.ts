import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderItem } from '../entities/order.entity';
import { IBaseRepository, IPaginatedRepository } from '@/common/interfaces/base-repository.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';
import { OrderStatus, PaymentStatus } from '../entities/order.entity';

@Injectable()
export class OrderRepository implements IBaseRepository<Order>, IPaginatedRepository<Order> {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
  ) {}

  async create(data: Partial<Order>): Promise<Order> {
    const order = this.orderRepository.create(data);
    return await this.orderRepository.save(order);
  }

  async findById(id: string): Promise<Order | null> {
    return await this.orderRepository.findOne({
      where: { id },
      relations: ['items', 'user'],
    });
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async findByIds(ids: string[]): Promise<Order[]> {
    return await this.orderRepository.findByIds(ids);
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      relations: ['items', 'user'],
    });
  }

  async update(id: string, data: Partial<Order>): Promise<Order | null> {
    await this.orderRepository.update(id, data);
    return await this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const result = await this.orderRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Order not found');
    }
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Order[]; total: number }> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.orderRepository.findAndCount({
      relations: ['items', 'user'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data, total };
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;

    const [data, total] = await this.orderRepository.findAndCount({
      relations: ['items', 'user'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const totalPages = Math.ceil(total / limit);

    return { data, total, page, limit, totalPages };
  }

  async findByUserId(userId: string): Promise<Order[]> {
    return await this.orderRepository.find({
      where: { userId },
      relations: ['items'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByStatus(status: OrderStatus): Promise<Order[]> {
    return await this.orderRepository.find({
      where: { status },
      relations: ['items', 'user'],
    });
  }

  async findByPaymentStatus(paymentStatus: PaymentStatus): Promise<Order[]> {
    return await this.orderRepository.find({
      where: { paymentStatus },
      relations: ['items', 'user'],
    });
  }

  async findOrderWithItems(orderId: string): Promise<Order | null> {
    return await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['items', 'user'],
    });
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null> {
    await this.orderRepository.update(orderId, { status });
    return await this.findById(orderId);
  }

  async updatePaymentStatus(orderId: string, paymentStatus: PaymentStatus): Promise<Order | null> {
    await this.orderRepository.update(orderId, { paymentStatus });
    return await this.findById(orderId);
  }

  async getOrderStats(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
  }> {
    const [totalOrders, totalRevenue, pendingOrders, completedOrders] = await Promise.all([
      this.orderRepository.count(),
      this.orderRepository
        .createQueryBuilder('order')
        .select('SUM(order.total)', 'total')
        .where('order.paymentStatus = :status', { status: PaymentStatus.PAID })
        .getRawOne()
        .then(result => parseFloat(result?.total || '0')),
      this.orderRepository.count({ where: { status: OrderStatus.PENDING } }),
      this.orderRepository.count({ where: { status: OrderStatus.DELIVERED } }),
    ]);

    return {
      totalOrders,
      totalRevenue,
      pendingOrders,
      completedOrders,
    };
  }

  async createOrderItems(items: Partial<OrderItem>[]): Promise<OrderItem[]> {
    const orderItems = this.orderItemRepository.create(items);
    return await this.orderItemRepository.save(orderItems);
  }

  async deleteOrderItems(orderId: string): Promise<void> {
    await this.orderItemRepository.delete({ orderId });
  }
} 