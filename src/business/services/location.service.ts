import { LocationTriggerRepository } from '../../data/repositories/location-trigger.repository';
import { ARGExperienceRepository } from '../../data/repositories/arg-experience.repository';
import { CreateLocationTriggerRequest, LocationCheckinRequest } from '../types';
import { createLocationTriggerSchema, locationCheckinSchema } from '../validators';
import { NotFoundError, AuthorizationError, ConflictError, ValidationError } from '../errors';
import logger from '../../config/logger';

export class LocationService {
  constructor(
    private locationRepository: LocationTriggerRepository,
    private argRepository: ARGExperienceRepository
  ) {}

  async createLocationTrigger(userId: string, request: CreateLocationTriggerRequest) {
    const validated = createLocationTriggerSchema.parse(request);
    
    // Verify user owns the ARG experience
    await this.verifyARGOwnership(userId, validated.argExperienceId);
    
    logger.info('Creating location trigger', { 
      userId, 
      argId: validated.argExperienceId,
      latitude: validated.latitude,
      longitude: validated.longitude 
    });
    
    return await this.locationRepository.create(validated);
  }

  async findNearbyTriggers(latitude: number, longitude: number, radiusKm: number = 1) {
    logger.debug('Finding nearby triggers', { latitude, longitude, radiusKm });
    return await this.locationRepository.findNearby(latitude, longitude, radiusKm * 1000);
  }

  async checkinAtLocation(userId: string, request: LocationCheckinRequest) {
    const validated = locationCheckinSchema.parse(request);
    
    logger.info('Processing location checkin', { 
      userId, 
      locationTriggerId: validated.locationTriggerId 
    });
    
    const trigger = await this.locationRepository.findById(validated.locationTriggerId);
    if (!trigger) {
      throw new NotFoundError('Location trigger');
    }

    if (!trigger.isActive) {
      logger.warn('Attempted checkin at inactive trigger', { 
        userId, 
        triggerId: validated.locationTriggerId 
      });
      throw new ConflictError('Location trigger is not active');
    }

    // Check if within trigger radius
    const distance = this.calculateDistance(
      trigger.latitude,
      trigger.longitude,
      validated.latitude,
      validated.longitude
    );

    if (distance > trigger.radiusMeters) {
      logger.warn('Checkin outside trigger radius', { 
        userId, 
        triggerId: validated.locationTriggerId,
        distance,
        radiusMeters: trigger.radiusMeters 
      });
      throw new ValidationError('Not within trigger radius');
    }

    // Check activation limits
    if (trigger.maxActivations && trigger.activationCount >= trigger.maxActivations) {
      throw new ConflictError('Location trigger has reached maximum activations');
    }

    // Record checkin
    const checkin = await this.locationRepository.recordCheckin({
      userId,
      locationTriggerId: validated.locationTriggerId,
      latitude: validated.latitude,
      longitude: validated.longitude,
      metadata: validated.metadata
    });

    // Increment activation count
    await this.locationRepository.incrementActivationCount(validated.locationTriggerId);

    logger.info('Location checkin successful', { 
      userId, 
      checkinId: checkin.id,
      triggerId: validated.locationTriggerId 
    });

    return {
      checkin,
      triggerData: trigger.triggerData,
      narrativeNodeId: trigger.narrativeNodeId
    };
  }

  async getUserCheckins(userId: string, argId?: string) {
    return await this.locationRepository.findUserCheckins(userId, argId);
  }

  async getLocationTriggers(userId: string, argId: string) {
    // Verify user has access to ARG
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }

    // Allow access if user is creator or ARG is published
    if (arg.creatorId !== userId && arg.status !== 'PUBLISHED') {
      throw new AuthorizationError('Access denied');
    }

    return await this.locationRepository.findByArgId(argId);
  }

  private async verifyARGOwnership(userId: string, argId: string): Promise<void> {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }
    
    if (arg.creatorId !== userId) {
      throw new AuthorizationError('Only the ARG creator can create location triggers');
    }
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
