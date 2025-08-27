import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Analytics, AnalyticsDocument } from './schemas/analytics.schema';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Analytics.name) private analyticsModel: Model<AnalyticsDocument>
  ) {}

  async trackEvent(eventData: Partial<Analytics>): Promise<Analytics> {
    const analytics = new this.analyticsModel({
      ...eventData,
      timestamp: new Date(),
    });
    return analytics.save();
  }

  async getEventsByType(eventType: string, limit = 100): Promise<Analytics[]> {
    return this.analyticsModel
      .find({ eventType })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }

  async getUserEvents(userId: string, limit = 100): Promise<Analytics[]> {
    return this.analyticsModel
      .find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .exec();
  }

  async getAnalyticsSummary(): Promise<{
    totalEvents: number;
    eventsByType: Record<string, number>;
    recentActivity: Analytics[];
  }> {
    const totalEvents = await this.analyticsModel.countDocuments();
    const eventsByType = await this.analyticsModel.aggregate([
      { $group: { _id: '$eventType', count: { $sum: 1 } } }
    ]);
    const recentActivity = await this.analyticsModel
      .find()
      .sort({ timestamp: -1 })
      .limit(10)
      .exec();

    const eventsByTypeMap = eventsByType.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    return {
      totalEvents,
      eventsByType: eventsByTypeMap,
      recentActivity,
    };
  }
} 