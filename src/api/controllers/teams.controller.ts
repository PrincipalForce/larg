import { Request, Response } from 'express';
import { CollaborationService } from '../../business/services/collaboration.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, AuthorizationError, ConflictError } from '../../business/errors';

export class TeamsController {
  constructor(private collaborationService: CollaborationService) {}

  create = async (req: AuthRequest, res: Response) => {
    try {
      const team = await this.collaborationService.createTeam(req.user!.userId, req.body);
      res.status(201).json({
        success: true,
        data: team
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  list = async (req: AuthRequest, res: Response) => {
    try {
      const teams = await this.collaborationService.getUserTeams(req.user!.userId);
      res.json({
        success: true,
        data: teams
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  join = async (req: AuthRequest, res: Response) => {
    try {
      const team = await this.collaborationService.joinTeam(req.user!.userId, req.body);
      res.json({
        success: true,
        data: team
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  leave = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      await this.collaborationService.leaveTeam(req.user!.userId, id);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getMembers = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const members = await this.collaborationService.getTeamMembers(req.user!.userId, id);
      res.json({
        success: true,
        data: members
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getChatMessages = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const messages = await this.collaborationService.getChatMessages(
        req.user!.userId,
        id,
        limit,
        offset
      );
      
      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  sendChatMessage = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const messageData = { ...req.body, teamId: id };
      
      const message = await this.collaborationService.sendChatMessage(req.user!.userId, messageData);
      res.status(201).json({
        success: true,
        data: message
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getProgress = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const progress = await this.collaborationService.getTeamProgress(req.user!.userId, id);
      res.json({
        success: true,
        data: progress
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

    if (error instanceof ValidationError || error instanceof ConflictError) {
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

    console.error('Teams controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
