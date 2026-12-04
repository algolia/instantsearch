import { parsePartialJson } from '../ai-lite';
import { resolveValue } from '../ai-lite/utils';
import { isEqual } from '../utils/isEqual';

import type { Resolvable } from '../ai-lite';

export type TaskPrepareSendMessagesRequest = (options: {
  task?: string;
  kind?: string;
  input: Record<string, unknown>;
  stream: boolean;
  body: Record<string, unknown> | undefined;
  credentials: RequestCredentials | undefined;
  headers: HeadersInit | undefined;
  api: string;
}) =>
  | {
      body: object;
      headers?: HeadersInit;
      credentials?: RequestCredentials;
      api?: string;
    }
  | PromiseLike<{
      body: object;
      headers?: HeadersInit;
      credentials?: RequestCredentials;
      api?: string;
    }>;

export type TaskTransportOptions = {
  api?: string;
  credentials?: Resolvable<RequestCredentials>;
  headers?: Resolvable<Record<string, string> | Headers>;
  body?: Resolvable<object>;
  fetch?: typeof fetch;
  prepareSendMessagesRequest?: TaskPrepareSendMessagesRequest;
};

export type TaskSendOptions = {
  task?: string;
  kind?: string;
  input: Record<string, unknown>;
  stream: boolean;
  onData?: (output: unknown) => void;
  signal?: AbortSignal;
  /** `false` skips the server's output cache. */
  cache?: boolean;
  /** `false` skips the analytics event. */
  analytics?: boolean;
};

/**
 * Error thrown when the tasks endpoint answers with a non-2xx status.
 */
export type TaskHttpError = Error & {
  status: number;
  /**
   * The response body: parsed JSON when possible, else the raw text. A
   * guardrail block is a 422 whose body carries `details.category`.
   */
  body: unknown;
};

function createTaskHttpError(response: Response): Promise<TaskHttpError> {
  const readBody =
    typeof response.text === 'function'
      ? response.text().then(
          (text): unknown => {
            try {
              return JSON.parse(text);
            } catch {
              return text || undefined;
            }
          },
          () => undefined
        )
      : Promise.resolve(undefined);

  return readBody.then((body) => {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
        ? body.message
        : undefined;
    const error = new Error(
      `HTTP error ${response.status}${message ? `: ${message}` : ''}`
    ) as TaskHttpError;
    error.name = 'TaskHttpError';
    error.status = response.status;
    error.body = body;
    return error;
  });
}

function isHeaders(headers: HeadersInit): headers is Headers {
  return (
    !Array.isArray(headers) &&
    'entries' in headers &&
    typeof headers.entries === 'function'
  );
}

function headersToRecord(headers: HeadersInit | undefined) {
  if (!headers) {
    return {};
  }
  if (isHeaders(headers)) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return headers;
}

function withJsonContentType(headers: HeadersInit | undefined) {
  const merged = { ...headersToRecord(headers) };
  Object.keys(merged).forEach((name) => {
    if (name.toLowerCase() === 'content-type') {
      delete merged[name];
    }
  });
  merged['Content-Type'] = 'application/json';
  return merged;
}

function withQueryParams(
  url: string,
  params: Record<string, string | undefined>
): string {
  return Object.keys(params).reduce((acc, name) => {
    const value = params[name];
    if (value === undefined) return acc;
    return `${acc}${acc.includes('?') ? '&' : '?'}${name}=${value}`;
  }, url);
}

function createTaskPreparationContext(
  context: Parameters<TaskPrepareSendMessagesRequest>[0]
): Parameters<TaskPrepareSendMessagesRequest>[0] {
  type Context = Parameters<TaskPrepareSendMessagesRequest>[0];

  function hideProperty<TKey extends keyof Context>(key: TKey) {
    const value = context[key];
    Object.defineProperty(context, key, {
      configurable: true,
      enumerable: false,
      get: () => value,
      set(nextValue: Context[TKey]) {
        Reflect.deleteProperty(context, key);
        Object.defineProperty(context, key, {
          configurable: true,
          enumerable: true,
          value: nextValue,
          writable: true,
        });
      },
    });
  }

  // Rich metadata stays out of legacy body spreads until assigned as payload.
  hideProperty('stream');
  hideProperty('body');
  hideProperty('credentials');
  hideProperty('headers');
  hideProperty('api');
  return context;
}

function unwrap(envelope: unknown): unknown {
  if (
    typeof envelope === 'object' &&
    envelope !== null &&
    'output' in envelope
  ) {
    return envelope.output;
  }
  return undefined;
}

function consumeTaskTextStream(
  body: ReadableStream<Uint8Array>,
  onData?: (data: unknown) => void
): Promise<unknown> {
  return new Promise<unknown>((resolve, reject) => {
    const decoder = new TextDecoder();
    const reader = body.getReader();
    let accumulatedText = '';
    let latest: unknown;

    const publish = (output: unknown) => {
      if (!isEqual(output, latest)) {
        latest = output;
        onData?.({ output });
      }
    };

    const read = (): void => {
      reader.read().then(
        ({ done, value }) => {
          if (done) {
            accumulatedText += decoder.decode();
            reader.releaseLock();
            try {
              const output = JSON.parse(accumulatedText);
              publish(output);
              resolve({ output });
            } catch (error) {
              reject(error);
            }
            return;
          }

          try {
            accumulatedText += decoder.decode(value, { stream: true });
            const partial = parsePartialJson(accumulatedText, latest);
            if (partial !== undefined) {
              publish(partial);
            }
            read();
          } catch (error) {
            reader.releaseLock();
            reject(error);
          }
        },
        (error) => {
          reader.releaseLock();
          reject(error);
        }
      );
    };

    read();
  });
}

/** Default HTTP transport for named Tasks requests and task-output streams. */
export class DefaultTaskTransport {
  protected api: string;
  protected credentials: Resolvable<RequestCredentials> | undefined;
  protected headers: Resolvable<Record<string, string> | Headers> | undefined;
  protected body: Resolvable<object> | undefined;
  protected fetch: typeof fetch | undefined;
  protected prepareSendMessagesRequest:
    | TaskPrepareSendMessagesRequest
    | undefined;

  constructor({
    api = '/api/tasks',
    credentials,
    headers,
    body,
    fetch: customFetch,
    prepareSendMessagesRequest,
  }: TaskTransportOptions = {}) {
    this.api = api;
    this.credentials = credentials;
    this.headers = headers;
    this.body = body;
    this.fetch = customFetch;
    this.prepareSendMessagesRequest = prepareSendMessagesRequest;
  }

  sendTask({
    task,
    kind,
    input,
    stream,
    onData,
    signal,
    cache,
    analytics,
  }: TaskSendOptions): Promise<unknown> {
    return this.sendTaskRequest({
      task,
      kind,
      input,
      stream,
      onData: onData ? (data) => onData(unwrap(data)) : undefined,
      signal,
      cache,
      analytics,
    }).then(unwrap);
  }

  /** @internal */
  sendTaskRequest({
    task,
    kind,
    input,
    stream,
    onData,
    signal,
    cache,
    analytics,
  }: TaskSendOptions): Promise<unknown> {
    const fetchFn = this.fetch ?? fetch;

    return Promise.all([
      resolveValue(this.credentials),
      resolveValue(this.headers),
      resolveValue(this.body),
    ]).then(([resolvedCredentials, resolvedHeaders, resolvedBody]) => {
      let api = this.api;
      let credentials = resolvedCredentials;
      let headers: HeadersInit = withJsonContentType(resolvedHeaders);
      let body: object = {
        ...(task === undefined ? {} : { task }),
        ...(kind === undefined ? {} : { kind }),
        input,
        ...resolvedBody,
      };
      const preparedBody = resolvedBody ? { ...resolvedBody } : undefined;
      const preparePromise = this.prepareSendMessagesRequest
        ? Promise.resolve(
            this.prepareSendMessagesRequest(
              createTaskPreparationContext({
                task,
                kind,
                input,
                stream,
                body: preparedBody,
                credentials: resolvedCredentials,
                headers: resolvedHeaders,
                api: this.api,
              })
            )
          )
        : Promise.resolve(null);

      return preparePromise.then((prepared) => {
        if (prepared) {
          body = prepared.body;
          if (prepared.api) {
            api = prepared.api;
          }
          if (prepared.credentials) {
            credentials = prepared.credentials;
          }
          if (prepared.headers) {
            headers = withJsonContentType(prepared.headers);
          }
        }

        const request: RequestInit = {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        };
        if (credentials !== undefined) {
          request.credentials = credentials;
        }
        if (signal !== undefined) {
          request.signal = signal;
        }

        const url = withQueryParams(api, {
          stream: stream ? 'true' : undefined,
          cache: cache === false ? 'false' : undefined,
          analytics: analytics === false ? 'false' : undefined,
        });

        return fetchFn(url, request).then((response) => {
          if (!response.ok) {
            return createTaskHttpError(response).then((error) => {
              throw error;
            });
          }
          const contentType = response.headers?.get?.('content-type') || '';
          if (stream && contentType.includes('text/plain')) {
            if (!response.body) {
              throw new Error('Response body is empty');
            }
            return consumeTaskTextStream(response.body, onData);
          }
          return response.json();
        });
      });
    });
  }
}
