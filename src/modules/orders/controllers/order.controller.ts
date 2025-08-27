import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrderService } from '../services/order.service';
import { CreateOrderDto } from '../dto/create-order.dto';
import { UpdateOrderDto } from '../dto/update-order.dto';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { UserRole } from '@/modules/users/entities/user.entity';
import { OrderStatus, PaymentStatus } from '../entities/order.entity';
import { PaginationDto } from '@/common/dto/pagination.dto';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - insufficient stock or invalid data' })
  @ApiResponse({ status: 404, description: 'Product or user not found' })
  async create(@Body() createOrderDto: CreateOrderDto, @Request() req) {
    return await this.orderService.create(createOrderDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all orders (Admin only)' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async findAll(@Query() paginationDto: PaginationDto) {
    return await this.orderService.findPaginated(paginationDto);
  }

  @Get('my-orders')
  @ApiOperation({ summary: 'Get current user orders' })
  @ApiResponse({ status: 200, description: 'User orders retrieved successfully' })
  async findMyOrders(@Request() req) {
    return await this.orderService.findByUserId(req.user.id);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get order statistics (Admin only)' })
  @ApiResponse({ status: 200, description: 'Order stats retrieved successfully' })
  @Roles(UserRole.ADMIN)
  async getOrderStats() {
    return await this.orderService.getOrderStats();
  }

  @Get('status/:status')
  @ApiOperation({ summary: 'Get orders by status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Orders by status retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus })
  @Roles(UserRole.ADMIN)
  async findByStatus(@Param('status') status: OrderStatus) {
    return await this.orderService.findByStatus(status);
  }

  @Get('payment-status/:paymentStatus')
  @ApiOperation({ summary: 'Get orders by payment status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Orders by payment status retrieved successfully' })
  @ApiQuery({ name: 'paymentStatus', enum: PaymentStatus })
  @Roles(UserRole.ADMIN)
  async findByPaymentStatus(@Param('paymentStatus') paymentStatus: PaymentStatus) {
    return await this.orderService.findByPaymentStatus(paymentStatus);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({ status: 200, description: 'Order retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Param('id') id: string, @Request() req) {
    const order = await this.orderService.findById(id);
    
    // Users can only view their own orders, admins can view all
    if (req.user.role !== UserRole.ADMIN && order.userId !== req.user.id) {
      throw new Error('Unauthorized');
    }
    
    return order;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update order (Admin only)' })
  @ApiResponse({ status: 200, description: 'Order updated successfully' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @ApiResponse({ status: 409, description: 'Cannot update completed or cancelled order' })
  @Roles(UserRole.ADMIN)
  async update(@Param('id') id: string, @Body() updateOrderDto: UpdateOrderDto) {
    return await this.orderService.update(id, updateOrderDto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update order status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Order status updated successfully' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @ApiQuery({ name: 'status', enum: OrderStatus })
  @Roles(UserRole.ADMIN)
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
  ) {
    return await this.orderService.updateOrderStatus(id, status);
  }

  @Patch(':id/payment-status')
  @ApiOperation({ summary: 'Update payment status (Admin only)' })
  @ApiResponse({ status: 200, description: 'Payment status updated successfully' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @ApiQuery({ name: 'paymentStatus', enum: PaymentStatus })
  @Roles(UserRole.ADMIN)
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body('paymentStatus') paymentStatus: PaymentStatus,
  ) {
    return await this.orderService.updatePaymentStatus(id, paymentStatus);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete order (Admin only)' })
  @ApiResponse({ status: 200, description: 'Order deleted successfully' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete completed order' })
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string) {
    return await this.orderService.delete(id);
  }
} 