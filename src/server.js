import 'dotenv/config';
import cluster from 'cluster';
import os from 'os';
import app from './app.js';
import { connectDB, disconnectDB } from './config/database.js';
import { connectRedis } from './config/redis.js';
import logger from './config/logger.js';

const PORT = parseInt(process.env.WEBSERVER_PORT || '5000');
const NUM_CPUS = os.cpus().length;
const USE_CLUSTER = process.env.NODE_ENV === 'production';

async function startServer() {
    try {
        await connectDB();
        // await connectRedis();

        const server = app.listen(PORT, () => {
            logger.info('Server started', {
                port: PORT,
                env: process.env.NODE_ENV,
                pid: process.pid,
                node: process.version,
                hostname: os.hostname()
            });
        });

        const shutdown = async (signal) => {
            logger.info(`${signal} received — shutting down gracefully`);
            server.close(async () => {
                await disconnectDB();
                logger.info('Server closed');
                process.exit(0);
            });
            setTimeout(() => process.exit(1), 10000);
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

        process.on('uncaughtException', (err) => {
            logger.error('Uncaught exception', {
                message: err.message,
                stack: err.stack
            });
            process.exit(1);
        });

        process.on('unhandledRejection', (reason) => {
            logger.error('Unhandled rejection', { reason });
            process.exit(1);
        });
    } catch (err) {
        logger.error('Failed to start server', { message: err.message });
        process.exit(1);
    }
}

if (USE_CLUSTER && cluster.isPrimary) {
    logger.info(`Primary ${process.pid} starting ${NUM_CPUS} workers`);

    for (let i = 0; i < NUM_CPUS; i++) {
        cluster.fork();
    }

    cluster.on('exit', (worker, code) => {
        logger.warn(
            `Worker ${worker.process.pid} exited (code ${code}). Restarting...`
        );
        cluster.fork();
    });
} else {
    startServer();
}
