'use client';

import { usePathname } from 'next/navigation';

export default function WhatsAppFloat() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '14036189052';

  return (
    <a
      href={`https://wa.me/${whatsappNumber}`}
      className="whatsapp-float whatsapp-float--xmas"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
    >
      <span className="xmas-wa-hat" aria-hidden="true">
        <svg viewBox="0 0 36 30" fill="none">
          <path d="M7 23c1.5-10 8.5-18 18-18.5 4.5-.2 7.5 2.4 8 6 .7 3-1.5 6-3.8 5.2-3-.8-3.8-4.5-7.6-3.7-3.8.8-6 5.4-6.8 11H7Z" fill="#c71111" />
          <rect x="4" y="21" width="21" height="6" rx="3" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
          <circle cx="30" cy="14" r="3.6" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
        </svg>
      </span>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16.04 2.67A13.25 13.25 0 0 0 4.67 22.74L2.8 29.33l6.75-1.77a13.3 13.3 0 0 0 6.48 1.68h.01c7.33 0 13.29-5.96 13.3-13.29a13.2 13.2 0 0 0-3.9-9.4 13.2 13.2 0 0 0-9.4-3.88Zm0 24.34a11.1 11.1 0 0 1-5.65-1.54l-.4-.24-4.01 1.05 1.07-3.91-.26-.41a11.03 11.03 0 1 1 9.25 5.05Zm6.06-8.27c-.33-.17-1.95-.96-2.25-1.07-.3-.11-.52-.17-.74.17-.22.33-.85 1.07-1.04 1.29-.19.22-.39.25-.72.08-.33-.17-1.4-.52-2.67-1.65-.99-.88-1.66-1.96-1.85-2.29-.19-.33-.02-.51.14-.67.15-.15.33-.39.5-.58.16-.2.22-.33.33-.55.11-.22.06-.42-.03-.58-.08-.17-.74-1.79-1.02-2.45-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.58.08-.88.41-.3.33-1.15 1.13-1.15 2.75s1.18 3.19 1.35 3.41c.16.22 2.32 3.54 5.62 4.96.79.34 1.4.54 1.87.69.79.25 1.5.22 2.07.13.63-.09 1.95-.8 2.23-1.57.27-.77.27-1.43.19-1.57-.08-.14-.3-.22-.63-.38Z"
        />
      </svg>
    </a>
  );
}
