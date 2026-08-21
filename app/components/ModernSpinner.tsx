'use client';

import React from 'react';

interface ModernSpinnerProps {
    size?: number;
    className?: string;
    color?: string;
}

/**
 * A sleek, modern animated spinner component using SVG and custom CSS keyframes.
 * Designed to fit a premium dark theme.
 */
export function ModernSpinner({
    size = 24,
    className = '',
    color = 'var(--accent, #34d399)',
}: ModernSpinnerProps) {
    return (
        <div
            className={`inline-flex items-center justify-center ${className}`}
            role="status"
            aria-label="Loading"
            style={{ width: size, height: size }}
        >
            <svg
                viewBox="0 0 50 50"
                className="animate-spin"
                style={{
                    width: '100%',
                    height: '100%',
                    animationDuration: '2s',
                }}
            >
                <circle
                    cx="25"
                    cy="25"
                    r="20"
                    fill="none"
                    stroke={color}
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="animate-modern-spinner-dash"
                />
            </svg>
        </div>
    );
}

export default ModernSpinner;
