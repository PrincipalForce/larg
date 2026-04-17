import { ARGExperienceRepository } from '../../data/repositories/arg-experience.repository';
import { NarrativeNodeRepository } from '../../data/repositories/narrative-node.repository';
import { CreateARGRequest, CreateNarrativeNodeRequest } from '../types';
import { createARGSchema, createNarrativeNodeSchema } from '../validators';
import { NotFoundError, AuthorizationError, ValidationError } from '../errors';

export class ARGBuilderService {
  constructor(
    private argRepository: ARGExperienceRepository,
    private nodeRepository: NarrativeNodeRepository
  ) {}

  async createARG(userId: string, request: CreateARGRequest) {
    const validated = createARGSchema.parse(request);
    
    return await this.argRepository.create({
      ...validated,
      creatorId: userId,
      narrativeGraph: { nodes: [], connections: [] },
      settings: validated.settings || {}
    });
  }

  async getARGById(userId: string, argId: string) {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    // Check if user has access (creator or published ARG)
    if (arg.creatorId !== userId && arg.status !== 'PUBLISHED') {
      throw new AuthorizationError('Access denied');
    }

    return arg;
  }

  async updateARG(userId: string, argId: string, updates: Partial<CreateARGRequest>) {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    if (arg.creatorId !== userId) {
      throw new AuthorizationError('Only the creator can update this ARG');
    }

    return await this.argRepository.update(argId, updates);
  }

  async publishARG(userId: string, argId: string) {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    if (arg.creatorId !== userId) {
      throw new AuthorizationError('Only the creator can publish this ARG');
    }

    // Validate ARG has at least one start node
    const startNodes = await this.nodeRepository.findByArgId(argId, { isStartNode: true });
    if (startNodes.length === 0) {
      throw new ValidationError('ARG must have at least one start node to be published');
    }

    return await this.argRepository.updateStatus(argId, 'PUBLISHED');
  }

  async createNarrativeNode(userId: string, request: CreateNarrativeNodeRequest) {
    const validated = createNarrativeNodeSchema.parse(request);
    
    // Verify user owns the ARG
    const arg = await this.argRepository.findById(validated.argExperienceId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    if (arg.creatorId !== userId) {
      throw new AuthorizationError('Only the creator can add nodes to this ARG');
    }

    // If this is a start node, ensure no other start nodes exist
    if (validated.isStartNode) {
      const existingStartNodes = await this.nodeRepository.findByArgId(
        validated.argExperienceId, 
        { isStartNode: true }
      );
      if (existingStartNodes.length > 0) {
        throw new ValidationError('ARG can only have one start node');
      }
    }

    return await this.nodeRepository.create(validated);
  }

  async updateNarrativeNode(userId: string, nodeId: string, updates: Partial<CreateNarrativeNodeRequest>) {
    const node = await this.nodeRepository.findById(nodeId);
    if (!node) {
      throw new NotFoundError('Narrative node');
    }

    // Verify user owns the ARG
    const arg = await this.argRepository.findById(node.argExperienceId);
    if (!arg || arg.creatorId !== userId) {
      throw new AuthorizationError('Only the creator can update this node');
    }

    return await this.nodeRepository.update(nodeId, updates);
  }

  async deleteNarrativeNode(userId: string, nodeId: string) {
    const node = await this.nodeRepository.findById(nodeId);
    if (!node) {
      throw new NotFoundError('Narrative node');
    }

    // Verify user owns the ARG
    const arg = await this.argRepository.findById(node.argExperienceId);
    if (!arg || arg.creatorId !== userId) {
      throw new AuthorizationError('Only the creator can delete this node');
    }

    return await this.nodeRepository.delete(nodeId);
  }

  async getNarrativeGraph(userId: string, argId: string) {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    // Check if user has access (creator or published ARG)
    if (arg.creatorId !== userId && arg.status !== 'PUBLISHED') {
      throw new AuthorizationError('Access denied');
    }

    const nodes = await this.nodeRepository.findByArgId(argId);
    const connections = await this.nodeRepository.findConnectionsByArgId(argId);
    
    return {
      nodes,
      connections
    };
  }

  async getUserARGs(userId: string) {
    return await this.argRepository.findByCreator(userId);
  }

  async getPublicARGs(limit: number = 20, offset: number = 0) {
    return await this.argRepository.findPublic(limit, offset);
  }
}
