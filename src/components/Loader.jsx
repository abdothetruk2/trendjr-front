import React, { useEffect, useState } from 'react';
import './Loader.css';

export default function Loader({ done = false }) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        if (done) {
            const timer = setTimeout(() => setVisible(false), 550);
            return () => clearTimeout(timer);
        }
    }, [done]);

    if (!visible) return null;

    return (
        <div
            className={`trend-loader-wrapper ${done ? 'trend-loader-done' : ''}`}
            role="status"
            aria-label="Wird geladen"
        >
            <div className="trend-ambient-glow" />

            <div className="trend-logo-circle">
                {/* Animated Outer Rings */}
                <div className="trend-spinner-ring" />
                <div className="trend-spinner-ring-reverse" />

                {/* Floating Hearts */}
                <div className="trend-hearts" aria-hidden="true">
                    <span className="trend-heart">♡</span>
                    <span className="trend-heart">♡</span>
                    <span className="trend-heart">♡</span>
                </div>

                {/* Top Visual Icons (Star Leaf & Shopping Bag) */}
                <div className="trend-top-graphics">
                    <svg className="trend-star-leaf-svg" viewBox="0 0 120 100" fill="none">
                        <path
                            d="M20 75 C25 35, 65 15, 85 10 C75 40, 55 55, 20 75 Z"
                            fill="url(#trendPurpleGrad)"
                        />
                        <path
                            d="M25 80 C45 55, 75 60, 80 90 C60 75, 45 75, 25 80 Z"
                            fill="url(#trendPurpleGrad)"
                        />
                        <path
                            d="M85 20 C90 45, 100 50, 115 52 C98 58, 90 68, 85 88 C88 65, 80 55, 68 52 C80 48, 85 38, 85 20 Z"
                            fill="url(#trendGreenGrad)"
                        />
                        <defs>
                            <linearGradient id="trendPurpleGrad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#a600ff" />
                                <stop offset="100%" stopColor="#4b0082" />
                            </linearGradient>
                            <linearGradient id="trendGreenGrad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#80ff00" />
                                <stop offset="100%" stopColor="#2e8b00" />
                            </linearGradient>
                        </defs>
                    </svg>

                    <svg className="trend-shopping-bag" viewBox="0 0 100 100" fill="none">
                        <path
                            d="M32 32 C32 14, 68 14, 68 32"
                            stroke="#4b0082"
                            strokeWidth="6"
                            strokeLinecap="round"
                        />
                        <polygon points="18,32 82,32 90,90 10,90" fill="url(#trendBagGrad)" />
                        <path
                            d="M50 45 L56 58 L70 62 L56 67 L50 80 L44 67 L30 62 L44 58 Z"
                            fill="#ffffff"
                        />
                        <path
                            d="M50 45 L56 58 L70 62 L56 67 L50 80 Z"
                            fill="#66dd00"
                        />
                        <defs>
                            <linearGradient id="trendBagGrad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#9900e6" />
                                <stop offset="100%" stopColor="#3d0066" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>

                {/* Brand Name & German Translations */}
                <div className="trend-brand-title">trend gr</div>
                <div className="trend-pill-banner">Die neuesten tollen Produkte</div>
                <div className="trend-sub-text">— Alles, was Sie brauchen, an einem Ort —</div>

                {/* Speeding Shopping Cart */}
                <div className="trend-cart-track">
                    <svg className="trend-cart-icon" viewBox="0 0 90 60" fill="none">
                        <line x1="2" y1="22" x2="26" y2="22" stroke="#7c00ba" strokeWidth="4" strokeLinecap="round" />
                        <line x1="8" y1="32" x2="28" y2="32" stroke="#7c00ba" strokeWidth="4" strokeLinecap="round" />
                        <line x1="0" y1="42" x2="25" y2="42" stroke="#7c00ba" strokeWidth="4" strokeLinecap="round" />
                        <path
                            d="M30 12 H40 L46 42 H76 L82 20 H43"
                            stroke="#4b0082"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <line x1="55" y1="20" x2="53" y2="42" stroke="#4b0082" strokeWidth="3" />
                        <line x1="67" y1="20" x2="65" y2="42" stroke="#4b0082" strokeWidth="3" />
                        <line x1="45" y1="31" x2="79" y2="31" stroke="#4b0082" strokeWidth="3" />
                        <circle cx="50" cy="52" r="5" fill="#4b0082" />
                        <circle cx="71" cy="52" r="5" fill="#4b0082" />
                    </svg>
                </div>

                <div className="trend-green-wave" />
                <div className="trend-loading-status">Wird geladen...</div>
            </div>
        </div>
    );
}