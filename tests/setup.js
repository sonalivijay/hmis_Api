/**
 * Jest Setup File
 * Configures test environment and global test utilities
 */

const dotenv = require('dotenv');
const path = require('path');
//const { fileURLToPath } = require('url');
//import dotenv from 'dotenv';
// import path from 'path';
// import { fileURLToPath } from 'url';

// const filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(filename);

//const dirname = __dirname;
//const filename = __filename;

// Load environment variables from .env.test
dotenv.config({ path: path.join(__dirname, '../.env.test') });

// Set test environment
process.env.NODE_ENV = 'test';

// Global test timeout
jest.setTimeout(10000);

// Suppress console logs during tests (optional)
// global.console.log = jest.fn();
// global.console.error = jest.fn();

// Global test utilities
global.testUtils = {
    /**
     * Generate test email
     */
    generateEmail: () => `test_${Date.now()}@example.com`,

    /**
     * Generate strong password
     */
    generatePassword: () => 'Test@1234',

    /**
     * Generate UUID
     */
    generateUUID: () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0,
                v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    },

    /**
     * Wait for specific time (ms)
     */
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    /**
     * Sample user data
     */
    sampleUser: {
        email: 'testuser@example.com',
        password: 'Test@1234',
        name: 'Test User',
        phone: '9876543210'
    },

    /**
     * Sample facility data
     */
    sampleFacility: {
        name: 'Test Hospital',
        location: 'Test City',
        phone: '1234567890',
        beds: 100
    },

    /**
     * Sample physical infrastructure data
     */
    samplePhysicalInfra: {
        facility_name: 'Test Hospital',
        building_status: 'Good',
        total_beds: 500,
        icu_beds: 50,
        operation_theaters: 5,
        laboratories: 3,
        radiology_units: 2,
        water_supply: '24/7',
        electricity_backup: 'Yes'
    },

    /**
     * Sample HR department data
     */
    sampleHRDepartment: {
        facility_name: 'Test Hospital',
        total_staff: 250,
        doctors: 50,
        nurses: 100,
        paramedical: 80,
        administrative: 20,
        vacancies: 15
    }
};

// Clean up after all tests
afterAll(async () => {
    // Close database connections
    // await db.close();
});
