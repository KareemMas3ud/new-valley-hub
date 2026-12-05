import React, { useState } from 'react';

const EMERGENCY_CONTACTS = [
    { name: 'Ambulance', number: '123', icon: '🚑' },
    { name: 'Police', number: '122', icon: '🚓' },
    { name: 'Tourist Police', number: '126', icon: '👮' },
    { name: 'Fire Brigade', number: '180', icon: '🚒' },
];

const SOSButton = () => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="fixed bottom-36 right-4 md:bottom-6 md:left-6 md:right-auto z-50 flex flex-col items-end md:items-start space-y-3">
            {/* Emergency Contact Menu */}
            {isOpen && (
                <div className="flex flex-col space-y-2 mb-2 animate-fade-in-up">
                    {EMERGENCY_CONTACTS.map((contact) => (
                        <a
                            key={contact.name}
                            href={`tel:${contact.number}`}
                            className="flex items-center justify-between px-4 py-3 rounded-lg shadow-lg transition-transform duration-200 w-56 hover:scale-[1.02]"
                            style={{
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--text-primary)',
                                borderLeft: '4px solid var(--terracotta)',
                                borderTop: '1px solid var(--border-color)',
                                borderRight: '1px solid var(--border-color)',
                                borderBottom: '1px solid var(--border-color)',
                                boxShadow: '0 4px 16px var(--shadow-strong)',
                            }}
                        >
                            <div className="flex items-center space-x-2">
                                <span className="text-xl">{contact.icon}</span>
                                <span className="font-bold text-sm">{contact.name}</span>
                            </div>
                            <span className="font-extrabold text-sm" style={{ color: 'var(--terracotta)' }}>
                                {contact.number}
                            </span>
                        </a>
                    ))}
                </div>
            )}

            {/* Main SOS Button */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className={`
                    w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-xl transition-transform duration-300 hover:scale-110
                    ${isOpen ? 'rotate-45' : 'animate-pulse'}
                `}
                style={{
                    backgroundColor: isOpen ? 'var(--text-muted)' : 'var(--terracotta)',
                    color: 'var(--on-terracotta)',
                    boxShadow: isOpen ? 'none' : '0 4px 20px rgba(196, 87, 58, 0.45)',
                }}
                aria-label="SOS Emergency"
                aria-expanded={isOpen}
            >
                {isOpen ? (
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                ) : (
                    <div className="flex flex-col items-center">
                        <span className="text-xl md:text-2xl leading-none">🆘</span>
                        <span className="text-[10px] font-bold text-white uppercase mt-0.5">SOS</span>
                    </div>
                )}
            </button>
        </div>
    );
};

export default SOSButton;
