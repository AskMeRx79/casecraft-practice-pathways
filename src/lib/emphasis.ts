// Minimal, safe emphasis syntax for short clinical bullets: **text** becomes bold.
// The parser returns plain text segments; the renderer outputs them as React text nodes,
// so markup in the data is never interpreted as HTML (no dangerouslySetInnerHTML, no markdown library).
export type EmphasisSegment = { text: string; bold: boolean };

/** Split "Offer **atorvastatin 20 mg**" into plain and bold segments. An unpaired ** stays literal. */
export function parseEmphasis(input: string): EmphasisSegment[] {
  const parts = input.split("**");
  // An even number of parts means an odd number of markers: the last one is unpaired.
  const paired = parts.length % 2 === 1 ? parts : [...parts.slice(0, -2), `${parts[parts.length - 2]}**${parts[parts.length - 1]}`];
  return paired.map((text, i) => ({ text, bold: i % 2 === 1 })).filter((s) => s.text !== "");
}

/** Text with the emphasis markers removed (for titles, aria labels and search). */
export const plainText = (input: string) => parseEmphasis(input).map((s) => s.text).join("");
