export type SQLiteBindValue = string | number | null;
export type Request = { id: number; sql: string; params: SQLiteBindValue[] };
export type Response = { id: number; rows: Record<string, unknown>[]; changes: number } | { id: number; error: string };
type Result = Extract<Response, { changes: number }>;

/** SQL이 고치는 테이블 이름(INSERT INTO·UPDATE·DELETE FROM 뒤) */
export function writesOf(sql: string): string[] {
  return [...sql.matchAll(/\b(?:INTO|UPDATE|DELETE\s+FROM)\s+([A-Za-z_][A-Za-z0-9_]*)/gi)].map((m) => m[1].toLowerCase());
}

/** 브라우저 안 SQLite. 실제 DB는 워커(worker.ts)가 열고, 여기서는 문장을 보내고 바뀐 테이블을 알린다 */
export class SQLiteDatabase {
  #worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  #seq = 0;
  #waiting = new Map<number, { resolve: (r: Result) => void; reject: (e: Error) => void }>();
  #listeners = new Set<(tables: Set<string>) => void>();
  /** 트랜잭션 안에서 바뀐 테이블. 끝난 뒤 한 번에 알린다 */
  #touched: Set<string> | null = null;
  #transactions: Promise<unknown> = Promise.resolve();

  constructor() {
    this.#worker.onmessage = ({ data }: MessageEvent<Response>) => {
      const waiting = this.#waiting.get(data.id);
      this.#waiting.delete(data.id);
      if ('error' in data) waiting?.reject(new Error(data.error));
      else waiting?.resolve(data);
    };
    // 워커 파일을 불러오지 못하면 답이 오지 않으니 기다리는 요청을 모두 실패로 끝낸다
    this.#worker.onerror = (e) => {
      for (const { reject } of this.#waiting.values()) reject(new Error(e.message || '저장소를 열지 못했어요.'));
      this.#waiting.clear();
    };
  }

  async #send(sql: string, params: SQLiteBindValue[]): Promise<Result> {
    const id = ++this.#seq;
    const result = await new Promise<Result>((resolve, reject) => {
      this.#waiting.set(id, { resolve, reject });
      this.#worker.postMessage({ id, sql, params } satisfies Request);
    });
    const tables = writesOf(sql);
    if (this.#touched) tables.forEach((t) => this.#touched?.add(t));
    else if (tables.length) this.#notify(new Set(tables));
    return result;
  }

  #notify(tables: Set<string>) {
    this.#listeners.forEach((l) => l(tables));
  }

  /** 테이블이 바뀌면 부른다. 돌려준 함수로 그만 듣는다 */
  onChange(listener: (tables: Set<string>) => void) {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }

  /** 여러 문장을 한 번에. 값은 넘길 수 없다 */
  async execAsync(sql: string) {
    await this.#send(sql, []);
  }

  async runAsync(sql: string, ...params: (SQLiteBindValue | SQLiteBindValue[])[]) {
    return { changes: (await this.#send(sql, params.flat())).changes };
  }

  async getAllAsync<T>(sql: string, ...params: (SQLiteBindValue | SQLiteBindValue[])[]) {
    return (await this.#send(sql, params.flat())).rows as T[];
  }

  async getFirstAsync<T>(sql: string, ...params: (SQLiteBindValue | SQLiteBindValue[])[]) {
    return ((await this.#send(sql, params.flat())).rows[0] as T | undefined) ?? null;
  }

  /**
   * task가 실패하면 롤백하고 다시 던진다. 겹쳐 부르면 앞 트랜잭션이 끝난 뒤 시작한다(안에서 또 부르지 않는다).
   * 도중에 읽은 화면이 취소된 값에 머물지 않게, 성공이든 실패든 끝난 뒤에 바뀐 테이블을 알린다
   */
  withTransactionAsync(task: () => Promise<void>): Promise<void> {
    const run = this.#transactions.then(async () => {
      await this.#send('BEGIN', []);
      const touched = (this.#touched = new Set<string>());
      try {
        await task();
        await this.#send('COMMIT', []);
      } catch (e) {
        await this.#send('ROLLBACK', []).catch(() => {});
        throw e;
      } finally {
        this.#touched = null;
        this.#notify(touched);
      }
    });
    this.#transactions = run.catch(() => {});
    return run;
  }
}
