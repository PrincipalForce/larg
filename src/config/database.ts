import { PrismaClient } from '@prisma/client';
import config from './environment';
import logger from './logger';

class DatabaseManager {
  private static instance: PrismaClient;

  static getInstance(): PrismaClient {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new PrismaClient({
        log: config.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
        errorFormat: 'minimal'
      });

      // Handle graceful shutdown
      process.on('beforeExit', async () => {
        await DatabaseManager.instance.$disconnect();
      });

      // Add connection monitoring
      DatabaseManager.instance.$use(async (params, next) => {
        const start = Date.now();
        try {
          const result = await next(params);
          const duration = Date.now() - start;
          
          if (duration > 1000) {
            logger.warn('Slow database query detected', {
              model: params.model,
              action: params.action,
              duration: `${duration}ms`
            });
          }
          
          return result;
        } catch (error) {
          logger.error('Database query failed', {
            model: params.model,
            action: params.action,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
          throw error;
        }
      });
    }

    return DatabaseManager.instance;
  }

  static async healthCheck(): Promise<boolean> {
    try {
      await DatabaseManager.getInstance().$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.error('Database health check failed', { error });
      return false;
    }
  }
}

export default DatabaseManager.getInstance();
export { DatabaseManager };
