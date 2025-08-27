import { Module } from '@nestjs/common';
import { AdminController } from './controllers/admin.controller';
import { OrdersModule } from '@/modules/orders/orders.module';
import { ProductsModule } from '@/modules/products/products.module';
import { UsersModule } from '@/modules/users/users.module';
import { ReviewsModule } from '@/modules/reviews/reviews.module';
import { PaymentsModule } from '@/modules/payments/payments.module';

@Module({
  imports: [
    OrdersModule,
    ProductsModule,
    UsersModule,
    ReviewsModule,
    PaymentsModule,
  ],
  controllers: [AdminController],
  providers: [],
  exports: [],
})
export class AdminModule {} 