import { hypertensionCases, drugMonographs, evidenceSources } from "./data";
import foundation from "@/assets/patient-foundation.jpg";
import intermediate from "@/assets/patient-intermediate.jpg";
import advanced from "@/assets/patient-advanced.jpg";
import complex from "@/assets/patient-complex.jpg";
import { monographIllustrationAssets, monographIllustrations } from "./monograph-illustrations";
import maternal from "@/assets/academy-maternal.jpg";
import supply from "@/assets/academy-supply.jpg";
import swallowing from "@/assets/academy-swallowing.jpg";
import { academyResources } from "./academy-resources";
import { formularies } from "./formulary";
import { academyScenarios } from "./academy-cases";
export const patientImages: Record<string, string> = { foundation, intermediate, advanced, complex, ...Object.fromEntries(academyScenarios.map(c=>[c.id,c.image==="maternal"?maternal:c.image==="supply"?supply:c.image==="swallowing"?swallowing:c.age>=75?advanced:c.age<40?foundation:intermediate])) };
export function offlineRegistrationBlocked(host: string, prod: boolean, framed: boolean, disabled: boolean) {
 const h=host.toLowerCase(); const label=h.split(".")[0];
 return !prod || framed || disabled || (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h) && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) || /(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(h);
}
export async function registerOfflineSupport() {
 if (!("serviceWorker" in navigator)) return;
 if (offlineRegistrationBlocked(location.hostname, import.meta.env.PROD, window.self !== window.top, new URLSearchParams(location.search).get("sw")==="off")) {
  const regs=await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter(r=>[r.active,r.waiting,r.installing].some(w=>w && new URL(w.scriptURL).pathname==="/sw.js")).map(r=>r.unregister())); return;
 }
 await navigator.serviceWorker.register("/sw.js");
}
export async function saveOfflinePack(id: string) {
 const c=hypertensionCases.find(c=>c.id===id);
 const cache=await caches.open("flexylen-packs-v1");
 const images=c ? [patientImages[id],...monographIllustrationAssets,maternal,supply,swallowing] : [...new Set(Object.values(patientImages)),...monographIllustrationAssets];
 const brandAssets = ["/brand/flexylen-logo-icon.svg", "/brand/flexylen-logo-icon-dark.svg", "/brand/flexylen-logo-horizontal.svg", "/brand/flexylen-logo-horizontal-dark.svg", "/brand/flexylen-logo-small.svg", "/brand/flexylen-logo-small-dark.svg", "/favicon.svg", "/favicon.png"];
 await cache.addAll([...images.filter((u):u is string=>Boolean(u)), ...brandAssets]);
 const pages=await caches.open("flexylen-pages");
 const paths=["/academy", "/academy/evidence", "/academy/journal-club", "/academy/challenge", "/practicelab", "/practicelab/hypertension", "/monographs", "/library", "/assessment", "/missions", "/passport", "/cpd", ...(c?[c]:hypertensionCases).map(c=>`/practicelab/hypertension/${c.id}`), ...drugMonographs.map(d=>`/monographs/${d.id}`)];
 await Promise.all(paths.map(async path=>{const response=await fetch(path,{credentials:"same-origin"});if(!response.ok)throw new Error("Pack page unavailable");await pages.put(new Request(`${location.origin}${path}`),response);}));
 await cache.put(new Request(`${location.origin}/offline-content/${id}.json`),new Response(JSON.stringify({ cases:c?[c]:hypertensionCases,monographs:drugMonographs,illustrations:monographIllustrations,evidence:evidenceSources,curatedSummaries:academyResources,formulary:formularies,scenarios:academyScenarios }),{headers:{"Content-Type":"application/json"}}));
}
