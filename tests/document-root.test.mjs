import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import test from 'node:test';
import { listSources, readDocsConfig, resolveDocsRoot } from '../src/lib/document-root.ts';

async function copyExamples(t) {
  // Astro의 --config가 프로젝트 상대 경로를 쓰므로 Windows에서도 같은 드라이브에 복사해.
  const root = await mkdtemp(resolve('tests/.limstack-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await cp('examples', root, { recursive: true });
  return root;
}

test('문서 루트는 CLI, 환경변수, 홈의 documents 순으로 선택해 절대 경로로 반환한다', async t => {
  const cli = await copyExamples(t);
  const env = await copyExamples(t);
  assert.equal(resolveDocsRoot(relative(process.cwd(), cli), env), cli);
  assert.equal(resolveDocsRoot(undefined, env), env);
  assert.equal(resolveDocsRoot(), join(homedir(), 'documents'));
});

test('이미지 기준 URL의 하위 경로를 유지한다', async t => {
  const root = await copyExamples(t);
  const expected = { imageBaseUrl: 'https://img.example.com/articles/' };
  assert.deepEqual(await readDocsConfig(root), expected);
  await writeFile(join(root, 'limstack.config.json'), '{"imageBaseUrl":"https://img.example.com/articles"}');
  assert.deepEqual(await readDocsConfig(root), expected);
});

test('설정 오류에 파일 경로와 원인을 표시한다', async t => {
  const root = await copyExamples(t);
  const path = join(root, 'limstack.config.json');
  const rejects = (reason, input = reason) => assert.rejects(readDocsConfig(root), error =>
    error instanceof Error && error.message.includes(path) && error.message.includes(reason), input);
  await rm(path);
  await rejects('ENOENT');
  await writeFile(path, '{');
  await rejects('JSON');
  const invalid = [undefined, 12, './images/', 'file:///images/',
    'https://user@img.example.com/', 'https://img.example.com/?id=1', 'https://img.example.com/#top'];
  for (const imageBaseUrl of invalid) {
    const input = JSON.stringify({ imageBaseUrl });
    await writeFile(path, input);
    await rejects('imageBaseUrl', input);
  }
});

test('예제 글의 ID는 슬래시를 쓰고 원본 경로는 절대 경로다', async () => {
  const sources = await listSources('examples');
  assert.deepEqual(sources.map(s => s.id).sort(), ['java/servlet-request-flow', 'limstack/example']);
  for (const { id, filePath } of sources) {
    assert.equal(filePath, resolve('examples', 'markdowns', `${id}.md`));
  }
});

test('각 stack 바로 아래의 Markdown만 수집하고 같은 파일명을 구분한다', async t => {
  const root = await copyExamples(t);
  const dir = join(root, 'markdowns');
  await mkdir(join(dir, 'spring', 'nested.md'), { recursive: true });
  for (const file of ['java/intro.md', 'spring/intro.md', 'spring/nested.md/deep.md', 'root.md', 'java/a.txt']) {
    await writeFile(join(dir, file), '');
  }
  const sources = await listSources(root);
  assert.deepEqual(sources.map(s => s.id).sort(), [
    'java/intro', 'java/servlet-request-flow', 'limstack/example', 'spring/intro',
  ]);
});

function run(args, envRoot) {
  return spawnSync(process.execPath, ['scripts/limstack.mjs', ...args], {
    encoding: 'utf8',
    env: { ...process.env, LIMSTACK_DOCS_ROOT: envRoot, ASTRO_TELEMETRY_DISABLED: '1' },
  });
}

test('Astro에 문서 루트를 환경변수로만 전달하고 작업 폴더, 나머지 인자와 종료 코드를 유지한다', async t => {
  const root = await copyExamples(t);
  const config = join(root, 'astro.config.mjs');
  await writeFile(config, `
    console.log(JSON.stringify([process.env.LIMSTACK_DOCS_ROOT, process.cwd(), process.argv.slice(2)]));
    process.exit(7);
  `);
  const args = ['build', '--config', relative(process.cwd(), config)];
  const result = run([...args, '--root', relative(process.cwd(), root)], 'missing');
  assert.equal(result.status, 7, result.stderr);
  assert.ok(result.stdout.includes(JSON.stringify([root, process.cwd(), args])), result.stdout);
});

test('환경변수로 선택한 루트의 설정이 없으면 Astro 실행 전에 중단한다', async t => {
  const root = join(await copyExamples(t), 'missing');
  const result = run(['dev', '--version'], root);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(join(root, 'limstack.config.json')), result.stderr);
});

test('값이 없거나 중복된 --root는 거부한다', () => {
  const invalid = [['--root'], ['--root', '--silent'], ['--root='], ['--root=examples', '--root', 'examples']];
  for (const args of invalid) {
    const result = run(['build', '--version', ...args], 'examples');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--root/);
  }
});
