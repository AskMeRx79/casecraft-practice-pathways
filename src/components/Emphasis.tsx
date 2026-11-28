import { parseEmphasis } from "@/lib/emphasis";

/** Renders **bold** segments as <strong>; everything else is escaped text. */
export function Emphasis({ text }: { text: string }) {
  return <>{parseEmphasis(text).map((s, i) => (s.bold ? <strong key={i} className="font-extrabold text-navy">{s.text}</strong> : <span key={i}>{s.text}</span>))}</>;
}
