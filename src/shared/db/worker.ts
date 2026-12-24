import * as SQLite from '@journeyapps/wa-sqlite';
import SQLiteESMFactory from '@journeyapps/wa-sqlite/dist/wa-sqlite.mjs';
import wasmUrl from '@journeyapps/wa-sqlite/dist/wa-sqlite.wasm?url';
import { AccessHandlePoolVFS } from '@journeyapps/wa-sqlite/src/examples/AccessHandlePoolVFS.js';
import { adoptOldFolder } from './adopt';
import type { Request, Response } from './client';

// 저장 폴더(OPFS)와 파일 이름. 이미 쓰는 사람의 데이터가 여기 있으니 바꾸지 않는다
const DIRECTORY = 'checkberry';
const DB_NAME = 'justdoit.db';

// 새로고침하면 앞 화면의 워커가 파일을 놓기까지 잠깐 걸린다. 다른 탭이 쓰고 있으면 끝내 실패한다
const OPEN_TRIES = 6;
const RETRY_MS = 250;

async function createVfs(module: unknown) {
  for (let i = 1; ; i++) {
    const vfs = new AccessHandlePoolVFS(DIRECTORY, module);
    try {
      await adoptOldFolder(DIRECTORY);
      await vfs.isReady();
      return vfs;
    } catch (e) {
      await vfs.close();
      if (i === OPEN_TRIES) throw e;
      await new Promise((r) => setTimeout(r, RETRY_MS));
    }
  }
}

async function open() {
  const module = await SQLiteESMFactory({ locateFile: () => wasmUrl });
  const sqlite3 = SQLite.Factory(module);
  sqlite3.vfs_register((await createVfs(module)) as unknown as SQLiteVFS, true);
  return { sqlite3, db: await sqlite3.open_v2(DB_NAME) };
}

let ready: ReturnType<typeof open> | undefined;

async function run({ id, sql, params }: Request): Promise<Response> {
  try {
    const { sqlite3, db } = await (ready ??= open());
    const rows: Record<string, unknown>[] = [];
    for await (const stmt of sqlite3.statements(db, sql)) {
      if (params.length) sqlite3.bind_collection(stmt, params);
      const columns = sqlite3.column_names(stmt);
      while ((await sqlite3.step(stmt)) === SQLite.SQLITE_ROW) {
        const values = sqlite3.row(stmt);
        rows.push(Object.fromEntries(columns.map((c, i) => [c, values[i]])));
      }
    }
    return { id, rows, changes: sqlite3.changes(db) };
  } catch (e) {
    return { id, error: e instanceof Error ? e.message : String(e) };
  }
}

// 문장 하나가 끝난 뒤 다음 문장을 돌린다
let queue: Promise<unknown> = Promise.resolve();
self.onmessage = (e: MessageEvent<Request>) => {
  queue = queue.then(async () => self.postMessage(await run(e.data)));
};
