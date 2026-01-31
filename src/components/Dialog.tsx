/**
 * Dialog Component
 * Modal dialog for confirmations and alerts
 */

'use client';

import { X } from 'lucide-react';
import { Button } from './Button';

interface DialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm?: () => void;
    title: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'default';
}

export function Dialog({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = 'Xác nhận',
    cancelText = 'Hủy',
    variant = 'default',
}: DialogProps) {
    if (!isOpen) return null;

    const handleConfirm = () => {
        onConfirm?.();
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Dialog */}
            <div className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                {/* Header */}
                <div className="flex items-start justify-between">
                    <h3 className="text-lg font-semibold text-dark-900">{title}</h3>
                    <button
                        onClick={onClose}
                        className="rounded-lg p-1 hover:bg-dark-100"
                    >
                        <X className="h-5 w-5 text-dark-500" />
                    </button>
                </div>

                {/* Description */}
                {description && (
                    <p className="mt-2 text-sm text-dark-600">{description}</p>
                )}

                {/* Actions */}
                <div className="mt-6 flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                    >
                        {cancelText}
                    </Button>
                    {onConfirm && (
                        <Button
                            onClick={handleConfirm}
                            className={
                                variant === 'danger'
                                    ? 'bg-red-500 hover:bg-red-600'
                                    : ''
                            }
                        >
                            {confirmText}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
