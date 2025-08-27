import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AnalyticsDocument = Analytics & Document;

@Schema({ timestamps: true })
export class Analytics {
  @Prop({ required: true })
  eventType: string;

  @Prop({ required: true })
  userId?: string;

  @Prop({ required: true })
  sessionId: string;

  @Prop({ type: Object })
  metadata: Record<string, any>;

  @Prop({ type: Object })
  userAgent: Record<string, any>;

  @Prop()
  ipAddress?: string;

  @Prop()
  timestamp: Date;

  @Prop({ type: Object })
  pageData?: Record<string, any>;

  @Prop({ type: Object })
  productData?: Record<string, any>;

  @Prop({ type: Object })
  cartData?: Record<string, any>;
}

export const AnalyticsSchema = SchemaFactory.createForClass(Analytics); 