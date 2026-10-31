// iconiq — build the SERVER-side encrypted materials store.
// The plaintext never leaves this script. Output:
//   download/server/data/secret.key        32-byte server key (0600)
//   download/server/data/materials.enc.json  { courseId: { iv, ct } } — AES-256-GCM
// Server decrypts per-request ONLY for accounts holding a valid entitlement.
import { webcrypto as crypto } from 'node:crypto';
import { writeFileSync, mkdirSync, existsSync, readFileSync, chmodSync } from 'node:fs';
import { MATERIALS } from './materials_data.mjs';

const DIR = process.env.IQ_VAULT_DIR || '/home/z/my-project/download/server/data';
const enc = new TextEncoder();
function b64(buf){ return Buffer.from(buf).toString('base64'); }

mkdirSync(DIR, { recursive: true });
const keyPath = DIR + '/secret.key';
let keyBytes;
if (existsSync(keyPath)) {
  keyBytes = new Uint8Array(readFileSync(keyPath));
  if (keyBytes.length !== 32) throw new Error('secret.key corrupt — delete it and rebuild');
  console.log('using existing server key');
} else {
  keyBytes = crypto.getRandomValues(new Uint8Array(32));
  writeFileSync(keyPath, Buffer.from(keyBytes));
  chmodSync(keyPath, 0o600);
  console.log('generated new server key (0600)');
}

const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt']);
const out = { v: 1, d: {} };
for (const [id, mat] of Object.entries(MATERIALS)) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = enc.encode(JSON.stringify(mat));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode('iconiq.server.material.' + id) },
    key, pt
  );
  out.d[id] = { i: b64(iv), c: b64(ct) };
  console.log(`sealed ${id}: ${pt.length}B -> ${ct.length}B`);
}
writeFileSync(DIR + '/materials.enc.json', JSON.stringify(out));
console.log('PASS —', DIR + '/materials.enc.json');
