import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Action, ShopView } from '../shared/commerce';
import { act, getState } from './data';

type Result = { state: ShopView; orderId?: string };
type Context = {
  view: ShopView;
  busy: boolean;
  notice?: { message: string; error: boolean };
  dispatch: (action: Action, message?: string, cover?: Blob | null) => Promise<Result | undefined>;
  replace: (fn: () => Promise<ShopView>) => Promise<Result | undefined>;
  show: (message: string, error?: boolean) => void;
};
const context = createContext<Context | null>(null);
export const useShop = () => useContext(context)!;

export function Session({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ShopView>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ message: string; error: boolean }>();
  const count = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const show = useCallback((message: string, error = false) => setNotice({ message, error }), []);
  const load = useCallback(() => {
    setError('');
    void getState()
      .then(setView)
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(undefined), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const run = useCallback(
    (operation: () => Promise<Result>, message?: string) => {
      count.current += 1;
      setBusy(true);
      const job = queue.current.then(async () => {
        try {
          const result = await operation();
          setView(result.state);
          if (message) show(message);
          return result;
        } catch (error) {
          show(error instanceof Error ? error.message : 'Thao tác thất bại.', true);
        } finally {
          if (--count.current === 0) setBusy(false);
        }
      });
      queue.current = job;
      return job;
    },
    [show],
  );
  const dispatch = useCallback((action: Action, message?: string, cover?: Blob | null) => run(() => act(action, cover), message), [run]);
  const replace = useCallback(
    (fn: () => Promise<ShopView>) => run(async () => ({ state: await fn() })),
    [run],
  );
  if (!view)
    return (
      <main className="loading">
        {error ? (
          <>
            <p>{error}</p>
            <button onClick={load}>Thử lại</button>
          </>
        ) : (
          'Đang tải cửa hàng…'
        )}
      </main>
    );
  return (
    <context.Provider value={{ view, busy, dispatch, replace, show, notice }}>
      {children}
      {notice && (
        <div className={`toast ${notice.error ? 'bad' : ''}`} role={notice.error ? 'alert' : 'status'}>
          {notice.message}
        </div>
      )}
    </context.Provider>
  );
}
