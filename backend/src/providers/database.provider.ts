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

  await db.collection('analytics_events').createIndexes([
    { key: { createdAt: 1 }, name: 'events_created' },
    { key: { expiresAt: 1 }, name: 'events_ttl', expireAfterSeconds: 0 },
    { key: { eventType: 1, createdAt: 1 }, name: 'events_type_created' },
    { key: { sessionId: 1 }, name: 'events_session' },
    { key: { projectSlug: 1, createdAt: 1 }, name: 'events_project', sparse: true },
    { key: { pagePath: 1, createdAt: 1 }, name: 'events_path' },
    { key: { referrerDomain: 1, createdAt: 1 }, name: 'events_referrer', sparse: true },
  ]);

  await db.collection('analytics_sessions').createIndexes([
    { key: { sessionId: 1 }, name: 'session_id_unique', unique: true },
    { key: { lastSeenAt: 1 }, name: 'sessions_activity' },
    { key: { expiresAt: 1 }, name: 'sessions_ttl', expireAfterSeconds: 0 },
    { key: { referrerDomain: 1 }, name: 'sessions_referrer', sparse: true },
    { key: { landingPath: 1 }, name: 'sessions_landing', sparse: true },
  ]);

  await db.collection('analytics_daily').createIndexes([
    { key: { key: 1 }, name: 'daily_key_unique', unique: true },
    { key: { date: 1, eventType: 1 }, name: 'daily_date_type' },
    { key: { projectSlug: 1, date: 1 }, name: 'daily_project', sparse: true },
  ]);
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
  }
  client = null;
  dbPromise = null;
}
