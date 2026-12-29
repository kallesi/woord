import { svg } from "lit";

// Small enamel-style drawings for the four practice tools.
const motifs = [
  svg`<g transform="rotate(-17 23 25)"><rect x="7" y="6" width="31" height="37" rx="7" fill="#42baa6"/><path d="M14 15h13m-13 6h7"/></g>
  <g transform="rotate(12 36 33)"><rect x="21" y="15" width="31" height="36" rx="7" fill="#fffdf3"/><path d="M29 33l5 5 10-12" stroke="#068375" stroke-width="4"/></g>`,
  svg`<g transform="rotate(13 31 30)"><rect x="12" y="8" width="36" height="43" rx="6" fill="#efa647"/></g><g transform="rotate(-10 27 27)"><rect x="8" y="6" width="36" height="43" rx="6" fill="#fffdf3"/><path d="M25 14Q27 24 36 25Q27 27 25 36Q23 27 14 25Q23 24 25 14Z" fill="#ffbf3e"/><path d="M19 42h14"/></g>`,
  svg`<path d="M6 33v-6a22 22 0 0 1 44 0v6h-6v-6a16 16 0 0 0-32 0v6Z" fill="#aba1ff"/><rect x="4" y="27" width="14" height="22" rx="6" fill="#9482e8"/><rect x="38" y="27" width="14" height="22" rx="6" fill="#9482e8"/><path d="M10 33v9m34-9v9" stroke="#fff"/><path d="M23 35v4m5-9v14m5-10v6"/>`,
  svg`<path d="M7 47h38" stroke-dasharray="4 5"/><g transform="rotate(39 30 25)"><path d="M21 7q0-4 4-4h10q4 0 4 4v31l-9 13-9-13Z" fill="#ff8464"/><path d="M21 13h18v6H21ZM21 38h18l-9 13Z" fill="#fff5da"/><path d="M27 47h6l-3 4Z" fill="currentColor"/><path d="M27 23v10" stroke="white"/></g>`,
];
export const practiceArt = (index: number) =>
  svg`<svg class="practice-art" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${motifs[index]}</svg>`;
