import { Request, Response } from 'express';
import { LocationService } from '../../business/services/location.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { ValidationError, NotFoundError, ConflictError } from '../../business/errors';

export class LocationsController {
  constructor(private locationService: LocationService) {}

  findNearby = async (req: Request, res: Response) => {
    try {
      const { latitude, longitude, radius } = req.query;
      
      if (!latitude || !longitude) {
        throw new ValidationError('Latitude and longitude are required');
      }
      
      const lat = parseFloat(latitude as string);
      const lon = parseFloat(longitude as string);
      const rad = radius ? parseFloat(radius as string) : 1;
      
      if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        throw new ValidationError('Invalid coordinates');
      }
      
      const triggers = await this.locationService.findNearbyTriggers(lat, lon, rad);
      res.json({
        success: true,
        data: triggers
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  checkin = async (req: AuthRequest, res: Response) => {
    try {
      const result = await this.locationService.checkinAtLocation(req.user!.userId, req.body);
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  createTrigger = async (req: AuthRequest, res: Response) => {
    try {
      const trigger = await this.locationService.createLocationTrigger(req.user!.userId, req.body);
      res.status(201).json({
        success: true,
        data: trigger
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getUserCheckins = async (req: AuthRequest, res: Response) => {
    try {
      const { argId } = req.query;
      const checkins = await this.locationService.getUserCheckins(
        req.user!.userId,
        argId as string
      );
      res.json({
        success: true,
        data: checkins
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  getARGTriggers = async (req: Request, res: Response) => {
    try {
      const { argId } = req.params;
      const triggers = await this.locationService.getLocationTriggers(argId);
      res.json({
        success: true,
        data: triggers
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

    console.error('Locations controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
