// Card rows stay full whatever the number of cards (Rif: rows of cards never end with one alone).
// The last card takes the empty places of its row. For text boxes and tiles; photo cards use
// photoCols instead, because a photo stretched over two places looks wrong.
// Whole class names only: Tailwind finds them by reading this file.

const SM2 = 'sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2'
const LG_LAST: Record<number, string> = { 2: 'lg:[&>*:last-child]:col-span-2', 3: 'lg:[&>*:last-child]:col-span-3', 4: 'lg:[&>*:last-child]:col-span-4' }
const LG_COLS: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' }

/** Two columns from `sm`, then up to `max` (3 or 4) from `lg`: the count that divides evenly when there is one. */
export function fillRows(n: number, max: 3 | 4 = 4): string {
  if (n <= 1) return ''
  if (n === 2) return 'sm:grid-cols-2'
  const cols = n === 5 && max === 4 ? 5 : n % max === 0 ? max : n % 3 === 0 ? 3 : n < max ? n : max
  const left = n % cols
  return ['sm:grid-cols-2', SM2, LG_COLS[cols], left ? LG_LAST[cols - left + 1] : ''].filter(Boolean).join(' ')
}

/** Photo cards beside a filter column: three to a row only where a card has room for its two buttons. */
export const photoCols = (n: number) => n % 3 === 0 && n % 2 === 1 ? 'md:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-3'
