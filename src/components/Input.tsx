/**
 * Input Component
 * Reusable input với label và error
 */

'use client';

import { forwardRef } from 'react';
import { cn } from '@/utils/helpers';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            className,
            label,
            error,
            helperText,
            leftIcon,
            rightIcon,
            type = 'text',
            ...props
        },
        ref
    ) => {
        return (
            <div className="w-full">
                {label && (
                    <label className="mb-1.5 block text-sm font-medium text-dark-700">
                        {label}
                    </label>
                )}
                <div className="relative">
                    {leftIcon && (
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400">
                            {leftIcon}
                        </div>
                    )}
                    <input
                        ref={ref}
                        type={type}
                        className={cn(
                            'w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-dark-900 placeholder-dark-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1',
                            error
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                                : 'border-dark-300 focus:border-brand-500 focus:ring-brand-200',
                            leftIcon && 'pl-10',
                            rightIcon && 'pr-10',
                            props.disabled && 'cursor-not-allowed bg-dark-50 opacity-50',
                            className
                        )}
                        {...props}
                    />
                    {rightIcon && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400">
                            {rightIcon}
                        </div>
                    )}
                </div>
                {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
                {helperText && !error && (
                    <p className="mt-1.5 text-xs text-dark-500">{helperText}</p>
                )}
            </div>
        );
    }
);

Input.displayName = 'Input';

/**
 * Textarea Component
 */
interface TextareaProps
    extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, label, error, helperText, ...props }, ref) => {
        return (
            <div className="w-full">
                {label && (
                    <label className="mb-1.5 block text-sm font-medium text-dark-700">
                        {label}
                    </label>
                )}
                <textarea
                    ref={ref}
                    className={cn(
                        'w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-dark-900 placeholder-dark-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1',
                        error
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                            : 'border-dark-300 focus:border-brand-500 focus:ring-brand-200',
                        props.disabled && 'cursor-not-allowed bg-dark-50 opacity-50',
                        className
                    )}
                    {...props}
                />
                {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
                {helperText && !error && (
                    <p className="mt-1.5 text-xs text-dark-500">{helperText}</p>
                )}
            </div>
        );
    }
);

Textarea.displayName = 'Textarea';

export default Input;
