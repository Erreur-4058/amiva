import 'dotenv/config';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema.js';

/**
 * Chaîne de connexion lue depuis la variable d'environnement DATABASE_URL.
 * Par défaut, pointe vers le conteneur MySQL local défini dans docker-compose.yml.
 */
const DATABASE_URL =
  process.env.DATABASE_URL || 'mysql://root:root@localhost:3306/amiva';

/**
 * Pool de connexions MySQL2 permettant de réutiliser efficacement les connexions
 * entre les différentes requêtes HTTP de l'API Express.
 */
export const pool = mysql.createPool({
  uri: DATABASE_URL,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 30,
  queueLimit: 0,
});

/**
 * Instance Drizzle ORM configurée avec le schéma complet d'AMIVA.
 * Le mode `default` permet d'utiliser à la fois les requêtes SQL-like
 * (`db.select().from(...)`) et les requêtes relationnelles (`db.query...`).
 */
export const db = drizzle(pool, { schema, mode: 'default' });
