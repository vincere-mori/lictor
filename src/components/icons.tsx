const paths = {
  plan: 'M9 6h12M9 12h12M9 18h12M2 6l1.2 1.2L5.6 4.5M2 12l1.2 1.2L5.6 10.5M2 18l1.2 1.2L5.6 16.5',
  chart: 'M4 19v-6m7 6V5m7 14V9',
  settings: 'M4 7h3m4 0h9M4 17h9m4 0h3M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  plus: 'M5 12h14M12 5v14',
  check: 'M4 12l5 5L20 6',
  close: 'M6 6l12 12M6 18 18 6',
  prev: 'm15 6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.5 15.5l5 5',
  calendar: 'M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  repeat: 'm15 2 4 4-4 4M4 11V9a3 3 0 0 1 3-3h12M9 22l-4-4 4-4m11-1v2a3 3 0 0 1-3 3H5',
  later: 'M9 2h6m-3 0v3m6 2 2-2m0 8a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM9 13h6m-3-3v6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 2.83c-1 .4-1 1.17-1 2.17M12 17h.01',
  folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  trash: 'M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  sort: 'M3 6h11M3 12h8M3 18h5M18 5v14m-4-4 4 4 4-4'
}

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
