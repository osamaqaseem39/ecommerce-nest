import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: this.configService.get('SMTP_SECURE', false),
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get('SMTP_FROM'),
        ...options,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${options.to}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
      throw error;
    }
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const html = `
      <h1>Welcome to Our Ecommerce Platform!</h1>
      <p>Hello ${name},</p>
      <p>Thank you for registering with us. We're excited to have you on board!</p>
      <p>Best regards,<br>The Ecommerce Team</p>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Welcome to Our Ecommerce Platform',
      html,
    });
  }

  async sendOrderConfirmationEmail(email: string, orderData: {
    orderNumber: string;
    total: number;
    items: any[];
  }): Promise<void> {
    const itemsHtml = orderData.items.map(item => 
      `<tr><td>${item.productName}</td><td>${item.quantity}</td><td>$${item.price}</td><td>$${item.total}</td></tr>`
    ).join('');

    const html = `
      <h1>Order Confirmation</h1>
      <p>Your order #${orderData.orderNumber} has been confirmed and is being processed.</p>
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr><th>Product</th><th>Quantity</th><th>Price</th><th>Total</th></tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      <p><strong>Total: $${orderData.total}</strong></p>
      <p>We'll notify you when your order ships.</p>
      <p>Thank you for your purchase!</p>
    `;

    await this.sendEmail({
      to: email,
      subject: `Order Confirmation - #${orderData.orderNumber}`,
      html,
    });
  }

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<void> {
    const resetUrl = `${this.configService.get('FRONTEND_URL')}/reset-password?token=${resetToken}`;
    
    const html = `
      <h1>Password Reset Request</h1>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>If you didn't request this, please ignore this email.</p>
      <p>This link will expire in 1 hour.</p>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Password Reset Request',
      html,
    });
  }

  async sendPaymentConfirmationEmail(email: string, paymentData: {
    orderNumber: string;
    amount: number;
    paymentId: string;
  }): Promise<void> {
    const html = `
      <h1>Payment Confirmation</h1>
      <p>Your payment for order #${paymentData.orderNumber} has been processed successfully.</p>
      <p><strong>Amount Paid: $${paymentData.amount}</strong></p>
      <p><strong>Payment ID: ${paymentData.paymentId}</strong></p>
      <p>Thank you for your payment!</p>
      <p>Best regards,<br>The Ecommerce Team</p>
    `;

    await this.sendEmail({
      to: email,
      subject: `Payment Confirmation - Order #${paymentData.orderNumber}`,
      html,
    });
  }

  async sendRefundConfirmationEmail(email: string, refundData: {
    orderNumber: string;
    refundAmount: number;
    totalAmount: number;
    reason?: string;
  }): Promise<void> {
    const html = `
      <h1>Refund Confirmation</h1>
      <p>Your refund for order #${refundData.orderNumber} has been processed.</p>
      <p><strong>Refund Amount: $${refundData.refundAmount}</strong></p>
      <p><strong>Original Amount: $${refundData.totalAmount}</strong></p>
      ${refundData.reason ? `<p><strong>Reason: ${refundData.reason}</strong></p>` : ''}
      <p>The refund will be credited to your original payment method within 5-10 business days.</p>
      <p>Thank you for your patience!</p>
      <p>Best regards,<br>The Ecommerce Team</p>
    `;

    await this.sendEmail({
      to: email,
      subject: `Refund Confirmation - Order #${refundData.orderNumber}`,
      html,
    });
  }
} 