import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const rawUrl =
  process.env.DATABASE_URL || 'mysql://root:root@localhost:3306/amiva';
const url = rawUrl.includes('allowPublicKeyRetrieval')
  ? rawUrl
  : `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}allowPublicKeyRetrieval=true`;

/**
 * Configuration de Drizzle Kit pour synchroniser le schéma
 * relationnel avec la base de données MySQL 8 via `npm run db:push`.
 */
export default defineConfig({
  schema: './src/db/schema.js',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url,
  },
});
