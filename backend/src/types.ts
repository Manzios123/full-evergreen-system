// backend/src/types.ts
// This file contains ALL type definitions for the entire project

// R2 Types
export interface R2Bucket {
    get(key: string): Promise<R2Object | null>;
    put(key: string, value: BodyInit | ReadableStream, options?: R2PutOptions): Promise<void>;
    delete(key: string): Promise<void>;
    list(options?: R2ListOptions): Promise<R2Objects>;
    head(key: string): Promise<R2Object | null>;
  }
  
  export interface R2Object {
    key: string;
    size: number;
    etag: string;
    uploaded: Date;
    httpEtag: string;
    httpMetadata?: R2HTTPMetadata;
    customMetadata?: Record<string, string>;
    writeHttpMetadata?(headers: Headers): void;
    body: ReadableStream;
    bodyUsed?: boolean;
    arrayBuffer?(): Promise<ArrayBuffer>;
    text?(): Promise<string>;
    json?<T>(): Promise<T>;
    blob?(): Promise<Blob>;
  }
  
  export interface R2PutOptions {
    httpMetadata?: R2HTTPMetadata;
    customMetadata?: Record<string, string>;
  }
  
  export interface R2HTTPMetadata {
    contentType?: string;
    contentLanguage?: string;
    contentDisposition?: string;
    contentEncoding?: string;
    cacheControl?: string;
    cacheExpiry?: Date;
  }
  
  export interface R2ListOptions {
    limit?: number;
    prefix?: string;
    cursor?: string;
    delimiter?: string;
    include?: string[];
  }
  
  export interface R2Objects {
    objects: R2Object[];
    truncated: boolean;
    cursor?: string;
    delimitedPrefixes?: string[];
  }
  
  // D1 Database Types
  export interface D1Database {
    prepare(query: string): D1PreparedStatement;
    dump(): Promise<ArrayBuffer>;
    batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
    exec<T = unknown>(query: string): Promise<D1Result<T>>;
  }
  
  export interface D1PreparedStatement {
    bind(...values: any[]): D1PreparedStatement;
    first<T = unknown>(colName?: string): Promise<T | null>;
    all<T = unknown>(): Promise<D1Result<T>>;
    run<T = unknown>(): Promise<D1Result<T>>;
    raw<T = unknown>(): Promise<T[]>;
  }
  
  export interface D1Result<T = unknown> {
    success: boolean;
    meta: D1Meta;
    results?: T[];
  }
  
  export interface D1Meta {
    duration: number;
    last_row_id?: number;
    changes?: number;
    served_by?: string;
  }
  
  // Main Environment Interface
  export interface Env {
    // R2 Buckets
    PHOTOS_BUCKET: R2Bucket;
    BACKUP_BUCKET: R2Bucket;
    
    // D1 Database (accessed via bracket notation)
    "evergreen0-db": D1Database;
    
    // Environment Variables
    JWT_SECRET: string;
    PHOTOS_PUBLIC_DOMAIN?: string;
    NODE_ENV?: string;
  }