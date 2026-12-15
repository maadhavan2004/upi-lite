// src/components/UpiBrandIcons.tsx

export const GooglePayIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M19.5 12.23c0-.75-.07-1.47-.19-2.16H12v4.09h4.22c-.18.98-.74 1.81-1.57 2.37v1.97h2.54c1.48-1.37 2.31-3.38 2.31-6.27z"
      fill="#4285F4"
    />
    <path
      d="M12 20c2.16 0 3.97-.72 5.29-1.94l-2.54-1.97c-.72.48-1.63.77-2.75.77-2.11 0-3.9-1.42-4.54-3.34H4.8v2.04C6.14 18.2 8.87 20 12 20z"
      fill="#34A853"
    />
    <path
      d="M7.46 13.52c-.16-.48-.25-.99-.25-1.52s.09-1.04.25-1.52V8.44H4.8A7.994 7.994 0 004 12c0 1.29.31 2.51.8 3.56l2.66-2.04z"
      fill="#FBBC05"
    />
    <path
      d="M12 7.14c1.17 0 2.23.4 3.06 1.19l2.29-2.29C15.96 4.74 14.15 4 12 4 8.87 4 6.14 5.8 4.8 8.44l2.66 2.04c.64-1.92 2.43-3.34 4.54-3.34z"
      fill="#EA4335"
    />
  </svg>
);

export const PhonePeIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="6" fill="#5F259F" />
    <path
      d="M14.5 7.5H11c-1.38 0-2.5 1.12-2.5 2.5v7h2.5v-3.2h2.5c1.93 0 3.5-1.57 3.5-3.15 0-1.74-1.57-3.15-2.5-3.15zm-.5 4.3h-2v-2.3h2c.69 0 1.25.56 1.25 1.15s-.56 1.15-1.25 1.15z"
      fill="white"
    />
  </svg>
);

export const PaytmIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="6" fill="#002E6E" />
    <path
      d="M5 14.5V9.5h3.5c1.1 0 2 .9 2 2v1c0 1.1-.9 2-2 2H5zm2-1.5h1.5c.3 0 .5-.2.5-.5v-1c0-.3-.2-.5-.5-.5H7v2zm5-3.5h5v1.5h-1.8v4h-1.5v-4H12V9.5zm5.5 0h1.8l1.2 3.2 1.2-3.2h1.8l-2.1 5.5h-1.8l-2.1-5.5z"
      fill="#00BAF2"
    />
  </svg>
);

export const BhimIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="6" fill="#00843D" />
    <path d="M7 6h6a3 3 0 013 3 3 3 0 01-3 3H7V6z" fill="#F47920" />
    <path d="M7 12h7a3 3 0 013 3 3 3 0 01-3 3H7v-6z" fill="#00843D" />
    <path d="M10 9h2.5a1 1 0 011 1 1 1 0 01-1 1H10V9z" fill="white" />
    <path d="M10 14h3a1 1 0 011 1 1 1 0 01-1 1H10v-2z" fill="white" />
  </svg>
);
