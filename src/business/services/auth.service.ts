import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../../data/repositories/user.repository';
import { CreateUserRequest, LoginRequest, AuthTokens } from '../types';
import { createUserSchema, loginSchema } from '../validators';
import { ValidationError, AuthenticationError, ConflictError } from '../errors';
import config from '../../config/environment';
import logger from '../../config/logger';

export class AuthService {
  constructor(private userRepository: UserRepository) {}

  async register(request: CreateUserRequest): Promise<AuthTokens> {
    const validated = createUserSchema.parse(request);
    
    logger.info('User registration attempt', { email: validated.email });
    
    // Check if user already exists
    const existingUser = await this.userRepository.findByEmail(validated.email);
    if (existingUser) {
      logger.warn('Registration failed - user already exists', { email: validated.email });
      throw new ConflictError('User with this email already exists');
    }

    // Hash password with higher cost in production
    const saltRounds = config.NODE_ENV === 'production' ? 14 : 12;
    const passwordHash = await bcrypt.hash(validated.password, saltRounds);

    // Create user
    const user = await this.userRepository.create({
      ...validated,
      passwordHash,
      role: validated.role || 'PLAYER'
    });

    logger.info('User registered successfully', { 
      userId: user.id, 
      email: user.email,
      role: user.role 
    });

    // Generate tokens
    return this.generateTokens(user);
  }

  async login(request: LoginRequest): Promise<AuthTokens> {
    const validated = loginSchema.parse(request);
    
    logger.info('Login attempt', { email: validated.email });
    
    // Find user
    const user = await this.userRepository.findByEmail(validated.email);
    if (!user || !user.isActive) {
      logger.warn('Login failed - user not found or inactive', { email: validated.email });
      throw new AuthenticationError('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(validated.password, user.passwordHash);
    if (!isValidPassword) {
      logger.warn('Login failed - invalid password', { 
        email: validated.email,
        userId: user.id 
      });
      throw new AuthenticationError('Invalid credentials');
    }

    // Update last active
    await this.userRepository.updateLastActive(user.id);

    logger.info('Login successful', { 
      userId: user.id,
      email: user.email,
      role: user.role 
    });

    // Generate tokens
    return this.generateTokens(user);
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET) as any;
      
      const user = await this.userRepository.findById(decoded.userId);
      if (!user || !user.isActive) {
        logger.warn('Refresh token failed - user not found or inactive', { 
          userId: decoded.userId 
        });
        throw new AuthenticationError('Invalid refresh token');
      }

      logger.info('Token refreshed', { userId: user.id });
      return this.generateTokens(user);
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        logger.warn('Invalid refresh token', { error: error.message });
      }
      throw new AuthenticationError('Invalid refresh token');
    }
  }

  async verifyToken(token: string): Promise<any> {
    try {
      return jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
      throw new AuthenticationError('Invalid token');
    }
  }

  private generateTokens(user: any): AuthTokens {
    const payload = { 
      userId: user.id, 
      email: user.email, 
      role: user.role,
      tenantId: user.tenantId 
    };
    
    const accessToken = jwt.sign(payload, config.JWT_SECRET, { 
      expiresIn: config.JWT_EXPIRES_IN,
      issuer: 'arg-platform',
      audience: 'arg-users'
    });
    
    const refreshToken = jwt.sign(payload, config.JWT_REFRESH_SECRET, { 
      expiresIn: config.JWT_REFRESH_EXPIRES_IN,
      issuer: 'arg-platform',
      audience: 'arg-users'
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    };
  }
}
