// server/config/swagger.js
import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Imposter Game API',
      version: '1.0.0',
      description: 'REST API for Imposter Game — auth, user, webhooks, and game metadata',
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Local development server',
      },
      // Add production URL later
    ],
  },
  apis: ['./routes/*.js'], // Path to files with JSDoc annotations
};

export const specs = swaggerJsdoc(options);