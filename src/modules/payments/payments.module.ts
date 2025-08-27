import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';
import { StripeService } from './services/stripe.service';
import { PaymentRepository } from './repositories/payment.repository';
import { Order } from '@/modules/orders/entities/order.entity';
import { User } from '@/modules/users/entities/user.entity';
import { CommonModule } from '@/common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Order, User]),
    CommonModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, StripeService, PaymentRepository],
  exports: [PaymentService, StripeService, PaymentRepository],
})
export class PaymentsModule {} 