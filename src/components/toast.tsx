'use client';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

type ToastFn = (message: string, error?: boolean) => void;
const Ctx = createContext<ToastFn>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; error: boolean; show: boolean }>({ message: '', error: false, show: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback<ToastFn>((message, error = false) => {
    setToast({ message, error, show: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3200);
  }, []);

  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        role="status"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-[100] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-[10px] px-4 py-2.5 text-sm text-paper transition duration-200 ${
          toast.error ? 'bg-red' : 'bg-ink'
        } ${toast.show ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}
      >
        {toast.message}
      </div>
    </Ctx.Provider>
  );
}
