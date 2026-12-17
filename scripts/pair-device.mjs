import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = new URL('../data/progress/', import.meta.url);
const file = new URL('pairing-code', dir);
await mkdir(dir, { recursive: true, mode: 0o700 });
const code = randomBytes(32).toString('hex') + '\n';
if (process.argv.includes('--rotate')) {
  const staged = new URL(`pairing-code.${randomBytes(8).toString('hex')}.tmp`, dir);
  await writeFile(staged, code, { flag: 'wx', mode: 0o600 });
  const { rename } = await import('node:fs/promises');
  await rename(staged, file);
} else {
  await writeFile(file, code, { flag: 'wx', mode: 0o600 }).catch((error) => {
    if (error.code !== 'EEXIST') throw error;
  });
}
console.error(`在设备设置中输入以下配对码。文件位于 ${fileURLToPath(file)}。`);
console.log((await readFile(file, 'utf8')).trim());
