const paths = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  orders: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  products: 'M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11',
  collections: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  customers: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 010 7M18 15c2.5.8 4 2.8 4 6',
  visitors: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  pages: 'M4 4h16v4H4zM4 11h16v4H4zM4 18h16v2H4z',
  blog: 'M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5',
  photos: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 100-4 2 2 0 000 4zM9 19a2 2 0 100-4 2 2 0 000 4z',
  moved: 'M4 12h14M13 6l6 6-6 6',
  team: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7',
  key: 'M8 19a4 4 0 100-8 4 4 0 000 8zM11 12l8-8M16 7l3 3M13 10l2 2',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  out: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  drag: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5L19 7',
  back: 'M19 12H5M11 6l-6 6 6 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  refresh: 'M20 5v5h-5M4 19v-5h5M19 10a8 8 0 00-14-3M5 14a8 8 0 0014 3',
  phone: 'M8 2h8a1 1 0 011 1v18a1 1 0 01-1 1H8a1 1 0 01-1-1V3a1 1 0 011-1zM11 19h2',
  desktop: 'M3 4h18v12H3zM9 20h6M12 16v4',
  print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z',
  chat: 'M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1z',
  eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  hidden: 'M4 4l16 16M9 5.5A9 9 0 0112 5c4 0 7 2 10 7a18 18 0 01-3 4M6 7c-1.5 1-3 3-4 5 3 5 6 7 10 7a9 9 0 004-1',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
}
export type IconName = keyof typeof paths

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'drag' || name === 'more' ? 2.8 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
