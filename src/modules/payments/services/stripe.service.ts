import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  private stripe: Stripe;

  constructor(private configService: ConfigService) {
    this.stripe = new Stripe(this.configService.get('STRIPE_SECRET_KEY'), {
      apiVersion: '2023-10-16',
    });
  }

  async createPaymentIntent(amount: number, currency: string = 'usd', metadata?: Record<string, any>): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      this.logger.log(`Payment intent created: ${paymentIntent.id}`);
      return paymentIntent;
    } catch (error) {
      this.logger.error('Failed to create payment intent', error);
      throw new BadRequestException('Failed to create payment intent');
    }
  }

  async confirmPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.confirm(paymentIntentId);
      this.logger.log(`Payment intent confirmed: ${paymentIntentId}`);
      return paymentIntent;
    } catch (error) {
      this.logger.error('Failed to confirm payment intent', error);
      throw new BadRequestException('Failed to confirm payment intent');
    }
  }

  async retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      this.logger.error('Failed to retrieve payment intent', error);
      throw new BadRequestException('Failed to retrieve payment intent');
    }
  }

  async createCharge(amount: number, currency: string = 'usd', paymentMethodId: string, metadata?: Record<string, any>): Promise<Stripe.Charge> {
    try {
      const charge = await this.stripe.charges.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        source: paymentMethodId,
        metadata,
      });

      this.logger.log(`Charge created: ${charge.id}`);
      return charge;
    } catch (error) {
      this.logger.error('Failed to create charge', error);
      throw new BadRequestException('Failed to create charge');
    }
  }

  async refundCharge(chargeId: string, amount?: number, reason?: string): Promise<Stripe.Refund> {
    try {
      const refundParams: Stripe.RefundCreateParams = {
        charge: chargeId,
      };

      if (amount) {
        refundParams.amount = Math.round(amount * 100); // Convert to cents
      }

      if (reason) {
        refundParams.reason = reason as Stripe.RefundCreateParams.Reason;
      }

      const refund = await this.stripe.refunds.create(refundParams);
      this.logger.log(`Refund created: ${refund.id}`);
      return refund;
    } catch (error) {
      this.logger.error('Failed to create refund', error);
      throw new BadRequestException('Failed to create refund');
    }
  }

  async createCustomer(email: string, name?: string, metadata?: Record<string, any>): Promise<Stripe.Customer> {
    try {
      const customer = await this.stripe.customers.create({
        email,
        name,
        metadata,
      });

      this.logger.log(`Customer created: ${customer.id}`);
      return customer;
    } catch (error) {
      this.logger.error('Failed to create customer', error);
      throw new BadRequestException('Failed to create customer');
    }
  }

  async attachPaymentMethod(paymentMethodId: string, customerId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await this.stripe.paymentMethods.attach(paymentMethodId, {
        customer: customerId,
      });

      this.logger.log(`Payment method attached: ${paymentMethodId}`);
      return paymentMethod;
    } catch (error) {
      this.logger.error('Failed to attach payment method', error);
      throw new BadRequestException('Failed to attach payment method');
    }
  }

  async createSetupIntent(customerId: string, metadata?: Record<string, any>): Promise<Stripe.SetupIntent> {
    try {
      const setupIntent = await this.stripe.setupIntents.create({
        customer: customerId,
        metadata,
      });

      this.logger.log(`Setup intent created: ${setupIntent.id}`);
      return setupIntent;
    } catch (error) {
      this.logger.error('Failed to create setup intent', error);
      throw new BadRequestException('Failed to create setup intent');
    }
  }

  async getPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await this.stripe.paymentMethods.retrieve(paymentMethodId);
      return paymentMethod;
    } catch (error) {
      this.logger.error('Failed to retrieve payment method', error);
      throw new BadRequestException('Failed to retrieve payment method');
    }
  }

  async listCustomerPaymentMethods(customerId: string): Promise<Stripe.PaymentMethod[]> {
    try {
      const paymentMethods = await this.stripe.paymentMethods.list({
        customer: customerId,
        type: 'card',
      });

      return paymentMethods.data;
    } catch (error) {
      this.logger.error('Failed to list customer payment methods', error);
      throw new BadRequestException('Failed to list customer payment methods');
    }
  }

  async detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await this.stripe.paymentMethods.detach(paymentMethodId);
      this.logger.log(`Payment method detached: ${paymentMethodId}`);
      return paymentMethod;
    } catch (error) {
      this.logger.error('Failed to detach payment method', error);
      throw new BadRequestException('Failed to detach payment method');
    }
  }

  async createWebhookEvent(payload: string, signature: string, secret: string): Promise<Stripe.Event> {
    try {
      const event = this.stripe.webhooks.constructEvent(payload, signature, secret);
      return event;
    } catch (error) {
      this.logger.error('Failed to create webhook event', error);
      throw new BadRequestException('Invalid webhook signature');
    }
  }

  getStripe(): Stripe {
    return this.stripe;
  }
} 