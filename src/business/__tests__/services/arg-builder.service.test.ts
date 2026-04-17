import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ARGBuilderService } from '../../services/arg-builder.service';
import { ARGExperienceRepository } from '../../../data/repositories/arg-experience.repository';
import { NarrativeNodeRepository } from '../../../data/repositories/narrative-node.repository';
import { NotFoundError, AuthorizationError, ValidationError } from '../../errors';

const mockArgRepository = {
  create: vi.fn(),
  findById: vi.fn(),
  update: vi.fn(),
  updateStatus: vi.fn(),
  findByCreator: vi.fn(),
  findPublic: vi.fn(),
} as any;

const mockNodeRepository = {
  create: vi.fn(),
  findById: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  findByArgId: vi.fn(),
  findConnectionsByArgId: vi.fn(),
} as any;

describe('ARGBuilderService', () => {
  let argBuilderService: ARGBuilderService;
  
  beforeEach(() => {
    vi.clearAllMocks();
    argBuilderService = new ARGBuilderService(mockArgRepository, mockNodeRepository);
  });

  describe('createARG', () => {
    const validARGData = {
      title: 'Test ARG',
      description: 'A test ARG experience',
      settings: { difficulty: 'medium' },
    };

    it('should successfully create ARG', async () => {
      // Arrange
      const userId = 'user-id';
      const createdARG = {
        id: 'arg-id',
        ...validARGData,
        creatorId: userId,
        narrativeGraph: { nodes: [], connections: [] },
      };
      mockArgRepository.create.mockResolvedValue(createdARG);

      // Act
      const result = await argBuilderService.createARG(userId, validARGData);

      // Assert
      expect(mockArgRepository.create).toHaveBeenCalledWith({
        ...validARGData,
        creatorId: userId,
        narrativeGraph: { nodes: [], connections: [] },
        settings: { difficulty: 'medium' },
      });
      expect(result).toEqual(createdARG);
    });

    it('should validate ARG title', async () => {
      // Arrange
      const invalidData = {
        ...validARGData,
        title: '',
      };

      // Act & Assert
      await expect(argBuilderService.createARG('user-id', invalidData))
        .rejects.toThrow();
    });

    it('should validate ARG description', async () => {
      // Arrange
      const invalidData = {
        ...validARGData,
        description: '',
      };

      // Act & Assert
      await expect(argBuilderService.createARG('user-id', invalidData))
        .rejects.toThrow();
    });

    it('should set default settings if not provided', async () => {
      // Arrange
      const dataWithoutSettings = {
        title: 'Test ARG',
        description: 'A test ARG experience',
      };
      mockArgRepository.create.mockResolvedValue({ id: 'arg-id' });

      // Act
      await argBuilderService.createARG('user-id', dataWithoutSettings);

      // Assert
      expect(mockArgRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ settings: {} })
      );
    });
  });

  describe('getARGById', () => {
    it('should return ARG if user is creator', async () => {
      // Arrange
      const userId = 'creator-id';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        title: 'Test ARG',
        creatorId: userId,
        status: 'DRAFT',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act
      const result = await argBuilderService.getARGById(userId, argId);

      // Assert
      expect(mockArgRepository.findById).toHaveBeenCalledWith(argId);
      expect(result).toEqual(mockARG);
    });

    it('should return ARG if it is published', async () => {
      // Arrange
      const userId = 'other-user-id';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        title: 'Test ARG',
        creatorId: 'different-creator',
        status: 'PUBLISHED',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act
      const result = await argBuilderService.getARGById(userId, argId);

      // Assert
      expect(result).toEqual(mockARG);
    });

    it('should throw NotFoundError if ARG does not exist', async () => {
      // Arrange
      mockArgRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(argBuilderService.getARGById('user-id', 'non-existent-id'))
        .rejects.toThrow(NotFoundError);
    });

    it('should throw AuthorizationError if user is not creator and ARG is not published', async () => {
      // Arrange
      const mockARG = {
        id: 'arg-id',
        title: 'Test ARG',
        creatorId: 'different-creator',
        status: 'DRAFT',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act & Assert
      await expect(argBuilderService.getARGById('unauthorized-user', 'arg-id'))
        .rejects.toThrow(AuthorizationError);
    });
  });

  describe('publishARG', () => {
    it('should successfully publish ARG with start node', async () => {
      // Arrange
      const userId = 'creator-id';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        title: 'Test ARG',
        creatorId: userId,
        status: 'DRAFT',
      };
      const startNode = {
        id: 'start-node-id',
        isStartNode: true,
        argExperienceId: argId,
      };
      
      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue([startNode]);
      mockArgRepository.updateStatus.mockResolvedValue({
        ...mockARG,
        status: 'PUBLISHED',
      });

      // Act
      const result = await argBuilderService.publishARG(userId, argId);

      // Assert
      expect(mockNodeRepository.findByArgId).toHaveBeenCalledWith(argId, { isStartNode: true });
      expect(mockArgRepository.updateStatus).toHaveBeenCalledWith(argId, 'PUBLISHED');
      expect(result.status).toBe('PUBLISHED');
    });

    it('should throw ValidationError if no start node exists', async () => {
      // Arrange
      const userId = 'creator-id';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        title: 'Test ARG',
        creatorId: userId,
        status: 'DRAFT',
      };
      
      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue([]);

      // Act & Assert
      await expect(argBuilderService.publishARG(userId, argId))
        .rejects.toThrow(ValidationError);
    });

    it('should throw AuthorizationError if user is not creator', async () => {
      // Arrange
      const mockARG = {
        id: 'arg-id',
        title: 'Test ARG',
        creatorId: 'different-creator',
        status: 'DRAFT',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act & Assert
      await expect(argBuilderService.publishARG('unauthorized-user', 'arg-id'))
        .rejects.toThrow(AuthorizationError);
    });
  });

  describe('createNarrativeNode', () => {
    const validNodeData = {
      argExperienceId: 'arg-id',
      nodeType: 'TEXT' as const,
      title: 'Test Node',
      content: { text: 'Node content' },
    };

    it('should successfully create narrative node', async () => {
      // Arrange
      const userId = 'creator-id';
      const mockARG = {
        id: 'arg-id',
        creatorId: userId,
      };
      const createdNode = {
        id: 'node-id',
        ...validNodeData,
      };

      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.create.mockResolvedValue(createdNode);

      // Act
      const result = await argBuilderService.createNarrativeNode(userId, validNodeData);

      // Assert
      expect(mockArgRepository.findById).toHaveBeenCalledWith('arg-id');
      expect(mockNodeRepository.create).toHaveBeenCalledWith(validNodeData);
      expect(result).toEqual(createdNode);
    });

    it('should create start node if no other start nodes exist', async () => {
      // Arrange
      const userId = 'creator-id';
      const startNodeData = {
        ...validNodeData,
        isStartNode: true,
      };
      const mockARG = {
        id: 'arg-id',
        creatorId: userId,
      };

      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue([]);
      mockNodeRepository.create.mockResolvedValue({
        id: 'node-id',
        ...startNodeData,
      });

      // Act
      const result = await argBuilderService.createNarrativeNode(userId, startNodeData);

      // Assert
      expect(mockNodeRepository.findByArgId).toHaveBeenCalledWith('arg-id', { isStartNode: true });
      expect(result.isStartNode).toBe(true);
    });

    it('should throw ValidationError if start node already exists', async () => {
      // Arrange
      const userId = 'creator-id';
      const startNodeData = {
        ...validNodeData,
        isStartNode: true,
      };
      const mockARG = {
        id: 'arg-id',
        creatorId: userId,
      };
      const existingStartNode = {
        id: 'existing-start',
        isStartNode: true,
      };

      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue([existingStartNode]);

      // Act & Assert
      await expect(argBuilderService.createNarrativeNode(userId, startNodeData))
        .rejects.toThrow(ValidationError);
    });

    it('should throw AuthorizationError if user does not own ARG', async () => {
      // Arrange
      const mockARG = {
        id: 'arg-id',
        creatorId: 'different-creator',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act & Assert
      await expect(argBuilderService.createNarrativeNode('unauthorized-user', validNodeData))
        .rejects.toThrow(AuthorizationError);
    });
  });

  describe('getNarrativeGraph', () => {
    it('should return narrative graph for creator', async () => {
      // Arrange
      const userId = 'creator-id';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        creatorId: userId,
        status: 'DRAFT',
      };
      const nodes = [{ id: 'node-1' }, { id: 'node-2' }];
      const connections = [{ id: 'conn-1', fromNodeId: 'node-1', toNodeId: 'node-2' }];

      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue(nodes);
      mockNodeRepository.findConnectionsByArgId.mockResolvedValue(connections);

      // Act
      const result = await argBuilderService.getNarrativeGraph(userId, argId);

      // Assert
      expect(result).toEqual({ nodes, connections });
    });

    it('should return narrative graph for published ARG', async () => {
      // Arrange
      const userId = 'other-user';
      const argId = 'arg-id';
      const mockARG = {
        id: argId,
        creatorId: 'different-creator',
        status: 'PUBLISHED',
      };
      const nodes = [{ id: 'node-1' }];
      const connections = [];

      mockArgRepository.findById.mockResolvedValue(mockARG);
      mockNodeRepository.findByArgId.mockResolvedValue(nodes);
      mockNodeRepository.findConnectionsByArgId.mockResolvedValue(connections);

      // Act
      const result = await argBuilderService.getNarrativeGraph(userId, argId);

      // Assert
      expect(result).toEqual({ nodes, connections });
    });

    it('should throw AuthorizationError for unpublished ARG not owned by user', async () => {
      // Arrange
      const mockARG = {
        id: 'arg-id',
        creatorId: 'different-creator',
        status: 'DRAFT',
      };
      mockArgRepository.findById.mockResolvedValue(mockARG);

      // Act & Assert
      await expect(argBuilderService.getNarrativeGraph('unauthorized-user', 'arg-id'))
        .rejects.toThrow(AuthorizationError);
    });
  });
});
