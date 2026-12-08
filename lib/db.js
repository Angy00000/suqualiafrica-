import { Pool, types } from 'pg';
import { SCHEMA } from './schema';

types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v))); // numeric
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10))); // int8 / count
types.setTypeParser(1082, (v) => v); // date -> 'YYYY-MM-DD'

let pool;
let migPool;
let ready;

function makePool(url) {
  const local = /localhost|127\.0\.0\.1|\/var\/run/.test(url);
  return new Pool({ connectionString: url, max: 5, ssl: local ? false : { rejectUnauthorized: false } });
}

// Connexion de l'application. En production sécurisée, c'est un rôle sans droit de modifier la structure
// de la base ni d'effacer les pièces financières (voir db/roles.sql).
function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL manquant : configurez la base de données');
    pool = makePool(url);
  }
  return pool;
}

// Mises à jour de structure : avec le compte propriétaire si MIGRATION_DATABASE_URL est défini,
// sinon avec la connexion de l'application (fonctionnement d'origine)
function getMigrationPool() {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) return getPool();
  if (!migPool) migPool = makePool(url);
  return migPool;
}

// Crée ou met à jour les tables au premier appel (idempotent) : aucune commande à lancer à la main
async function ensureSchema() {
  if (!ready) {
    ready = getMigrationPool().query(SCHEMA).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

export async function q(text, params = []) {
  await ensureSchema();
  return (await getPool().query(text, params)).rows;
}
export async function one(text, params = []) {
  return (await q(text, params))[0] || null;
}

export async function tx(fn) {
  await ensureSchema();
  const client = await getPool().connect();
  const t = {
    q: async (s, p = []) => (await client.query(s, p)).rows,
    one: async (s, p = []) => (await client.query(s, p)).rows[0] || null,
  };
  try {
    await client.query('BEGIN');
    const out = await fn(t);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
