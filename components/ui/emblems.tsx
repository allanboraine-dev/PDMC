import React from 'react';

export function PdmcEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Northern Cape CoGHSTA PDMC Crest"
    >
      <path
        d="M32 4L56 14V31C56 46.5 45.8 57.6 32 61C18.2 57.6 8 46.5 8 31V14L32 4Z"
        fill="#1E3A8A"
        stroke="#60A5FA"
        strokeWidth="2.5"
      />
      <path
        d="M32 10L50 18V31C50 43.2 42.3 52 32 55C21.7 52 14 43.2 14 31V18L32 10Z"
        fill="#0F172A"
      />
      <path d="M32 18L43 41H21L32 18Z" fill="#F59E0B" />
      <rect x="30.5" y="27" width="3" height="7.5" rx="1" fill="#0F172A" />
      <circle cx="32" cy="37.5" r="1.7" fill="#0F172A" />
      <path d="M18 46H46" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function BoraineTechEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Boraine Tech Emblem"
    >
      <rect x="2" y="2" width="28" height="28" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
      <path d="M9 10H17C19.5 10 21 11.3 21 13.3C21 14.8 20 15.8 18.6 16.2C20.3 16.6 21.5 17.8 21.5 19.6C21.5 21.8 19.8 23 17.2 23H9V10Z" stroke="#F8FAFC" strokeWidth="2" />
      <path d="M13 15.2H16.6M13 19.8H17" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
