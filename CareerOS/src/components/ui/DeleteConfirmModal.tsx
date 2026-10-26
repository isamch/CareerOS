import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { Button } from './Button';
interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  loading?: boolean;
}
export function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  loading = false
}: DeleteConfirmModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const isValid = confirmText.toLowerCase() === 'delete';
  const handleConfirm = async () => {
    if (isValid && !loading) {
      setConfirmText('');
      await onConfirm();
    }
  };
  const handleClose = () => {
    if (loading) return;
    setConfirmText('');
    onClose();
  };
  return (
    <AnimatePresence>
      {isOpen &&
      <>
          <motion.div
          initial={{
            opacity: 0
          }}
          animate={{
            opacity: 1
          }}
          exit={{
            opacity: 0
          }}
          onClick={handleClose}
          className="fixed inset-0 z-[300] bg-background/80 backdrop-blur-sm" />
        
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
            initial={{
              opacity: 0,
              scale: 0.95,
              y: 20
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0
            }}
            exit={{
              opacity: 0,
              scale: 0.95,
              y: 20
            }}
            transition={{
              type: 'spring',
              duration: 0.5,
              bounce: 0
            }}
            className="w-full max-w-md bg-card border border-border rounded-xl shadow-lg pointer-events-auto">
            
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-destructive/10 rounded-full shrink-0">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <h3 className="text-lg font-semibold text-foreground">
                        {title}
                      </h3>
                      <button
                      onClick={handleClose}
                      disabled={loading}
                      className="p-1 rounded-md hover:bg-primary/10 text-muted-foreground disabled:opacity-40">
                      
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      {description}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Type{' '}
                    <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-destructive">
                      delete
                    </span>{' '}
                    to confirm
                  </label>
                  <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  onKeyDown={(e) =>
                  e.key === 'Enter' && isValid && handleConfirm()
                  }
                  placeholder="delete"
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-destructive/50 transition-all"
                  autoFocus />
                
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <Button variant="ghost" onClick={handleClose} disabled={loading}>
                    Cancel
                  </Button>
                  <Button
                  variant="destructive"
                  onClick={handleConfirm}
                  loading={loading}
                  disabled={!isValid || loading}
                  className={!isValid ? 'opacity-50 cursor-not-allowed' : ''}>
                  
                    {loading ? 'Deleting…' : 'Delete Permanently'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      }
    </AnimatePresence>);

}