import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import * as prettier from 'prettier';

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'])
  .toString()
  .split('\n')
  .filter((file) => file && file !== 'package-lock.json');
const write = process.argv.includes('--write');
const failed = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const { inferredParser } = await prettier.getFileInfo(file);
  let expected = source;
  if (inferredParser) {
    const options = await prettier.resolveConfig(file);
    expected = await prettier.format(source, { ...options, filepath: file });
  }
  expected = expected.replace(/[ \t]+$/gm, '').trimEnd();
  if (expected === source) continue;
  if (write) await writeFile(file, expected);
  else failed.push(file);
}

if (failed.length > 0) {
  console.error(`Formatting issues:\n${failed.join('\n')}`);
  process.exit(1);
}
console.log('Formatting OK');