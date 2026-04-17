import { Request, Response } from 'express';
import { ARGBuilderService } from '../../business/services/arg-builder.service';
import { NarrativeEngineService } from '../../business/services/narrative-engine.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, AuthorizationError } from '../../business/errors';

export class NarrativesController {
  constructor(
    private argBuilderService: ARGBuilderService,
    private narrativeEngineService: NarrativeEngineService
  ) {}

  getNarrativeGraph = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const graph = await this.argBuilderService.getNarrativeGraph(req.user!.userId, id);
      res.json({
        success: true,
        data: graph
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  createNode = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const nodeData = { ...req.body, argExperienceId: id };
      
      const node = await this.argBuilderService.createNarrativeNode(req.user!.userId, nodeData);
      res.status(201).json({
        success: true,
        data: node
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  updateNode = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const node = await this.argBuilderService.updateNarrativeNode(req.user!.userId, id, req.body);
      res.json({
        success: true,
        data: node
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  deleteNode = async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      await this.argBuilderService.deleteNarrativeNode(req.user!.userId, id);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getStartNode = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const startNode = await this.narrativeEngineService.getStartNode(argId);
      res.json({
        success: true,
        data: startNode
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  completeNode = async (req: AuthRequest, res: Response) => {
    try {
      const { nodeId } = req.params;
      const { completionData } = req.body;
      
      const nextNodes = await this.narrativeEngineService.completeNode(
        req.user!.userId,
        nodeId,
        completionData
      );
      
      res.json({
        success: true,
        data: {
          nextNodes,
          completed: true
        }
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getProgress = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.params;
      const progress = await this.narrativeEngineService.getUserProgress(req.user!.userId, argId);
      const completedNodes = await this.narrativeEngineService.getCompletedNodes(req.user!.userId, argId);
      
      res.json({
        success: true,
        data: {
          progress,
          completedNodes
        }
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

    console.error('Narratives controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
