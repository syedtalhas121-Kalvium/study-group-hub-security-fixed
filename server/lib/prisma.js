const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required');
const pool = new Pool({ connectionString: DATABASE_URL, max: Number.parseInt(process.env.DB_POOL_MAX || '10', 10), idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000, ssl: DATABASE_URL.includes('sslmode=require') ? { rejectUnauthorized: false } : false });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
module.exports = prisma;
