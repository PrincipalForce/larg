import { Request, Response } from 'express';
import { PhoneSystemService } from '../../business/services/phone-system.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, AuthorizationError } from '../../business/errors';

export class PhoneController {
  constructor(private phoneService: PhoneSystemService) {}

  provisionNumber = async (req: AuthRequest, res: Response) => {
    try {
      const resource = await this.phoneService.provisionPhoneNumber(req.user!.userId, req.body);
      res.status(201).json({
        success: true,
        data: resource
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  createIVRFlow = async (req: AuthRequest, res: Response) => {
    try {
      const flow = await this.phoneService.createIVRFlow(req.user!.userId, req.body);
      res.status(201).json({
        success: true,
        data: flow
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getResources = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const resources = await this.phoneService.getARGResources(req.user!.userId, argId);
      res.json({
        success: true,
        data: resources
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getCallLogs = async (req: AuthRequest, res: Response) => {
    try {
      const { resourceId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const logs = await this.phoneService.getCallLogs(req.user!.userId, resourceId, limit, offset);
      res.json({
        success: true,
        data: logs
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

    console.error('Phone controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
