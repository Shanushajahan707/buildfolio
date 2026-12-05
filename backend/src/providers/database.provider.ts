import { MongoClient, type Db } from 'mongodb';
import { loadEnv } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

let client: MongoClient | null = null;
let dbPromise: Promise<Db> | null = null;

export async function getDatabase(): Promise<Db> {
  if (dbPromise) {
    return dbPromise;
  }

  const { MONGODB_URI } = loadEnv();
  const mongoClient = new MongoClient(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  client = mongoClient;

  dbPromise = mongoClient
    .connect()
    .then((connected) => connected.db())
    .catch(() => {
      dbPromise = null;
      client = null;
      throw new AppError(503, 'Database unavailable', 'DATABASE_UNAVAILABLE');
    });

  return dbPromise;
}

export async function ensureIndexes(): Promise<void> {
  const db = await getDatabase();

  await db.collection('projects').createIndexes([
    { key: { slug: 1 }, name: 'slug_unique', unique: true },
    {
      key: { publication: 1, visibility: 1, displayOrder: 1, _id: 1 },
      name: 'public_listing',
    },
    {
      key: { publication: 1, visibility: 1, isFeatured: 1, displayOrder: 1 },
      name: 'public_featured',
    },
    {
      key: { publication: 1, visibility: 1, publishedAt: -1 },
      name: 'public_latest',
    },
    {
      key: { publication: 1, visibility: 1, 'technologies.name': 1 },
      name: 'public_technologies',
    },
    {
      key: { publication: 1, visibility: 1, category: 1 },
      name: 'public_category',
    },
    {
      key: { publication: 1, visibility: 1, status: 1 },
      name: 'public_status',
    },
    {
      key: { publication: 1, visibility: 1, updatedAt: -1 },
      name: 'public_updated',
    },
    {
      key: { publication: 1, visibility: 1, approach: 1 },
      name: 'public_approach',
    },
    {
      key: { publication: 1, visibility: 1, complexity: 1 },
      name: 'public_complexity',
    },
  ]);

  await db.collection('themes').createIndexes([
    { key: { slug: 1 }, name: 'slug_unique', unique: true },
    { key: { status: 1, isActive: 1 }, name: 'active_theme' },
    { key: { status: 1, isDefault: 1 }, name: 'default_theme' },
  ]);

  await db.collection('question_templates').createIndexes([
    { key: { key: 1 }, name: 'key_unique', unique: true },
    { key: { status: 1 }, name: 'published_templates' },
  ]);

  await db.collection('project_answers').createIndexes([
    { key: { projectSlug: 1, templateKey: 1 }, name: 'answer_unique', unique: true },
    { key: { projectSlug: 1 }, name: 'answers_by_project' },
  ]);

  await db.collection('admin_users').createIndexes([
    { key: { email: 1 }, name: 'email_unique', unique: true },
  ]);

  await db.collection('auth_sessions').createIndexes([
    { key: { tokenHash: 1 }, name: 'token_hash_unique', unique: true },
    { key: { adminId: 1 }, name: 'sessions_by_admin' },
    { key: { expiresAt: 1 }, name: 'session_ttl', expireAfterSeconds: 0 },
  ]);
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
  }
  client = null;
  dbPromise = null;
}
