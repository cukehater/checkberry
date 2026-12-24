// lib에 워커 전용 타입이 없어 쓰는 것만 적는다
type SyncHandle = {
  getSize(): number;
  read(to: Uint8Array): number;
  write(from: Uint8Array): number;
  flush(): void;
  close(): void;
};
const openSync = (file: FileSystemFileHandle) =>
  (file as unknown as { createSyncAccessHandle(): Promise<SyncHandle> }).createSyncAccessHandle();

/**
 * 예전 버전이 다른 이름의 폴더에 저장한 데이터를 directory로 한 번 옮긴다. 이 사이트의 저장소는 이 앱만 쓰므로 다른 폴더는 예전 것이다.
 * 다 옮긴 뒤에 표시 파일을 남긴다. 중간에 끊기면 표시가 없으니 다음에 처음부터 다시 옮기고, 표시가 있으면 다른 폴더가 생겨도 건드리지 않는다
 */
export async function adoptOldFolder(directory: string) {
  const root = await navigator.storage.getDirectory();
  const marker = `${directory}.ready`;
  const entries: [string, FileSystemHandle][] = [];
  for await (const entry of (root as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries()) entries.push(entry);
  if (entries.some(([name]) => name === marker)) return;

  const old = entries.find(([name, handle]) => handle.kind === 'directory' && name !== directory);
  if (old) {
    const files: [string, SyncHandle][] = [];
    try {
      // 잠그면서 연다. 예전 버전이 다른 탭에서 쓰고 있으면 여기서 실패하고 아무것도 바꾸지 않는다
      for await (const [name, file] of (old[1] as unknown as { entries(): AsyncIterable<[string, FileSystemFileHandle]> }).entries()) {
        files.push([name, await openSync(file)]);
      }
      if (entries.some(([name]) => name === directory)) await root.removeEntry(directory, { recursive: true });
      const target = await root.getDirectoryHandle(directory, { create: true });
      for (const [name, from] of files) {
        const bytes = new Uint8Array(from.getSize());
        from.read(bytes);
        const to = await openSync(await target.getFileHandle(name, { create: true }));
        try {
          if (to.write(bytes) !== bytes.length) throw new Error('저장 공간이 부족해 데이터를 옮기지 못했어요.');
          to.flush();
        } finally {
          to.close();
        }
      }
    } finally {
      files.forEach(([, handle]) => handle.close());
    }
  }
  await root.getFileHandle(marker, { create: true });
  // 새 폴더에 다 있으니 지우지 못해도 그대로 쓴다
  if (old) await root.removeEntry(old[0], { recursive: true }).catch(() => {});
}
