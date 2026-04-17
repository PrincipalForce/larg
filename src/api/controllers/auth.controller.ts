import { Request, Response } from 'express';
import { AuthService } from '../../business/services/auth.service';
import { createUserSchema, loginSchema } from '../../business/validators';
import { ValidationError, AuthenticationError } from '../../business/errors';

export class AuthController {
  constructor(private authService: AuthService) {}

  register = async (req: Request, res: Response) => {
    try {
      const tokens = await this.authService.register(req.body);
      res.status(201).json({
        success: true,
        data: tokens
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  login = async (req: Request, res: Response) => {
    try {
      const tokens = await this.authService.login(req.body);
      res.json({
        success: true,
        data: tokens
      });
    } catch (error) {
      this.handleError(error, res);
    }
  };

  refresh = async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        throw new ValidationError('Refresh token is required');
      }
      
      const tokens = await this.authService.refreshToken(refreshToken);
      res.json({
        success: true,
        data: tokens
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

    if (error instanceof ValidationError || error instanceof AuthenticationError) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      });
    }

    console.error('Auth controller error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
