#!/usr/bin/env node
import path from 'node:path';
import { runImport, DEFAULT_ROOT } from './import-core.mjs';

function parseArgs(argv) {
  let input = null;
  let apply = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--apply') {
      apply = true;
    } else if (arg === '--dry-run') {
      apply = false;
    } else if (arg === '--input') {
      input = argv[++index];
      if (!input) throw new Error('--input 需要一个文件路径');
    } else if (arg.startsWith('--')) {
      throw new Error(`不支持的参数：${arg}`);
    } else if (!input) {
      input = arg;
    } else {
      throw new Error(`多余的参数：${arg}`);
    }
  }
  if (!input) input = path.join(DEFAULT_ROOT, 'translation_export.json');
  else input = path.resolve(process.cwd(), input);
  return { inputPath: path.resolve(input), apply };
}

try {
  const { inputPath, apply } = parseArgs(process.argv.slice(2));
  const result = runImport({ inputPath, apply });
  console.log(JSON.stringify(result, null, 2));
  if (result.status === 'error') process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({
    status: 'error',
    errors: [error.stack || error.message]
  }, null, 2));
  process.exitCode = 1;
}
