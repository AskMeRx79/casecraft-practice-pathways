import ramipril from "@/assets/ace-mechanism.jpg";
import amlodipine from "@/assets/amlodipine-mechanism.jpg";
import indapamide from "@/assets/indapamide-mechanism.jpg";
import spironolactone from "@/assets/spironolactone-mechanism.jpg";
import doxazosin from "@/assets/doxazosin-mechanism.jpg";
import bisoprolol from "@/assets/bisoprolol-mechanism.jpg";

export interface MechanismIllustration {
 src: string;
 alt: string;
 target: string;
 effect: string;
}

export const monographIllustrations: Record<string, MechanismIllustration> = {
 ramipril: {
  src: ramipril,
  alt: "Conceptual 3D ACE enzyme blockade with a blood vessel and kidney, illustrating reduced angiotensin II signalling.",
  target: "Angiotensin-converting enzyme (ACE) · RAAS",
  effect: "ACE inhibition reduces angiotensin II and aldosterone, supporting vasodilation and lower blood pressure.",
 },
 amlodipine: {
  src: amlodipine,
  alt: "3D artery cutaway with a blocked L-type calcium channel in vascular smooth muscle and a wider, relaxed arterial lumen.",
  target: "L-type calcium channels · vascular smooth muscle",
  effect: "Reduced calcium influx relaxes vascular smooth muscle, reducing peripheral resistance.",
 },
 indapamide: {
  src: indapamide,
  alt: "3D kidney and nephron with the distal convoluted tubule highlighted and a blocked sodium–chloride cotransporter inset.",
  target: "Sodium–chloride cotransporter · distal convoluted tubule",
  effect: "Reduced sodium and chloride reabsorption promotes natriuresis; the target is not the loop of Henle.",
 },
 spironolactone: {
  src: spironolactone,
  alt: "3D kidney and collecting-duct principal cell showing blockade of an intracellular mineralocorticoid receptor.",
  target: "Mineralocorticoid receptor · late distal nephron / collecting duct",
  effect: "Aldosterone antagonism reduces sodium retention and potassium excretion. Potassium retention requires safety monitoring; it is not a universally beneficial effect.",
 },
 doxazosin: {
  src: doxazosin,
  alt: "3D relaxed artery and conceptual blocked alpha-1 adrenergic receptor on a vascular smooth muscle membrane.",
  target: "Alpha-1 adrenergic receptors · vascular smooth muscle",
  effect: "Blocking alpha-1-mediated vasoconstriction causes peripheral vasodilation; this is distinct from cardiac beta-1 blockade.",
 },
 bisoprolol: {
  src: bisoprolol,
  alt: "3D heart, blocked cardiac beta-1 adrenergic receptor and kidney inset illustrating reduced cardiac activity and renin release.",
  target: "Beta-1 adrenergic receptors · heart and juxtaglomerular cells",
  effect: "Beta-1 antagonism reduces heart rate and contractility and reduces renal renin release.",
 },
};

export const monographIllustrationAssets = Object.values(monographIllustrations).map(visual => visual.src);