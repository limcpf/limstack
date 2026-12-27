import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';
import type LimstackConfig from '../type/Config.type.ts';

export function resolveDocsRoot(cliRoot?: string, envRoot?: string): string {
  return resolve(cliRoot || envRoot || join(homedir(), 'documents'));
}

export async function readDocsConfig(root: string): Promise<LimstackConfig> {
  const path = resolve(root, 'limstack.config.json');
  const text = await readFile(path, 'utf8');
  let imageBaseUrl: unknown;
  try {
    imageBaseUrl = JSON.parse(text)?.imageBaseUrl;
  } catch (cause) {
    throw new Error(`${path}의 JSON 문법을 확인해.`, { cause });
  }

  const url = typeof imageBaseUrl === 'string' && URL.parse(imageBaseUrl);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + url.pathname) {
    throw new Error(`${path}의 imageBaseUrl에는 HTTP(S) 호스트와 경로만 지정해.`);
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return { imageBaseUrl: url.href };
}

export async function listSources(root: string) {
  const dir = resolve(root, 'markdowns');
  const sources: { id: string; filePath: string }[] = [];
  for (const stack of await readdir(dir, { withFileTypes: true })) {
    if (!stack.isDirectory()) continue;
    const stackDir = join(dir, stack.name);
    for (const file of await readdir(stackDir, { withFileTypes: true })) {
      if (!file.isFile() || extname(file.name) !== '.md') continue;
      sources.push({
        id: `${stack.name}/${basename(file.name, '.md')}`,
        filePath: join(stackDir, file.name),
      });
    }
  }
  return sources;
}
