import { TeamRepository } from '../../data/repositories/team.repository';
import { UserRepository } from '../../data/repositories/user.repository';
import { CreateTeamRequest, JoinTeamRequest, SendChatMessageRequest } from '../types';
import { createTeamSchema, joinTeamSchema, sendChatMessageSchema } from '../validators';
import { NotFoundError, AuthorizationError, ConflictError } from '../errors';
import { v4 as uuidv4 } from 'uuid';

export class CollaborationService {
  constructor(
    private teamRepository: TeamRepository,
    private userRepository: UserRepository
  ) {}

  async createTeam(userId: string, request: CreateTeamRequest) {
    const validated = createTeamSchema.parse(request);
    
    const inviteCode = this.generateInviteCode();
    
    const team = await this.teamRepository.create({
      ...validated,
      inviteCode
    });

    // Add creator as team member
    await this.teamRepository.addMember(team.id, userId, 'leader');

    return { ...team, role: 'leader' };
  }

  async joinTeam(userId: string, request: JoinTeamRequest) {
    const validated = joinTeamSchema.parse(request);
    
    const team = await this.teamRepository.findByInviteCode(validated.inviteCode);
    if (!team) {
      throw new NotFoundError('Team');
    }

    if (!team.isActive) {
      throw new ConflictError('Team is not accepting new members');
    }

    // Check if user is already a member
    const existingMember = await this.teamRepository.findMember(team.id, userId);
    if (existingMember) {
      throw new ConflictError('User is already a member of this team');
    }

    // Check team capacity
    const memberCount = await this.teamRepository.getMemberCount(team.id);
    if (memberCount >= team.maxMembers) {
      throw new ConflictError('Team is full');
    }

    await this.teamRepository.addMember(team.id, userId, 'member');
    
    return { ...team, role: 'member' };
  }

  async leaveTeam(userId: string, teamId: string) {
    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new NotFoundError('Team');
    }

    const member = await this.teamRepository.findMember(teamId, userId);
    if (!member) {
      throw new NotFoundError('Team membership');
    }

    await this.teamRepository.removeMember(teamId, userId);
    
    // If the leaving member was the leader, promote another member
    if (member.role === 'leader') {
      const remainingMembers = await this.teamRepository.getMembers(teamId);
      if (remainingMembers.length > 0) {
        await this.teamRepository.updateMemberRole(teamId, remainingMembers[0].userId, 'leader');
      }
    }
  }

  async getUserTeams(userId: string) {
    return await this.teamRepository.findByUserId(userId);
  }

  async getTeamMembers(userId: string, teamId: string) {
    // Verify user is a member of the team
    const member = await this.teamRepository.findMember(teamId, userId);
    if (!member) {
      throw new AuthorizationError('Access denied');
    }

    return await this.teamRepository.getMembers(teamId);
  }

  async sendChatMessage(userId: string, request: SendChatMessageRequest) {
    const validated = sendChatMessageSchema.parse(request);
    
    // Verify user is a member of the team
    const member = await this.teamRepository.findMember(validated.teamId, userId);
    if (!member) {
      throw new AuthorizationError('Access denied');
    }

    return await this.teamRepository.addChatMessage({
      teamId: validated.teamId,
      userId,
      message: validated.message,
      metadata: validated.metadata
    });
  }

  async getChatMessages(userId: string, teamId: string, limit: number = 50, offset: number = 0) {
    // Verify user is a member of the team
    const member = await this.teamRepository.findMember(teamId, userId);
    if (!member) {
      throw new AuthorizationError('Access denied');
    }

    return await this.teamRepository.getChatMessages(teamId, limit, offset);
  }

  async updateTeamProgress(teamId: string, progressData: any) {
    const team = await this.teamRepository.findById(teamId);
    if (!team) {
      throw new NotFoundError('Team');
    }

    const newProgress = {
      ...team.progress,
      ...progressData,
      updatedAt: new Date()
    };

    return await this.teamRepository.updateProgress(teamId, newProgress);
  }

  async getTeamProgress(userId: string, teamId: string) {
    // Verify user is a member of the team
    const member = await this.teamRepository.findMember(teamId, userId);
    if (!member) {
      throw new AuthorizationError('Access denied');
    }

    const team = await this.teamRepository.findById(teamId);
    return team?.progress || {};
  }

  private generateInviteCode(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
}
