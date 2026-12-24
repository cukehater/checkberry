// 패키지가 이 파일의 타입을 내보내지 않는다
declare module '@journeyapps/wa-sqlite/src/examples/AccessHandlePoolVFS.js' {
  export class AccessHandlePoolVFS {
    constructor(directory: string, module: unknown);
    isReady(): Promise<boolean>;
    close(): Promise<void>;
  }
}
