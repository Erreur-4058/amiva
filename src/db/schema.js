import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  primaryKey,
} from 'drizzle-orm/mysql-core';
import { relations } from 'drizzle-orm';

/**
 * ============================================================================
 * SCHÉMA RELATIONNEL AMIVA (MySQL 8 + Drizzle ORM)
 * ============================================================================
 * Ce fichier définit les 6 tables du modèle de données :
 *  1. agences      (Entité A - principale)
 *  2. biens        (Entité B - principale, liée à agences en 1-N)
 *  3. prestations  (Atelier IA, liée à biens en 1-N)
 *  4. tags         (Étiquettes descriptives des biens)
 *  5. bien_tag     (Table de liaison N-N entre biens et tags)
 *  6. utilisateurs (Table technique pour l'authentification JWT)
 */

// ----------------------------------------------------------------------------
// 1. Table `agences` (Entité A - principale)
// ----------------------------------------------------------------------------
export const agences = mysqlTable('agences', {
  id: int('id').autoincrement().primaryKey(),
  nom: varchar('nom', { length: 150 }).notNull(),
  email: varchar('email', { length: 150 }).notNull(),
  telephone: varchar('telephone', { length: 30 }).notNull(),
  ville: varchar('ville', { length: 100 }).notNull(),
});

// ----------------------------------------------------------------------------
// 2. Table `biens` (Entité B - principale)
// Relation 1-N : Une agence possède plusieurs biens (`agence_id` -> `agences.id`)
// ON DELETE CASCADE : la suppression d'une agence supprime ses biens associés.
// ----------------------------------------------------------------------------
export const biens = mysqlTable('biens', {
  id: int('id').autoincrement().primaryKey(),
  titre: varchar('titre', { length: 200 }).notNull(),
  description: text('description').notNull(),
  prix: int('prix').notNull(),
  statut: varchar('statut', { length: 50 }).notNull().default('En vente'),
  mis_en_avant: boolean('mis_en_avant').notNull().default(false),
  agence_id: int('agence_id')
    .notNull()
    .references(() => agences.id, { onDelete: 'cascade' }),
});

// ----------------------------------------------------------------------------
// 3. Table `prestations` (Atelier IA)
// Relation 1-N : Un bien peut commander plusieurs prestations IA (`bien_id` -> `biens.id`)
// ON DELETE CASCADE : la suppression d'un bien supprime ses prestations.
// ----------------------------------------------------------------------------
export const prestations = mysqlTable('prestations', {
  id: int('id').autoincrement().primaryKey(),
  type_service: varchar('type_service', { length: 100 }).notNull(),
  prix: int('prix').notNull(),
  statut_commande: varchar('statut_commande', { length: 50 })
    .notNull()
    .default('En attente'),
  bien_id: int('bien_id')
    .notNull()
    .references(() => biens.id, { onDelete: 'cascade' }),
});

// ----------------------------------------------------------------------------
// 4. Table `tags`
// Stocke les étiquettes uniques (ex: Lumineux, Vide, À rénover...).
// ----------------------------------------------------------------------------
export const tags = mysqlTable('tags', {
  id: int('id').autoincrement().primaryKey(),
  label: varchar('label', { length: 80 }).notNull().unique(),
});

// ----------------------------------------------------------------------------
// 5. Table de liaison `bien_tag`
// Relation N-N : Un bien peut avoir plusieurs tags et un tag peut qualifier plusieurs biens.
// Clé primaire composite (bien_id, tag_id) empêchant tout doublon d'association.
// ----------------------------------------------------------------------------
export const bienTag = mysqlTable(
  'bien_tag',
  {
    bien_id: int('bien_id')
      .notNull()
      .references(() => biens.id, { onDelete: 'cascade' }),
    tag_id: int('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.bien_id, table.tag_id] })]
);

// ----------------------------------------------------------------------------
// 6. Table `utilisateurs` (Table technique pour l'authentification)
// ----------------------------------------------------------------------------
export const utilisateurs = mysqlTable('utilisateurs', {
  id: int('id').autoincrement().primaryKey(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  mot_de_passe: varchar('mot_de_passe', { length: 255 }).notNull(),
  nom: varchar('nom', { length: 120 }).notNull(),
  role: varchar('role', { length: 50 }).notNull().default('agence'),
});

// ============================================================================
// DÉFINITION DES RELATIONS DRIZZLE (pour les requêtes relationnelles `with`)
// ============================================================================

export const agencesRelations = relations(agences, ({ many }) => ({
  biens: many(biens),
}));

export const biensRelations = relations(biens, ({ one, many }) => ({
  agence: one(agences, {
    fields: [biens.agence_id],
    references: [agences.id],
  }),
  prestations: many(prestations),
  bienTags: many(bienTag),
}));

export const prestationsRelations = relations(prestations, ({ one }) => ({
  bien: one(biens, {
    fields: [prestations.bien_id],
    references: [biens.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  bienTags: many(bienTag),
}));

export const bienTagRelations = relations(bienTag, ({ one }) => ({
  bien: one(biens, {
    fields: [bienTag.bien_id],
    references: [biens.id],
  }),
  tag: one(tags, {
    fields: [bienTag.tag_id],
    references: [tags.id],
  }),
}));
