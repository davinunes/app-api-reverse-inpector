export type RequestId = string;
export type WorkspaceItemId = string;
export type Timestamp = number;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';

export type HttpHeaders = Record<string, string>;

export interface NameValuePair {
  name: string;
  value: string;
}