import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import astro from 'astro/package.json' with { type: 'json' };
import { readDocsConfig, resolveDocsRoot } from '../src/lib/document-root.ts';

try {
  const args = process.argv.slice(2);
  const { tokens } = parseArgs({
    args, options: { root: { type: 'string' } }, strict: false, tokens: true,
  });
  let cliRoot;
  for (const token of tokens) {
    if (token.kind !== 'option' || token.name !== 'root') continue;
    const { value, inlineValue, index } = token;
    if (cliRoot || !value?.trim() || (!inlineValue && value.startsWith('-'))) {
      throw new Error('문서 루트는 --root <경로>로 한 번만 지정해.');
    }
    cliRoot = value;
    args.splice(index, inlineValue ? 1 : 2);
  }

  const root = resolveDocsRoot(cliRoot, process.env.LIMSTACK_DOCS_ROOT);
  await readDocsConfig(root);
  const cli = fileURLToPath(new URL(astro.bin.astro, import.meta.resolve('astro/package.json')));
  const result = spawnSync(process.execPath, [cli, ...args], {
    stdio: 'inherit',
    env: { ...process.env, LIMSTACK_DOCS_ROOT: root },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
