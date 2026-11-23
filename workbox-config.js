const fs = require('node:fs');

// pnpm build:web이 dist/에 서비스 워커(sw.js)를 만든다. 오프라인 앱이라 첫 방문에 전부 미리 받아 둔다
// 패키지 asset(sqlite wasm, 이모지 아이콘)은 assets/node_modules/.pnpm/ 아래라 glob이 점 폴더를 못 찾아 직접 넣는다.
// 파일명에 해시가 있어 revision은 null
const packageAssets = fs.existsSync('dist/assets')
  ? fs
      .readdirSync('dist/assets', { recursive: true, withFileTypes: true })
      .filter((d) => d.isFile() && d.parentPath.includes('/.'))
      .map((d) => ({ url: `/${d.parentPath.slice('dist/'.length)}/${d.name}`, revision: null }))
  : [];

module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,css,html,wasm,ttf,png,jpg,ico,json}'],
  additionalManifestEntries: packageAssets,
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
  // SPA라 모든 주소를 index.html로 연다
  navigateFallback: '/index.html',
  // 새 빌드를 받으면 탭을 다 닫을 때까지 기다리지 않고 바로 쓴다
  skipWaiting: true,
  clientsClaim: true,
};
