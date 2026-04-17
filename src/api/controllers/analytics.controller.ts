import { Request, Response } from 'express';
import { AnalyticsService } from '../../business/services/analytics.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, AuthorizationError } from '../../business/errors';

export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  getARGAnalytics = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const { startDate, endDate, eventType } = req.query;
      
      const analytics = await this.analyticsService.getARGAnalytics(
        req.user!.userId,
        argId,
        {
          startDate: startDate as string,
          endDate: endDate as string,
          eventType: eventType as string
        }
      );
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  trackEvent = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const event = await this.analyticsService.trackEvent({
        ...req.body,
        argExperienceId: argId,
        userId: req.user!.userId
      });
      
      res.status(201).json({
        success: true,
        data: event
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getPlayerMetrics = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const metrics = await this.analyticsService.getPlayerMetrics(req.user!.userId, argId);
      res.json({
        success: true,
        data: metrics
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getEngagementReport = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const { period } = req.query;
      
      const report = await this.analyticsService.getEngagementReport(
        req.user!.userId,
        argId,
        period as string || 'week'
      );
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError(error: any, res: Response) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.errors
      });
    }

    if (error instanceof ValidationError) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    if (error instanceof NotFoundError) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }

    if (error instanceof AuthorizationError) {
      return res.status(403).json({
        success: false,
        error: error.message
      });
    }

    console.error('Analytics controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
