'use client';

import { Phone } from 'lucide-react';

export default function FloatingContact() {
    const contacts = [
        {
            icon: (
                <svg className="w-7 h-7" viewBox="0 0 48 48" fill="currentColor">
                    <path d="M24 4C12.954 4 4 12.954 4 24s8.954 20 20 20 20-8.954 20-20S35.046 4 24 4zm9.818 14.644l-4.014 13.04c-.178.593-.773.89-1.366.712-.197-.06-.373-.17-.504-.32l-4.39-4.938-2.615 2.445c-.396.37-1.016.35-1.386-.046-.172-.185-.268-.43-.268-.684v-4.09l9.478-10.06c.172-.182.172-.47 0-.652-.173-.182-.453-.182-.626 0l-11.713 9.81-4.38-1.462c-.547-.183-.843-.776-.66-1.323.106-.317.367-.56.69-.647l19.37-6.454c.574-.19 1.195.116 1.386.69.062.186.062.388 0 .574z" />
                </svg>
            ),
            label: 'Zalo',
            href: 'https://zalo.me/0868339999',
            color: 'bg-[#0068ff]',
            showText: false,
        },
        {
            icon: (
                <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.908 1.438 5.504 3.688 7.193V22l3.405-1.868c.91.252 1.875.388 2.907.388 5.523 0 10-4.145 10-9.243C22 6.145 17.523 2 12 2zm1.062 12.434l-2.545-2.718-4.97 2.718 5.467-5.804 2.609 2.718 4.906-2.718-5.467 5.804z" />
                </svg>
            ),
            label: 'Messenger',
            href: 'https://m.me/yourpage',
            color: 'bg-[#0084ff]',
            showText: false,
        },
        {
            icon: <Phone className="w-6 h-6" />,
            label: '0868 33 9999',
            href: 'tel:+84868339999',
            color: 'bg-[#e8601c]',
            showText: true,
        },
    ];

    return (
        <>
            {/* CSS Animation */}
            <style jsx global>{`
        @keyframes shake {
          0%, 100% { transform: rotate(0deg); }
          10% { transform: rotate(-10deg); }
          20% { transform: rotate(10deg); }
          30% { transform: rotate(-10deg); }
          40% { transform: rotate(10deg); }
          50% { transform: rotate(0deg); }
        }
        
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(1.5); opacity: 0; }
        }
        
        .contact-btn {
          animation: shake 2s ease-in-out infinite;
        }
        
        .contact-btn:hover {
          animation: none;
        }
        
        .pulse-ring {
          animation: pulse-ring 1.5s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite;
        }
      `}</style>

            <div className="fixed left-0 top-[70%] -translate-y-1/2 z-50 flex flex-col gap-3 pl-4">
                {contacts.map((contact, index) => (
                    <a
                        key={index}
                        href={contact.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative flex items-center"
                        aria-label={contact.label}
                    >
                        {/* Pulse ring effect */}
                        <span className={`absolute inset-0 rounded-full ${contact.color} pulse-ring`}></span>

                        {/* Main button */}
                        <span
                            className={`contact-btn ${contact.color} text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg relative z-10 transition-transform hover:scale-110`}
                        >
                            {contact.icon}
                        </span>

                        {/* Text label that appears on hover for phone */}
                        {contact.showText && (
                            <span className="ml-0 overflow-hidden whitespace-nowrap bg-[#e8601c] text-white font-semibold py-2 px-0 rounded-r-full text-sm max-w-0 group-hover:max-w-[150px] group-hover:px-4 group-hover:ml-[-10px] transition-all duration-300 z-0">
                                {contact.label}
                            </span>
                        )}
                    </a>
                ))}
            </div>
        </>
    );
}
