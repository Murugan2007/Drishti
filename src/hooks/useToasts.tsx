export interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = (message: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3600);
  };

  const dismiss = (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id));

  return { toasts, push, dismiss };
}
