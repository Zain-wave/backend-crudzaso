const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SupCrud by Crudzaso API',
      version: '1.0.0',
      description: `
## SupCrud by Crudzaso

Plataforma SaaS de gestión de PQRS. Esta API permite:

- Autenticación de Owner Global y usuarios de workspace.
- Creación y gestión de workspaces con add-ons.
- Gestión completa de tickets con filtros, paginación y eventos.
- Consulta pública de tickets mediante referenceCode con validación OTP.
- Integración de IA (OpenAI) para clasificación y auto-asignación.
- Gestión de adjuntos via Cloudinary.
- Base de conocimiento por workspace.

### Roles
- **Owner Global**: Admin de la plataforma. Email @crudzaso.com. No acepta Google OAuth.
- **ADMIN**: Administrador de un workspace.
- **AGENT**: Agente de soporte de un workspace.

### Flujo de autenticación
1. Login → si \`requiresWorkspaceSelection: true\`, llamar \`/api/auth/select-workspace\`.
2. Usar el token resultante en el header \`Authorization: Bearer <token>\`.

### Add-ons disponibles
- \`attachments\`: Adjuntos via Cloudinary.
- \`ai_assist\`: Clasificación y auto-asignación con OpenAI.
- \`knowledge_base\`: Base de conocimiento.
      `,
      contact: {
        name: 'Crudzaso Team',
        email: 'team@crudzaso.com'
      }
    },
    servers: [
      {
        url: 'https://backend-crudzaso.vercel.app',
        description: 'Producción'
      },
      {
        url: 'http://localhost:3000',
        description: 'Desarrollo local'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [{ bearerAuth: [] }]
  },
  apis: ['./src/routes/*.js']
};

const specs = swaggerJsdoc(options);

const setup = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    customCss: '.swagger-ui .topbar { background-color: #1a1a2e; }',
    customSiteTitle: 'SupCrud by Crudzaso - API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true
    }
  }));
  // Raw JSON spec
  app.get('/api-docs.json', (req, res) => res.json(specs));
};

module.exports = { setup };
