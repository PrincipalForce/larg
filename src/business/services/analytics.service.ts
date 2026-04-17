import { ARGAnalyticsRepository } from '../../data/repositories/arg-analytics.repository';
import { ARGExperienceRepository } from '../../data/repositories/arg-experience.repository';
import { AnalyticsEvent } from '../types';
import { analyticsEventSchema } from '../validators';
import { NotFoundError, AuthorizationError } from '../errors';
import logger from '../../config/logger';

interface AnalyticsFilter {
  startDate?: string;
  endDate?: string;
  eventType?: string;
}

export class AnalyticsService {
  constructor(
    private analyticsRepository: ARGAnalyticsRepository,
    private argRepository: ARGExperienceRepository
  ) {}

  async trackEvent(event: AnalyticsEvent & { argExperienceId: string }) {
    const validated = analyticsEventSchema.parse(event);
    
    logger.debug('Tracking analytics event', { 
      eventType: validated.eventType,
      argId: event.argExperienceId,
      userId: validated.userId 
    });
    
    return await this.analyticsRepository.create({
      ...validated,
      argExperienceId: event.argExperienceId,
      timestamp: new Date()
    });
  }

  async getARGAnalytics(userId: string, argId: string, filters: AnalyticsFilter) {
    // Verify user owns the ARG
    await this.verifyARGOwnership(userId, argId);
    
    const startDate = filters.startDate ? new Date(filters.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = filters.endDate ? new Date(filters.endDate) : new Date();
    
    logger.info('Retrieving ARG analytics', { 
      userId, 
      argId, 
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString() 
    });
    
    const events = await this.analyticsRepository.findByArgId(argId, {
      startDate,
      endDate,
      eventType: filters.eventType
    });

    // Process analytics data
    const summary

```typescript
