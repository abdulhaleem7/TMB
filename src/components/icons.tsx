import type { ComponentProps } from "react";

export function WhatsAppIcon(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.47 15.04L2 22l5.1-1.53A9.93 9.93 0 1 0 12.04 2Zm0 1.8a8.12 8.12 0 1 1-4.2 15.08l-.3-.18-3.02.9.92-2.94-.2-.31A8.12 8.12 0 0 1 12.05 3.8ZM8.5 7.1c-.17 0-.44.06-.67.31-.23.26-.88.86-.88 2.1 0 1.23.9 2.42 1.03 2.6.13.16 1.76 2.8 4.34 3.8 2.14.85 2.58.68 3.05.64.46-.05 1.5-.62 1.7-1.2.22-.6.22-1.1.15-1.2-.06-.11-.23-.18-.48-.3-.26-.13-1.5-.74-1.74-.83-.23-.08-.4-.12-.57.13-.16.25-.65.83-.8 1-.15.16-.3.18-.55.06-.25-.13-1.07-.4-2.03-1.26a7.6 7.6 0 0 1-1.4-1.75c-.15-.25-.02-.39.1-.51.12-.12.26-.3.39-.45.12-.15.16-.25.25-.42.08-.17.04-.32-.02-.44-.07-.13-.56-1.39-.78-1.9-.2-.48-.41-.42-.57-.42l-.51-.01Z" />
    </svg>
  );
}

export function InstagramIcon(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="3.9" />
      <circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
