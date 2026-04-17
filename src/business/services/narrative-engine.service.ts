import { NarrativeNodeRepository } from '../../data/repositories/narrative-node.repository';
import { UserRepository } from '../../data/repositories/user.repository';
import { ProgressUpdate } from '../types';
import { progressUpdateSchema } from '../validators';
import { NotFoundError } from '../errors';

export class NarrativeEngineService {
  constructor(
    private nodeRepository: NarrativeNodeRepository,
    private userRepository: UserRepository
  ) {}

  async getStartNode(argId: string) {
    const startNodes = await this.nodeRepository.findByArgId(argId, { isStartNode: true });
    if (startNodes.length === 0) {
      throw new NotFoundError('Start node');
    }
    return startNodes[0];
  }

  async getNextNodes(userId: string, currentNodeId: string) {
    const currentNode = await this.nodeRepository.findById(currentNodeId);
    if (!currentNode) {
      throw new NotFoundError('Current node');
    }

    // Get user's progress to evaluate conditions
    const userProgress = await this.getUserProgress(userId, currentNode.argExperienceId);
    
    // Get outgoing connections
    const connections = await this.nodeRepository.findOutgoingConnections(currentNodeId);
    
    // Evaluate conditions and return available next nodes
    const availableNodes = [];
    for (const connection of connections) {
      if (this.evaluateConditions(connection.conditions, userProgress)) {
        const nextNode = await this.nodeRepository.findById(connection.toNodeId);
        if (nextNode) {
          availableNodes.push(nextNode);
        }
      }
    }

    return availableNodes;
  }

  async completeNode(userId: string, nodeId: string, completionData?: any) {
    const node = await this.nodeRepository.findById(nodeId);
    if (!node) {
      throw new NotFoundError('Node');
    }

    // Record completion
    await this.nodeRepository.recordCompletion(userId, nodeId, completionData);

    // Update user progress
    await this.updateUserProgress(userId, node.argExperienceId, {
      nodeId,
      progressData: {
        lastCompletedNode: nodeId,
        completedAt: new Date(),
        ...completionData
      }
    });

    // Return next available nodes
    return await this.getNextNodes(userId, nodeId);
  }

  async updateUserProgress(userId: string, argId: string, update: ProgressUpdate) {
    const validated = progressUpdateSchema.parse(update);
    
    const existingProgress = await this.userRepository.getProgress(userId, argId);
    
    const newProgressData = {
      ...existingProgress?.progressData || {},
      ...validated.progressData,
      updatedAt: new Date()
    };

    if (existingProgress) {
      return await this.userRepository.updateProgress(userId, argId, newProgressData);
    } else {
      return await this.userRepository.createProgress(userId, argId, newProgressData);
    }
  }

  async getUserProgress(userId: string, argId: string) {
    const progress = await this.userRepository.getProgress(userId, argId);
    return progress?.progressData || {};
  }

  async getCompletedNodes(userId: string, argId: string) {
    return await this.nodeRepository.findCompletedNodes(userId, argId);
  }

  private evaluateConditions(conditions: any, userProgress: any): boolean {
    if (!conditions || Object.keys(conditions).length === 0) {
      return true; // No conditions means always available
    }

    // Simple condition evaluation - can be extended
    for (const [key, value] of Object.entries(conditions)) {
      if (userProgress[key] !== value) {
        return false;
      }
    }

    return true;
  }

  async checkTriggers(userId: string, nodeId: string, triggerData: any) {
    const node = await this.nodeRepository.findById(nodeId);
    if (!node) {
      throw new NotFoundError('Node');
    }

    const triggers = node.triggers || {};
    
    // Evaluate triggers based on type and data
    const triggeredActions = [];
    
    for (const [triggerType, triggerConfig] of Object.entries(triggers)) {
      if (this.evaluateTrigger(triggerType, triggerConfig, triggerData)) {
        triggeredActions.push({
          type: triggerType,
          config: triggerConfig
        });
      }
    }

    return triggeredActions;
  }

  private evaluateTrigger(type: string, config: any, data: any): boolean {
    switch (type) {
      case 'location':
        return this.evaluateLocationTrigger(config, data);
      case 'time':
        return this.evaluateTimeTrigger(config, data);
      case 'keyword':
        return this.evaluateKeywordTrigger(config, data);
      default:
        return false;
    }
  }

  private evaluateLocationTrigger(config: any, data: any): boolean {
    if (!data.latitude || !data.longitude) return false;
    
    const distance = this.calculateDistance(
      config.latitude, 
      config.longitude, 
      data.latitude, 
      data.longitude
    );
    
    return distance <= config.radiusMeters;
  }

  private evaluateTimeTrigger(config: any, data: any): boolean {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const triggerTime = config.hour * 60 + (config.minute || 0);
    
    return Math.abs(currentTime - triggerTime) <= (config.toleranceMinutes || 5);
  }

  private evaluateKeywordTrigger(config: any, data: any): boolean {
    if (!data.message) return false;
    
    const message = data.message.toLowerCase();
    const keywords = config.keywords.map((k: string) => k.toLowerCase());
    
    return keywords.some((keyword: string) => message.includes(keyword));
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}
