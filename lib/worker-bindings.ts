import type {R2Bucket,R2ObjectBody} from "../worker-configuration";
// The application uses DOM streams and headers; Cloudflare implements the
// same web interfaces with extra methods. Keep those extras out of client types.
export type MediaBucket=Omit<R2Bucket,"get">&{
 get(key:string):Promise<(Omit<R2ObjectBody,"body"|"writeHttpMetadata">&{
  body:ReadableStream<Uint8Array>;
  writeHttpMetadata(headers:Headers):void;
 })|null>;
};
