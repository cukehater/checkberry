// pnpm build가 dist/에 서비스 워커(sw.js)를 만든다. 오프라인 앱이라 첫 방문에 전부 미리 받아 둔다
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,css,html,wasm,png,ico,jpg,json}'],
  // 공유 미리보기는 앱에서 쓰지 않는다
  globIgnores: ['og.jpg'],
  swDest: 'dist/sw.js',
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
  // SPA라 모든 주소를 index.html로 연다
  navigateFallback: '/index.html',
  // 이름에 해시가 든 파일은 내용이 바뀌면 이름도 바뀐다
  dontCacheBustURLsMatching: /^assets\//,
  cleanupOutdatedCaches: true,
  // 새 빌드를 받으면 탭을 다 닫을 때까지 기다리지 않고 바로 쓴다
  skipWaiting: true,
  clientsClaim: true,
};
