import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderItem, OrderStatus, PaymentStatus } from '../entities/order.entity';
import { OrderRepository } from '../repositories/order.repository';
import { CreateOrderDto, CreateOrderItemDto } from '../dto/create-order.dto';
import { UpdateOrderDto } from '../dto/update-order.dto';
import { IBaseService, IPaginatedService } from '@/common/interfaces/base-service.interface';
import { PaginationDto } from '@/common/dto/pagination.dto';
import { Product } from '@/modules/products/entities/product.entity';
import { User } from '@/modules/users/entities/user.entity';
import { EmailService } from '@/common/services/email.service';
import { LoggerService } from '@/common/services/logger.service';

@Injectable()
export class OrderService implements IBaseService<Order>, IPaginatedService<Order> {
  constructor(
    private readonly orderRepository: OrderRepository,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly logger: LoggerService,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate products and check stock availability
    const validatedItems = await this.validateOrderItems(createOrderDto.items);

    // Calculate order totals
    const { subtotal, items } = await this.calculateOrderTotals(validatedItems);

    // Calculate tax and shipping (simplified calculation)
    const tax = subtotal * 0.1; // 10% tax
    const shippingCost = subtotal > 100 ? 0 : 10; // Free shipping over $100
    const total = subtotal + tax + shippingCost;

    // Create order
    const order = await this.orderRepository.create({
      userId,
      orderNumber: this.generateOrderNumber(),
      status: OrderStatus.PENDING,
      subtotal,
      tax,
      shippingCost,
      total,
      shippingAddress: createOrderDto.shippingAddress,
      billingAddress: createOrderDto.billingAddress,
      paymentMethod: createOrderDto.paymentMethod,
      paymentStatus: PaymentStatus.PENDING,
      notes: createOrderDto.notes,
    });

    // Create order items
    const orderItems = await this.orderRepository.createOrderItems(
      items.map(item => ({
        orderId: order.id,
        productId: item.product.id,
        productName: item.product.name,
        productSku: item.product.sku,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
      }))
    );

    // Deduct stock from products
    await this.deductStockFromProducts(items);

    // Send order confirmation email
    try {
      await this.emailService.sendOrderConfirmationEmail(user.email, {
        orderNumber: order.orderNumber,
        total: order.total,
        items: orderItems,
      });
    } catch (error) {
      this.logger.error('Failed to send order confirmation email', error);
    }

    // Return order with items
    return await this.orderRepository.findOrderWithItems(order.id);
  }

  async findById(id: string): Promise<Order | null> {
    return await this.orderRepository.findById(id);
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.findAll();
  }

  async update(id: string, updateOrderDto: UpdateOrderDto): Promise<Order | null> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // If order is already completed or cancelled, prevent updates
    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CANCELLED) {
      throw new ConflictException('Cannot update completed or cancelled order');
    }

    // Filter out items from updateOrderDto since they should be updated separately
    const { items, ...updateData } = updateOrderDto;
    
    return await this.orderRepository.update(id, updateData);
  }

  async delete(id: string): Promise<void> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // If order is already delivered, prevent deletion
    if (order.status === OrderStatus.DELIVERED) {
      throw new ConflictException('Cannot delete delivered order');
    }

    // If order is cancelled or pending, restore stock
    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.PENDING) {
      await this.restoreStockFromOrder(order);
    }

    await this.orderRepository.delete(id);
  }

  async findPaginated(paginationDto: PaginationDto): Promise<{ data: Order[]; total: number }> {
    return await this.orderRepository.findPaginated(paginationDto);
  }

  async findWithPagination(page: number, limit: number): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return await this.orderRepository.findWithPagination(page, limit);
  }

  async findByUserId(userId: string): Promise<Order[]> {
    return await this.orderRepository.findByUserId(userId);
  }

  async findByStatus(status: OrderStatus): Promise<Order[]> {
    return await this.orderRepository.findByStatus(status);
  }

  async findByPaymentStatus(paymentStatus: PaymentStatus): Promise<Order[]> {
    return await this.orderRepository.findByPaymentStatus(paymentStatus);
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Handle stock restoration for cancelled orders
    if (status === OrderStatus.CANCELLED && order.status !== OrderStatus.CANCELLED) {
      await this.restoreStockFromOrder(order);
    }

    // Handle stock deduction for confirmed orders
    if (status === OrderStatus.CONFIRMED && order.status === OrderStatus.PENDING) {
      // Stock was already deducted during order creation, just update status
    }

    return await this.orderRepository.updateOrderStatus(orderId, status);
  }

  async updatePaymentStatus(orderId: string, paymentStatus: PaymentStatus): Promise<Order | null> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return await this.orderRepository.updatePaymentStatus(orderId, paymentStatus);
  }

  async getOrderStats(): Promise<{
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
  }> {
    return await this.orderRepository.getOrderStats();
  }

  // Inventory Management Methods

  private async validateOrderItems(items: CreateOrderItemDto[]): Promise<Array<{
    product: Product;
    quantity: number;
    price: number;
    total: number;
  }>> {
    const validatedItems = [];

    for (const item of items) {
      const product = await this.productRepository.findOne({
        where: { id: item.productId, isActive: true },
      });

      if (!product) {
        throw new NotFoundException(`Product with ID ${item.productId} not found or inactive`);
      }

      if (product.stockQuantity < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${product.name}. Available: ${product.stockQuantity}, Requested: ${item.quantity}`
        );
      }

      const price = product.salePrice || product.price;
      const total = price * item.quantity;

      validatedItems.push({
        product,
        quantity: item.quantity,
        price,
        total,
      });
    }

    return validatedItems;
  }

  private async calculateOrderTotals(validatedItems: Array<{
    product: Product;
    quantity: number;
    price: number;
    total: number;
  }>): Promise<{
    subtotal: number;
    items: Array<{
      product: Product;
      quantity: number;
      price: number;
      total: number;
    }>;
  }> {
    const subtotal = validatedItems.reduce((sum, item) => sum + item.total, 0);

    return {
      subtotal,
      items: validatedItems,
    };
  }

  private async deductStockFromProducts(items: Array<{
    product: Product;
    quantity: number;
    price: number;
    total: number;
  }>): Promise<void> {
    for (const item of items) {
      await this.productRepository.update(item.product.id, {
        stockQuantity: item.product.stockQuantity - item.quantity,
      });
    }
  }

  private async restoreStockFromOrder(order: Order): Promise<void> {
    const orderWithItems = await this.orderRepository.findOrderWithItems(order.id);
    if (!orderWithItems?.items) return;

    for (const item of orderWithItems.items) {
      const product = await this.productRepository.findOne({
        where: { id: item.productId },
      });

      if (product) {
        await this.productRepository.update(item.productId, {
          stockQuantity: product.stockQuantity + item.quantity,
        });
      }
    }
  }

  private generateOrderNumber(): string {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `ORD-${timestamp}-${random}`;
  }
} 