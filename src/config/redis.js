import Redis from 'ioredis';
import logger from './logger.js';

const redisConfig = {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0'),
    retryStrategy: (times) => {
        if (times > 5) {
            logger.error('Redis connection failed after 5 retries');
            return null;
        }
        return Math.min(times * 200, 2000);
    },
    lazyConnect: true
};

const redis = new Redis(redisConfig);

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => logger.error('Redis error', { message: err.message }));
redis.on('reconnecting', () => logger.warn('Redis reconnecting'));

/**
 * Opens the lazy Redis connection established at module load.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 */
export async function connectRedis() {
    await redis.connect();
}

export default redis;
