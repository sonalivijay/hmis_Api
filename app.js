/**
 * @fileoverview This file contains the main entry point for the
 * application. It is responsible for setting up the express server
 * and configuring the base routes.
 */
import os from 'os';
import express from 'express';
import cors from 'cors';
import { authenticateRequest } from './middlewares/authentication.js';
import cluster from 'cluster';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import hpp from 'hpp';
// Routes
//import portalRoutes from './routes/portal/portal.js';

const numCPUs = os.cpus().length;

if (cluster.isPrimary) {
    // Fork workers
    for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
    }
    cluster.on('exit', (worker, code, signal) => {
        console.log(`Worker ${worker.process.pid} died. Restarting...`);
        cluster.fork();
    });
} else {
    const app = express();
    app.use(express.json( { limit: 1024*1024*40 }));
    app.use(express.urlencoded({ extended: true }));
    app.use(helmet());
    app.use(hpp());
    const limiter = rateLimit({
        windowMs: 15 * 60 * 1000, // 15 min
        max: 100, // limit each IP
        message: 'Too many requests, try later'
    });


    app.use('/api', limiter);

    app.use(cors({
        origin: '*'
        //credentials: true
    }));

    //app.use(configureCors);
    /** requests who don't need jwt token at first */
    //app.use('/', redirectRoutes);
    //app.use('/api/v1/portal', portalRoutes);
    //app.use('/api/v1/auth', portalRoutes);
    //app.use('/api/v1/facilities',facilityRoutes);

    app.use(authenticateRequest);

    // Global 404 handler
    app.use((req, res) => {
        res.status(404).json({
            status: 404,
            success: false,
            error: 'Endpoint not found',
            timestamp: new Date().toISOString()
        });
    });

    // Global error handler middleware
    app.use((err, req, res, next) => {
        const statusCode = err.statusCode || 500;
        const isDev = process.env.NODE_ENV !== 'production';

        res.status(statusCode).json({
            status: statusCode,
            success: false,
            error: err.message || 'Internal server error',
            ...(isDev && { stackTrace: err.stack?.split('\n') }),
            timestamp: new Date().toISOString()
        });
    });

    //app.head('/api/v1/health', (_, res) => res.send({ status: 'ok' }));

    app.listen(
        3000, () => console.log('Server running on http://localhost:3000')
        // process.env.WEBSERVER_PORT,
        // () => logger.info('Server startup', {
        //     port: parseInt(process.env.WEBSERVER_PORT),
        //     hostname: os.hostname(),
        //     os: `${os.type()} ${os.release()}`,
        //     node: process.version,
        //     CPUs: os.cpus().length,
        //     memory: `${(os.totalmem() / (1024 ** 3)).toFixed(2)} GB`,
        //     cwd: process.cwd(),
        //     pid: process.pid,
        // }),
    );
}
