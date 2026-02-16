
import React, { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { ToastType, ToastMessage, ToastContextType } from '../types';

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, title: string, description?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, title, description }]);
    
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      {/* Toast Portal - Top Right */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`
              pointer-events-auto p-4 rounded-xl shadow-2xl border w-80 
              transition-all duration-300 transform translate-y-0 
              animate-in fade-in slide-in-from-right-8 slide-out-to-right-8
              flex items-start gap-3 backdrop-blur-md
              ${toast.type === 'success' ? 'bg-success/10 border-success/30 text-success' : ''}
              ${toast.type === 'error' ? 'bg-error/10 border-error/30 text-error' : ''}
              ${toast.type === 'warning' ? 'bg-warning/10 border-warning/30 text-warning' : ''}
              ${toast.type === 'info' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-background-elevated/90 border-border'}
            `}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5" />}
              {toast.type === 'info' && <Info className="w-5 h-5" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm leading-tight">{toast.title}</div>
              {toast.description && <div className="text-xs mt-1 opacity-80 leading-relaxed font-medium">{toast.description}</div>}
            </div>
            <button 
              onClick={() => removeToast(toast.id)}
              className="shrink-0 p-1 hover:bg-black/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
