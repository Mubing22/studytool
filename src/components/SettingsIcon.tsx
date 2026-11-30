const paths = {
  close: 'm5 5 14 14M19 5 5 19',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  models: 'M3 6c0-4 16-4 16 0s-16 4-16 0Zm0 0v6c0 3 8 4 12 2M3 12v5c0 2 4 4 9 4m7-9 1 1 2 1v3l-2 1-1 1-2-1-2-1v-3l2-1Z',
  preferences: 'M3 7h9m5 0h4M3 17h4m5 0h9M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm-5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  light: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z',
  dark: 'M21 12.8A9 9 0 0 1 11.2 3a9 9 0 1 0 9.8 9.8Z',
  system: 'M4.5 4h15A1.5 1.5 0 0 1 21 5.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-11A1.5 1.5 0 0 1 4.5 4ZM8.5 21h7',
  down: 'm6 9 6 6 6-6',
  next: 'm9 5 7 7-7 7',
  plus: 'M12 4v16M4 12h16',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  grip: 'M6 8h12M6 12h12M6 16h12',
};

export default function SettingsIcon({ name, size = 16 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
