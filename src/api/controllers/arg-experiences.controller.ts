import { Request, Response } from 'express';
import { ARGBuilderService } from '../../business/services/arg-builder.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, AuthorizationError } from '../../business/errors';

export class ARGExperiencesController {
  constructor(private argBuilderService: ARGBuilderService) {}

  create = async (req: AuthRequest, res: Response) => {
    try {
      const arg = await this.argBuilderService.createARG(req.user!.userId, req.body);
      res.status(201).json({
        success: true,
        data: arg
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  list = async (req: AuthRequest, res: Response) => {
    try {
      const args = await this.argBuilderService.getUserARGs(req.user!.userId);
      res.json({
        success: true,
        data: args
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getById = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const arg = await this.argBuilderService.getARGById(req.user!.userId, id);
      res.json({
        success: true,
        data: arg
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  update = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const arg = await this.argBuilderService.updateARG(req.user!.userId, id, req.body);
      res.json({
        success: true,
        data: arg
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  publish = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const arg = await this.argBuilderService.publishARG(req.user!.userId, id);
      res.json({
        success: true,
        data: arg
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  discover = async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const args = await this.argBuilderService.getPublicARGs(limit, offset);
      res.json({
        success: true,
        data: args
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

    console.error('ARG experiences controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
