import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { UserRole } from '@/modules/users/entities/user.entity';
import { OrderService } from '@/modules/orders/services/order.service';
import { ProductService } from '@/modules/products/services/product.service';
import { UserService } from '@/modules/users/services/user.service';
import { ReviewService } from '@/modules/reviews/services/review.service';
import { PaymentService } from '@/modules/payments/services/payment.service';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly orderService: OrderService,
    private readonly productService: ProductService,
    private readonly userService: UserService,
    private readonly reviewService: ReviewService,
    private readonly paymentService: PaymentService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics retrieved successfully' })
  async getDashboardStats() {
          const [
        orderStats,
        productStats,
        userStats,
        pendingReviews,
        paymentStats,
      ] = await Promise.all([
        this.orderService.getOrderStats(),
        this.productService.getProductStats(),
        this.userService.getUserStats(),
        this.reviewService.findPendingReviews(),
        this.paymentService.getPaymentStats(),
      ]);

      return {
        orders: orderStats,
        products: productStats,
        users: userStats,
        pendingReviews: pendingReviews.length,
        payments: paymentStats,
      };
  }

  @Get('orders/stats')
  @ApiOperation({ summary: 'Get order statistics' })
  @ApiResponse({ status: 200, description: 'Order statistics retrieved successfully' })
  async getOrderStats() {
    return await this.orderService.getOrderStats();
  }

  @Get('products/stats')
  @ApiOperation({ summary: 'Get product statistics' })
  @ApiResponse({ status: 200, description: 'Product statistics retrieved successfully' })
  async getProductStats() {
    return await this.productService.getProductStats();
  }

  @Get('users/stats')
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiResponse({ status: 200, description: 'User statistics retrieved successfully' })
  async getUserStats() {
    return await this.userService.getUserStats();
  }

  @Get('reviews/pending')
  @ApiOperation({ summary: 'Get pending reviews' })
  @ApiResponse({ status: 200, description: 'Pending reviews retrieved successfully' })
  async getPendingReviews() {
    return await this.reviewService.findPendingReviews();
  }

  @Get('payments/stats')
  @ApiOperation({ summary: 'Get payment statistics' })
  @ApiResponse({ status: 200, description: 'Payment statistics retrieved successfully' })
  async getPaymentStats() {
    return await this.paymentService.getPaymentStats();
  }
} 