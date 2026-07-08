import sql from 'mssql';
import logger from './logger.js';

const config = {
    user: process.env.DBUSERNAME,
    password: process.env.DBPASSWORD,
    server: process.env.DBHOST,
    database: process.env.DBNAME,
    // port: parseInt(process.env.DBPORT, 10) || 1433,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true'
    },
    pool: {
        max: process.env.NODE_ENV === 'production' ? 15 : 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// console.log('Database configuration:', config);

let pool;

/**
 * Lazily creates the MSSQL connection pool on first call and reuses it afterwards.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @returns {Promise<import('mssql').ConnectionPool>} The active connection pool.
 */
export async function getPool() {
    if (!pool) {
        pool = await sql.connect(config);
    }
    return pool;
}

/**
 * Initializes the database connection pool at application startup.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 */
export async function connectDB() {
    await getPool();
    logger.info('Database connected');
}

/**
 * Closes the database connection pool, if one is open.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 */
export async function disconnectDB() {
    if (pool) {
        await pool.close();
        pool = undefined;
    }
    logger.info('Database disconnected');
}

export { sql };
