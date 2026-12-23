// pnpm build:web 중간 단계. 패키지 asset(sqlite·Lottie wasm, 아이콘)은 dist/assets/node_modules/.pnpm/ 아래에 나오는데,
// 배포 도구(vercel CLI 등)와 workbox glob은 node_modules와 점 폴더를 건너뛴다. 빠지면 DB를 못 열어 앱이 뜨지 않으니 이름을 바꾼다
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'assets/node_modules/';
const rename = (p) => p.replaceAll('node_modules', 'vendor').replaceAll('/.pnpm/', '/pnpm/');
const files = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => path.join(d.parentPath, d.name));

const moved = files(path.join('dist', ROOT)).map((from) => from.slice('dist/'.length));
const scripts = files('dist/_expo').filter((f) => f.endsWith('.js'));
const code = new Map(scripts.map((f) => [f, fs.readFileSync(f, 'utf8')]));

for (const asset of moved) {
  // 화면 배율 표시(@2x·@3x)가 붙은 파일은 번들에 기본 이름만 있다
  const url = asset.replace(/@[\d.]+x(?=\.\w+$)/, '');
  if (![...code.values()].some((t) => t.includes(url)))
    throw new Error(`번들에서 ${url} 경로를 찾지 못했어요. Expo의 asset 경로 형식을 확인하세요.`);
  const to = path.join('dist', rename(asset));
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(path.join('dist', asset), to);
}
for (const [f, text] of code) fs.writeFileSync(f, text.replace(/assets\/node_modules\/[^"'`\s]*/g, rename));
fs.rmSync(path.join('dist', ROOT), { recursive: true });
