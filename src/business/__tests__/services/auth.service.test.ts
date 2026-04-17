import { describe, it, expect, beforeEach, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../services/auth.service';
import { UserRepository } from '../../../data/repositories/user.repository';
import { ValidationError, AuthenticationError, ConflictError } from '../../errors';

vi.mock('bcryptjs');
vi.mock('jsonwebtoken');

const mockUserRepository = {
  findByEmail: vi.fn(),
  create: vi.fn(),
  findById: vi.fn(),
  updateLastActive: vi.fn(),
} as any;

describe('AuthService', () => {
  let authService: AuthService;
  
  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService(mockUserRepository);
    process.env.JWT_SECRET = 'test-secret';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
    process.env.JWT_EXPIRES_IN = '15m';
    process.env.JWT_REFRESH_EXPIRES_IN = '7d';
  });

  describe('register', () => {
    const validRegistrationData = {
      email: 'test@example.com',
      password: 'password123',
      role: 'PLAYER' as const,
    };

    it('should successfully register a new user', async () => {
      // Arrange
      const hashedPassword = 'hashed-password';
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      };

      mockUserRepository.findByEmail.mockResolvedValue(null);
      vi.mocked(bcrypt.hash).mockResolvedValue(hashedPassword);
      mockUserRepository.create.mockResolvedValue(mockUser);
      vi.mocked(jwt.sign).mockReturnValue('mock-token');

      // Act
      const result = await authService.register(validRegistrationData);

      // Assert
      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
      expect(mockUserRepository.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
        role: 'PLAYER',
        passwordHash: hashedPassword,
      });
      expect(result).toEqual({
        accessToken: 'mock-token',
        refreshToken: 'mock-token',
        user: {
          id: 'user-id',
          email: 'test@example.com',
          role: 'PLAYER',
        },
      });
    });

    it('should throw ConflictError if user already exists', async () => {
      // Arrange
      mockUserRepository.findByEmail.mockResolvedValue({ id: 'existing-user' });

      // Act & Assert
      await expect(authService.register(validRegistrationData))
        .rejects.toThrow(ConflictError);
      
      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should validate email format', async () => {
      // Arrange
      const invalidData = {
        ...validRegistrationData,
        email: 'invalid-email',
      };

      // Act & Assert
      await expect(authService.register(invalidData))
        .rejects.toThrow();
    });

    it('should validate password length', async () => {
      // Arrange
      const invalidData = {
        ...validRegistrationData,
        password: '123',
      };

      // Act & Assert
      await expect(authService.register(invalidData))
        .rejects.toThrow();
    });

    it('should default role to PLAYER if not provided', async () => {
      // Arrange
      const dataWithoutRole = {
        email: 'test@example.com',
        password: 'password123',
      };
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      };

      mockUserRepository.findByEmail.mockResolvedValue(null);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed-password');
      mockUserRepository.create.mockResolvedValue(mockUser);
      vi.mocked(jwt.sign).mockReturnValue('mock-token');

      // Act
      await authService.register(dataWithoutRole);

      // Assert
      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'PLAYER' })
      );
    });
  });

  describe('login', () => {
    const validLoginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login with valid credentials', async () => {
      // Arrange
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
        passwordHash: 'hashed-password',
        isActive: true,
      };

      mockUserRepository.findByEmail.mockResolvedValue(mockUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(true);
      mockUserRepository.updateLastActive.mockResolvedValue(undefined);
      vi.mocked(jwt.sign).mockReturnValue('mock-token');

      // Act
      const result = await authService.login(validLoginData);

      // Assert
      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed-password');
      expect(mockUserRepository.updateLastActive).toHaveBeenCalledWith('user-id');
      expect(result).toEqual({
        accessToken: 'mock-token',
        refreshToken: 'mock-token',
        user: {
          id: 'user-id',
          email: 'test@example.com',
          role: 'PLAYER',
        },
      });
    });

    it('should throw AuthenticationError if user not found', async () => {
      // Arrange
      mockUserRepository.findByEmail.mockResolvedValue(null);

      // Act & Assert
      await expect(authService.login(validLoginData))
        .rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError if user is inactive', async () => {
      // Arrange
      const inactiveUser = {
        id: 'user-id',
        email: 'test@example.com',
        isActive: false,
        passwordHash: 'hashed-password',
      };
      mockUserRepository.findByEmail.mockResolvedValue(inactiveUser);

      // Act & Assert
      await expect(authService.login(validLoginData))
        .rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError if password is invalid', async () => {
      // Arrange
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        isActive: true,
        passwordHash: 'hashed-password',
      };
      mockUserRepository.findByEmail.mockResolvedValue(mockUser);
      vi.mocked(bcrypt.compare).mockResolvedValue(false);

      // Act & Assert
      await expect(authService.login(validLoginData))
        .rejects.toThrow(AuthenticationError);
      
      expect(mockUserRepository.updateLastActive).not.toHaveBeenCalled();
    });
  });

  describe('refreshToken', () => {
    it('should successfully refresh token with valid refresh token', async () => {
      // Arrange
      const refreshToken = 'valid-refresh-token';
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
        isActive: true,
      };

      vi.mocked(jwt.verify).mockReturnValue({
        userId: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      });
      mockUserRepository.findById.mockResolvedValue(mockUser);
      vi.mocked(jwt.sign).mockReturnValue('new-token');

      // Act
      const result = await authService.refreshToken(refreshToken);

      // Assert
      expect(jwt.verify).toHaveBeenCalledWith(refreshToken, 'test-refresh-secret');
      expect(mockUserRepository.findById).toHaveBeenCalledWith('user-id');
      expect(result).toEqual({
        accessToken: 'new-token',
        refreshToken: 'new-token',
        user: {
          id: 'user-id',
          email: 'test@example.com',
          role: 'PLAYER',
        },
      });
    });

    it('should throw AuthenticationError if token is invalid', async () => {
      // Arrange
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      // Act & Assert
      await expect(authService.refreshToken('invalid-token'))
        .rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError if user not found', async () => {
      // Arrange
      vi.mocked(jwt.verify).mockReturnValue({
        userId: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      });
      mockUserRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(authService.refreshToken('valid-token'))
        .rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError if user is inactive', async () => {
      // Arrange
      vi.mocked(jwt.verify).mockReturnValue({
        userId: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      });
      mockUserRepository.findById.mockResolvedValue({
        id: 'user-id',
        isActive: false,
      });

      // Act & Assert
      await expect(authService.refreshToken('valid-token'))
        .rejects.toThrow(AuthenticationError);
    });
  });

  describe('verifyToken', () => {
    it('should successfully verify valid token', async () => {
      // Arrange
      const token = 'valid-token';
      const decodedPayload = {
        userId: 'user-id',
        email: 'test@example.com',
        role: 'PLAYER',
      };
      vi.mocked(jwt.verify).mockReturnValue(decodedPayload);

      // Act
      const result = await authService.verifyToken(token);

      // Assert
      expect(jwt.verify).toHaveBeenCalledWith(token, 'test-secret');
      expect(result).toEqual(decodedPayload);
    });

    it('should throw AuthenticationError if token is invalid', async () => {
      // Arrange
      vi.mocked(jwt.verify).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      // Act & Assert
      await expect(authService.verifyToken('invalid-token'))
        .rejects.toThrow(AuthenticationError);
    });
  });
});
