// Records the inventory team made while testing that no name rule can tell from a
// real site: invented people ("Eric Dunn", "Charles Condesdf", addresses such as
// Albania, Chad, Cayman Islands) and invented media companies ("Nova Billboard",
// all at "Malaysia", all "Spectacular"). Found 30 Nov 2026; Rif: "hide the test records".
// Exact reference ids, checked one by one: real sites sit between them (11942 is real).
// Same list in skills/inventory-hygiene/scripts/scan.py (reads this file).
export const TEST_REFERENCES: ReadonlySet<string> = new Set([
  'MYS-HEL-C-00000-11907',
  'MYS-HEL-C-00000-11922',
  'MYS-ROD-C-00000-11909',
  'MYS-ROD-C-00000-11924',
  'MYS-ROD-C-00000-12025',
  'MYS-ROD-C-00000-12051',
  'MYS-ROD-C-00000-12052',
  'MYS-ROD-C-00000-12053',
  'MYS-JUM-C-00000-11910',
  'MYS-JUM-C-00000-11918',
  'MYS-JUM-C-00000-11919',
  'MYS-JUM-C-00000-11931',
  'MYS-ICA-C-00000-11925',
  'MYS-ICA-C-00000-12023',
  'MYS-SAN-C-00000-11928',
  'MYS-SAN-C-00000-11929',
  'MYS-SAN-C-00000-11934',
  'MYS-OUT-D-00000-11989',
  'MYS-OUT-D-00000-11990',
  'MYS-OUT-D-00000-12007',
  'MYS-OUT-D-00000-12016',
])
/** The same, where the middle of the reference varies: the numbers of the invented companies and people. */
export const TEST_NUMBERS: ReadonlySet<number> = new Set([
  12356, 12357, 15547, 15995, 16134,
  15983, 15984, 15985, 15986, 15987, 15988, 15989, 15990, 15991, 15996, 15997, 16000, 16001, 16002, 16003, 16004, 16005,
  12098, 20263,
])
export const isTestReference = (ref: string | null | undefined): boolean => {
  if (!ref) return false
  if (TEST_REFERENCES.has(ref)) return true
  const m = /^MYS-OUT-[A-Z]+-00000-(\d+)$/.exec(ref)
  return !!m && TEST_NUMBERS.has(Number(m[1]))
}
