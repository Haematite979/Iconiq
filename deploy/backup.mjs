// iconiq — online SQLite backup (safe with WAL, no downtime).
// Usage: node backup.mjs <path-to-iconiq.db> <output-file>
import { DatabaseSync } from 'node:sqlite';

const [db, out] = process.argv.slice(2);
if (!db || !out) { console.error('usage: node backup.mjs <db> <out>'); process.exit(1); }
new DatabaseSync(db).exec(`VACUUM INTO '${out.replaceAll("'", "''")}'`);
console.log('backed up:', out);
