const paths = {
  sound: 'M3 9h4l5-4v14l-5-4H3Z M16 9a4 4 0 010 6 M18 5a9 9 0 010 14',
  mute: 'M3 9h4l5-4v14l-5-4H3Z M16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  next: 'M9 5l7 7-7 7',
  back: 'M20 12H4l7-7M4 12l7 7',
  close: 'M5 5l14 14m0-14L5 19',
  clipboard: 'M8 5H5v16h14V5h-3 M9 3h6v4H9Z M9 12h6m-6 4h4',
  wheel: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M3 10h18M4 11l5 4 2 6m9-10-5 4-2 6M11 13h2',
  garage: 'M2 21V8l10-5 10 5v13M6 21V10h12v11M6 14h12M6 18h12',
  fly: 'M3 12l7-4V4c0-3 4-3 4 0v4l7 4v3l-7-2v5l2 2v2l-4-1-4 1v-2l2-2v-5l-7 2Z',
  settings:
    'M9 5l.8-2.5h4.4L15 5l2 1 2.7-.4 2 3.6-1.9 2v1.9l1.9 1.8-2 3.6-2.7-.4-2 1-.8 2.4H9.8L9 19l-2-1-2.7.4-2-3.6 1.9-2v-1.9L2.3 9l2-3.6L7 6Z M15.1 12a3.1 3.1 0 11-6.2 0 3.1 3.1 0 016.2 0',
  wallet: 'M20 9V6H5a2 2 0 010-4h13v4M3 4v14a2 2 0 002 2h15v-4m1-6h-5a3 3 0 000 6h5z',
  help: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 115 2c-1 1-2 1-2 3m0 3v.1',
  pause: 'M8 5v14m8-14v14',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 11-8 0 4 4 0 018 0',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zm7-3v17m6-14v17',
  aim: 'M20 12a8 8 0 11-16 0 8 8 0 0116 0M2 12h5m5-10v5m10 5h-5m-5 10v-5',
}
export const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
