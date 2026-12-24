import type { Session } from './types';
export function serializeSessionStore(store: {
  get: () => Promise<Session | null>;
  set: (session: Session) => Promise<void>;
  clear: () => Promise<void>;
}) {
  let pending: Promise<unknown> = Promise.resolve();
  function run<T>(action: () => Promise<T>): Promise<T> {
    const task = pending.then(action);
    pending = task.catch(() => undefined);
    return task;
  }
  return {
    get: () => run(store.get),
    set: (session: Session) => run(() => store.set(session)),
    clear: () => run(store.clear),
  };
}
