const sequelize = require('./database');
const { AddOn } = require('../models/sql/AddOn');
require('../models/sql/index'); // load all models + associations

const DEFAULT_ADDONS = [
  { key: 'attachments', name: 'Adjuntos', description: 'Permite subir archivos adjuntos a los tickets mediante Cloudinary.' },
  { key: 'ai_assist', name: 'AI Assist', description: 'Clasificación y auto-asignación de tickets con OpenAI.' },
  { key: 'knowledge_base', name: 'Base de Conocimiento', description: 'Artículos de ayuda visibles en el widget.' }
];

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL connected');

    // Sync all tables (alter: true is safe for adding columns)
    await sequelize.sync({ alter: true });
    console.log('Database synced');

    // Seed add-ons if not present
    for (const addon of DEFAULT_ADDONS) {
      await AddOn.findOrCreate({ where: { key: addon.key }, defaults: addon });
    }
    console.log('Default add-ons seeded');
  } catch (err) {
    console.error('Database sync error:', err.message);
    throw err;
  }
};

module.exports = { syncDatabase };
