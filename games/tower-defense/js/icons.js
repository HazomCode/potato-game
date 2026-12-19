const lines = {
  wave: '<path d="m2 10 10-7 10 7M2 16l10-7 10 7M2 22l10-7 10 7"/>',
  shield: '<path fill="currentColor" d="m12 2 9 3v6q-1 7-9 11-8-4-9-11V5Z"/><path d="m8 11 3 3 5-6" stroke="#15212c"/>',
  medal: '<path d="m4 2 5 8m0-8 4 6 3-6h5l-5 9M4 2h5"/><circle cx="12" cy="15" r="7"/><path fill="currentColor" stroke="none" d="m12 10 1.4 3 3.5.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.5-.5Z"/>',
  coin: '<ellipse cx="12" cy="6" rx="9" ry="4" fill="currentColor"/><path d="M3 7v10c0 6 18 6 18 0V7M3 12c0 5 18 5 18 0"/>',
  pause: '<path stroke-width="5" stroke-linecap="butt" d="M8 4v16m8-16v16"/>',
  play: '<path fill="currentColor" d="M6 3v18l14-9Z"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6"/>',
  settings: '<circle cx="12" cy="12" r="3.5"/><path d="m10 2-.5 2.5-2 .9L5 4 2 9l2 2v2l-2 2 3 5 2.5-1.4 2 .9L10 22h4l.5-2.5 2-.9L19 20l3-5-2-2v-2l2-2-3-5-2.5 1.4-2-.9L14 2Z"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M1 12h5m12 0h5M12 1v5m0 12v5"/>',
  book: '<path d="M12 6q-5-3-10-2v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15"/>',
  map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3Zm7-3v17m6-14v17"/>',
  bolt: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  meteor: '<path fill="currentColor" stroke-width="1" d="m12 1 2 3v5l8 5v2l-8-2v5l3 2v2l-5-1-5 1v-2l3-2v-5l-8 2v-2l8-5V4Z"/>',
  freeze: '<path d="M8 7Q2 12 8 17m8-10q6 5 0 10M5 4q-8 8 0 16M19 4q8 8 0 16"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  overdrive: '<path stroke-width="3" d="m4 13 8-8 8 8M4 20l8-8 8 8"/>',
  move: '<path d="M2 12h20M12 2v20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>'
};

export function icon(key) {
  return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + lines[key] + '</svg>';
}

export function picture(i) {
  return '<i class="sprite" aria-hidden="true" style="background-position:' + (i % 4) * 100 / 3 +
    '% ' + Math.floor(i / 4) * 20 + '%"></i>';
}
