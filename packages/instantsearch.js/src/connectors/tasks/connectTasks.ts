import { createTaskRunner } from '../../lib/tasks';
// This connector-only helper is intentionally excluded from public declarations.
import { createTaskTransport } from '../../lib/tasks/endpoint';
import {
  checkRendering,
  createDocumentationMessageGenerator,
  getAlgoliaAgent,
  getAppIdAndApiKey,
  noop,
  storeRenderState,
} from '../../lib/utils';

import type {
  TaskHttpError,
  TaskRunner,
  TaskTransportOptions,
} from '../../lib/tasks';
import type {
  IndexRenderState,
  InitOptions,
  InstantSearch,
  RenderOptions,
  Renderer,
  Unmounter,
  Widget,
  WidgetRenderState,
} from '../../types';

const withUsage = createDocumentationMessageGenerator({
  name: 'tasks',
  connector: true,
});

/**
 * The error surfaced by a failed `submit`. A non-2xx response is a
 * `TaskHttpError` carrying the `status` and the response `body` (a guardrail
 * block is a 422 whose body has `details.category`; a failed generation is a
 * 424). A `timeout` is an `Error` named `TimeoutError`.
 */
export type TasksError = Error | TaskHttpError;

export type TasksRenderState<TOutput = unknown> = {
  /**
   * The latest (unwrapped) task output, or `undefined` before the first
   * `submit` resolves.
   */
  output: TOutput | undefined;
  /**
   * Whether a `submit` request is currently in flight.
   */
  isLoading: boolean;
  /**
   * The error thrown by the last `submit`, or `undefined` when the last request
   * succeeded (or none has run yet).
   */
  error: TasksError | undefined;
  /**
   * Sends `input` to the task and updates the render state with the result.
   * Clears the previous `output` immediately, then resolves with this call's
   * own output once the request settles (or `undefined` if it failed or was
   * aborted — a failure is surfaced via `error`). The returned promise never
   * rejects.
   */
  submit: (input: Record<string, unknown>) => Promise<TOutput | undefined>;
  /**
   * Aborts any in-flight `submit` and stops loading. The output streamed so
   * far is kept, and no error is set.
   */
  abort: () => void;
  /**
   * Aborts any in-flight `submit` and clears the output, error, and loading
   * state. Use when the inputs that produced the request are no longer valid.
   */
  invalidate: () => void;
};

/**
 * Either `agentId` or a custom `transport` is required.
 */
export type TasksSource =
  | {
      agentId: string;
      transport?: TaskTransportOptions;
    }
  | {
      transport: TaskTransportOptions;
      agentId?: never;
    };

export type TasksConnectorParams = TasksSource & {
  /** ID of the configured task to run. Either `task` or `kind` is required. */
  task?: string;
  /** Kind of configured task to run. Either `task` or `kind` is required. */
  kind?: string;
  stream?: boolean;
  /**
   * Milliseconds after which an in-flight request is aborted and fails with a
   * `TimeoutError`. No client-side timeout by default (the server caps a run
   * at 60 s).
   */
  timeout?: number;
  /** Set to `false` to skip the server's output cache. */
  cache?: boolean;
  /** Set to `false` to skip the analytics event for this task's runs. */
  analytics?: boolean;
};

export type TasksWidgetDescription<TOutput = unknown> = {
  $$type: 'ais.tasks';
  renderState: TasksRenderState<TOutput>;
  indexRenderState: {
    tasks: WidgetRenderState<TasksRenderState<TOutput>, TasksConnectorParams>;
  };
};

export type TasksConnector = <TOutput = unknown>(
  renderFn: Renderer<TasksRenderState<TOutput>, TasksConnectorParams>,
  unmountFn?: Unmounter
) => (
  widgetParams: TasksConnectorParams
) => Widget<
  TasksWidgetDescription<TOutput> & { widgetParams: TasksConnectorParams }
>;

function createTimeoutError(timeout: number): Error {
  const error = new Error(`Task request timed out after ${timeout}ms`);
  error.name = 'TimeoutError';
  return error;
}

const connectTasks: TasksConnector = function connectTasks<TOutput = unknown>(
  renderFn: Renderer<TasksRenderState<TOutput>, TasksConnectorParams>,
  unmountFn: Unmounter = noop
) {
  checkRendering(renderFn, withUsage());

  return (widgetParams) => {
    const {
      agentId,
      transport,
      task,
      kind,
      stream = true,
      timeout,
      cache,
      analytics,
    } = widgetParams;

    if (!agentId && !transport) {
      throw new Error(
        withUsage(
          'The `agentId` option is required unless a custom `transport` is provided.'
        )
      );
    }

    if (!task && !kind) {
      throw new Error(
        withUsage('Either the `task` or `kind` option is required.')
      );
    }

    let runner: TaskRunner | undefined;
    let output: TOutput | undefined;
    let isLoading = false;
    let error: TasksError | undefined;
    let disposed = false;
    let triggerRender: () => void = noop;
    let requestId = 0;
    const inFlight = new Set<AbortController>();

    const createRunner = (instantSearchInstance: InstantSearch): TaskRunner => {
      if (agentId) {
        const [appId, apiKey] = getAppIdAndApiKey(instantSearchInstance.client);

        if (!appId || !apiKey) {
          throw new Error(
            withUsage(
              'Could not extract Algolia credentials from the search client.'
            )
          );
        }

        return createTaskRunner({
          transport: createTaskTransport({
            transport,
            appId,
            apiKey,
            agentId,
            algoliaAgent: getAlgoliaAgent(instantSearchInstance.client),
          }),
          task,
          kind,
          stream,
          cache,
          analytics,
        });
      }

      return createTaskRunner({
        transport: createTaskTransport({ transport }),
        task,
        kind,
        stream,
        cache,
        analytics,
      });
    };

    const abortInFlight = () => {
      inFlight.forEach((controller) => controller.abort());
      inFlight.clear();
    };

    const submit = (
      input: Record<string, unknown>
    ): Promise<TOutput | undefined> => {
      if (disposed) return Promise.resolve(undefined);
      const currentRequestId = (requestId += 1);
      const isStale = () => disposed || currentRequestId !== requestId;
      const controller = new AbortController();
      let timedOut = false;
      const timer =
        timeout === undefined
          ? undefined
          : setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, timeout);
      inFlight.add(controller);
      // The transport only observes the signal once `fetch` starts, so an
      // abort during async request preparation must settle `submit` itself.
      const aborted = new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => {
          reject(new Error('Task request aborted'));
        });
      });
      // Clear the previous output so consumers can show a loading state
      // rather than stale data while the new request is in flight.
      output = undefined;
      error = undefined;
      isLoading = true;
      triggerRender();

      return Promise.resolve()
        .then(() =>
          Promise.race([
            runner!.submit(input, {
              signal: controller.signal,
              onData: stream
                ? (partial) => {
                    if (isStale() || timedOut) return;
                    output = partial as TOutput;
                    triggerRender();
                  }
                : undefined,
            }),
            aborted,
          ])
        )
        .then((next): TOutput | undefined => {
          const result = next as TOutput;
          if (!isStale()) {
            output = result;
          }
          return result;
        })
        .catch((err): TOutput | undefined => {
          if (!isStale()) {
            output = undefined;
            if (timedOut) {
              error = createTimeoutError(timeout!);
            } else {
              error = err instanceof Error ? err : new Error(String(err));
            }
          }
          return undefined;
        })
        .finally(() => {
          clearTimeout(timer);
          inFlight.delete(controller);
          if (isStale()) return;
          isLoading = false;
          triggerRender();
        });
    };

    const abort = () => {
      if (disposed) return;
      // Bump the request id first so the aborted request's rejection is
      // ignored rather than surfaced as an error.
      requestId += 1;
      abortInFlight();
      if (!isLoading) return;
      isLoading = false;
      triggerRender();
    };

    const invalidate = () => {
      if (disposed) return;
      requestId += 1;
      abortInFlight();
      output = undefined;
      error = undefined;
      isLoading = false;
      triggerRender();
    };

    const getWidgetRenderState = (
      renderOptions: InitOptions | RenderOptions
    ): WidgetRenderState<TasksRenderState<TOutput>, TasksConnectorParams> => {
      // Wrappers read the state before `init`, and may `submit` from it.
      if (!runner) {
        runner = createRunner(renderOptions.instantSearchInstance);
      }

      return {
        output,
        isLoading,
        error,
        submit,
        abort,
        invalidate,
        widgetParams,
      };
    };

    return {
      $$type: 'ais.tasks',

      dependsOn: 'none' as const,

      init(initOptions) {
        const { instantSearchInstance } = initOptions;
        const widget = this;

        triggerRender = () => {
          const renderState = getWidgetRenderState(initOptions);
          // Transitions happen outside the index's render cycle. An inner
          // widget (e.g. in `connectPromptSuggestions`) has no `parent` and
          // must not claim the index's `tasks` entry.
          if (widget.parent) {
            storeRenderState({
              renderState: { tasks: renderState },
              instantSearchInstance,
              parent: widget.parent,
            });
            // Without a search, nothing else emits `render` for subscribers
            // such as `useInstantSearch`.
            instantSearchInstance.scheduleRender(false);
          }
          renderFn({ ...renderState, instantSearchInstance }, false);
        };

        renderFn(
          { ...getWidgetRenderState(initOptions), instantSearchInstance },
          true
        );
      },

      render(renderOptions) {
        renderFn(
          {
            ...getWidgetRenderState(renderOptions),
            instantSearchInstance: renderOptions.instantSearchInstance,
          },
          false
        );
      },

      dispose() {
        disposed = true;
        abortInFlight();
        unmountFn();
      },

      getRenderState(
        renderState: IndexRenderState,
        renderOptions: InitOptions | RenderOptions
      ) {
        return {
          ...renderState,
          tasks: getWidgetRenderState(renderOptions),
        };
      },

      getWidgetRenderState,

      shouldRender() {
        return true;
      },
    };
  };
};

export default connectTasks;
