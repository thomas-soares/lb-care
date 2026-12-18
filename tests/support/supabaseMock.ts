export interface SupabaseResult {
  data: unknown;
  error: unknown;
}

export interface SupabaseCall {
  table: string;
  operation: 'select' | 'insert' | 'update';
  payload?: unknown;
  filters: Array<[string, unknown, unknown?]>;
  terminal?: 'single' | 'maybeSingle';
}

export function createSupabaseMock(
  resolve: (call: SupabaseCall) => SupabaseResult = () => ({
    data: [],
    error: null,
  }),
  rpcResolve: (name: string, args: unknown) => SupabaseResult = () => ({
    data: 'result',
    error: null,
  }),
) {
  const calls: SupabaseCall[] = [];
  const rpcCalls: Array<{ name: string; args: unknown }> = [];
  const from = (table: string) => {
    const call: SupabaseCall = { table, operation: 'select', filters: [] };
    calls.push(call);
    const builder: Record<string, (...args: unknown[]) => unknown> = {};
    const chain = () => builder;
    for (const method of ['select', 'order']) builder[method] = chain;
    for (const method of ['eq', 'gte', 'lt', 'limit']) {
      builder[method] = (...args) => {
        call.filters.push(
          args.length > 1 ? [method, args[0], args[1]] : [method, args[0]],
        );
        return builder;
      };
    }
    builder.insert = (payload) => {
      call.operation = 'insert';
      call.payload = payload;
      return builder;
    };
    builder.update = (payload) => {
      call.operation = 'update';
      call.payload = payload;
      return builder;
    };
    const result = () => resolve(call);
    builder.single = () => {
      call.terminal = 'single';
      return Promise.resolve(result());
    };
    builder.maybeSingle = () => {
      call.terminal = 'maybeSingle';
      return Promise.resolve(result());
    };
    builder.then = (onFulfilled, onRejected) =>
      Promise.resolve(result()).then(
        onFulfilled as ((value: SupabaseResult) => unknown) | undefined,
        onRejected as ((reason: unknown) => unknown) | undefined,
      );
    return builder;
  };
  const rpc = (name: string, args: unknown) => {
    rpcCalls.push({ name, args });
    return Promise.resolve(rpcResolve(name, args));
  };
  const client = {
    from,
    rpc,
    auth: { getUser: async () => ({ data: { user: null }, error: null }) },
  };
  return { client, calls, rpcCalls };
}
