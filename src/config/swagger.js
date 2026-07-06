import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'HMIS API',
            version: '1.0.0',
            description: 'Hospital Management Information System REST API'
        },
        servers: [
            {
                url: `http://localhost:${process.env.WEBSERVER_PORT || 5000}/api/v1`,
                description: 'Development server'
            }
        ],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            },
            schemas: {
                SuccessResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        status: { type: 'integer', example: 200 },
                        message: { type: 'string' },
                        data: { type: 'object' },
                        timestamp: { type: 'string', format: 'date-time' }
                    }
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: false },
                        status: { type: 'integer' },
                        message: { type: 'string' },
                        timestamp: { type: 'string', format: 'date-time' }
                    }
                }
            }
        },
        security: [{ BearerAuth: [] }]
    },
    apis: ['./src/modules/**/*.route.js']
};

const swaggerSpec = swaggerJsdoc(options);

/**
 * Mounts the Swagger UI and raw OpenAPI JSON endpoints on the Express app.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Express} app - The Express application instance.
 */
export function setupSwagger(app) {
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        customSiteTitle: 'HMIS API Docs',
        swaggerOptions: { persistAuthorization: true }
    }));
    app.get('/api/docs.json', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(swaggerSpec);
    });
}
