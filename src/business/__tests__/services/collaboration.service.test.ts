import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CollaborationService } from '../../services/collaboration.service';
import { TeamRepository } from '../../../data/repositories/team.repository';
import { UserRepository } from '../../../data/repositories/user.repository';
import { NotFoundError, AuthorizationError, ConflictError } from '../../errors';

const mockTeamRepository = {
  create: vi.fn(),
  findByInviteCode: vi.fn(),
  findById: vi.fn(),
  addMember: vi.fn(),
  findMember: vi.fn(),
  getMemberCount: vi.fn(),
  removeMember: vi.fn(),
  updateMemberRole: vi.fn(),
  getMembers: vi.fn(),
  findByUserId: vi.fn(),
  addChatMessage: vi.fn(),
  getChatMessages: vi.fn(),
  updateProgress: vi.fn(),
} as any;

const mockUserRepository = {} as any;

describe('CollaborationService', () => {
  let collaborationService: CollaborationService;
  
  beforeEach(() => {
    vi.clearAllMocks();
    collaborationService = new CollaborationService(mockTeamRepository, mockUserRepository);
  });

  describe('createTeam', () => {
    const validTeamData = {
      argExperienceId: 'arg-id',
      name: 'Test Team',
      maxMembers: 5,
    };

    it('should successfully create team and add creator as leader', async () => {
      // Arrange
      const userId = 'user-id';
      const createdTeam = {
        id: 'team-id',
        ...validTeamData,
        inviteCode: 'ABC123',
      };

      mockTeamRepository.create.mockResolvedValue(createdTeam);
      mockTeamRepository.addMember.mockResolvedValue(undefined);

      // Act
      const result = await collaborationService.createTeam(userId, validTeamData);

      // Assert
      expect(mockTeamRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ...validTeamData,
          inviteCode: expect.any(String),
        })
      );
      expect(mockTeamRepository.addMember).toHaveBeenCalledWith('team-id', userId, 'leader');
      expect(result).toEqual({ ...createdTeam, role: 'leader' });
    });

    it('should validate team name', async () => {
      // Arrange
      const invalidData = {
        ...validTeamData,
        name: '',
      };

      // Act & Assert
      await expect(collaborationService.createTeam('user-id', invalidData))
        .rejects.toThrow();
    });

    it('should set default max members if not provided', async () => {
      // Arrange
      const dataWithoutMaxMembers = {
        argExperienceId: 'arg-id',
        name: 'Test Team',
      };
      mockTeamRepository.create.mockResolvedValue({
        id: 'team-id',
        inviteCode: 'ABC123',
      });

      // Act
      await collaborationService.createTeam('user-id', dataWithoutMaxMembers);

      // Assert
      expect(mockTeamRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          maxMembers: undefined, // Will be set by default in schema
        })
      );
    });
  });

  describe('joinTeam', () => {
    const validJoinData = {
      inviteCode: 'ABC123',
    };

    it('should successfully join team', async () => {
      // Arrange
      const userId = 'user-id';
      const mockTeam = {
        id: 'team-id',
        name: 'Test Team',
        maxMembers: 5,
        isActive: true,
      };

      mockTeamRepository.findByInviteCode.mockResolvedValue(mockTeam);
      mockTeamRepository.findMember.mockResolvedValue(null);
      mockTeamRepository.getMemberCount.mockResolvedValue(2);
      mockTeamRepository.addMember.mockResolvedValue(undefined);

      // Act
      const result = await collaborationService.joinTeam(userId, validJoinData);

      // Assert
      expect(mockTeamRepository.findByInviteCode).toHaveBeenCalledWith('ABC123');
      expect(mockTeamRepository.findMember).toHaveBeenCalledWith('team-id', userId);
      expect(mockTeamRepository.getMemberCount).toHaveBeenCalledWith('team-id');
      expect(mockTeamRepository.addMember).toHaveBeenCalledWith('team-id', userId, 'member');
      expect(result).toEqual({ ...mockTeam, role: 'member' });
    });

    it('should throw NotFoundError if team does not exist', async () => {
      // Arrange
      mockTeamRepository.findByInviteCode.mockResolvedValue(null);

      // Act & Assert
      await expect(collaborationService.joinTeam('user-id', validJoinData))
        .rejects.toThrow(NotFoundError);
    });

    it('should throw ConflictError if team is not active', async () => {
      // Arrange
      const inactiveTeam = {
        id: 'team-id',
        isActive: false,
      };
      mockTeamRepository.findByInviteCode.mockResolvedValue(inactiveTeam);

      // Act & Assert
      await expect(collaborationService.joinTeam('user-id', validJoinData))
        .rejects.toThrow(ConflictError);
    });

    it('should throw ConflictError if user is already a member', async () => {
      // Arrange
      const mockTeam = {
        id: 'team-id',
        isActive: true,
      };
      const existingMember = {
        id: 'member-id',
        userId: 'user-id',
        teamId: 'team-id',

```typescript
