import { hypertensionCases, drugMonographs, evidenceSources } from "./data";
import { monographIllustrationAssets, monographIllustrations } from "./monograph-illustrations";
import maternal from "@/assets/academy-maternal.jpg";
import supply from "@/assets/academy-supply.jpg";
import swallowing from "@/assets/academy-swallowing.jpg";
import { academyResources } from "./academy-resources";
import { formularies } from "./formulary";
import { inclusivePatientImages, lipidPatientImages } from "./patient-portraits";
import { techniqueAssets, clinicalTechniques } from "./clinical-techniques";
import { academyScenarios } from "./academy-cases";
import { BASE_URL, withBase } from "./base-path";
export const patientImages: Record<string, string> = { ...inclusivePatientImages, ...lipidPatientImages };
export function offlineRegistrationBlocked(host: string, prod: boolean, framed: boolean, disabled: boolean) {
 const h=host.toLowerCase(); const label=h.split(".")[0];
 return !prod || framed || disabled || (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h) && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label))) || /(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(h);
}
export async function registerOfflineSupport() {
 if (!("serviceWorker" in navigator)) return;
 if (offlineRegistrationBlocked(location.hostname, import.meta.env.PROD, window.self !== window.top, new URLSearchParams(location.search).get("sw")==="off")) {
  const regs=await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter(r=>[r.active,r.waiting,r.installing].some(w=>w && new URL(w.scriptURL).pathname===withBase("sw.js"))).map(r=>r.unregister())); return;
 }
 await navigator.serviceWorker.register(withBase("sw.js"), { scope: BASE_URL });
}
export async function saveOfflinePack(id: string) {
 const c=hypertensionCases.find(c=>c.id===id);
 const cache=await caches.open("flexylen-packs-v1");
 const images=c ? [patientImages[id],...monographIllustrationAssets,maternal,supply,swallowing] : [...new Set(Object.values(patientImages)),...monographIllustrationAssets];
 const brandAssets = ["brand/flexylen-logo-icon.svg", "brand/flexylen-logo-icon-dark.svg", "brand/flexylen-logo-horizontal.svg", "brand/flexylen-logo-horizontal-dark.svg", "brand/flexylen-logo-small.svg", "brand/flexylen-logo-small-dark.svg", "favicon.svg", "favicon.png"].map(withBase);
 await cache.addAll([...images.filter((u):u is string=>Boolean(u)), ...brandAssets, ...techniqueAssets]);
 const pages=await caches.open("flexylen-pages");
 const paths=["/learn", "/academy", "/academy/evidence", "/academy/journal-club", "/academy/challenge", "/practicelab", "/practicelab/cardiovascular", "/practicelab/hypertension", "/monographs", "/library", "/assessment", "/missions", "/passport", "/cpd", ...(c?[c]:hypertensionCases).map(c=>`/practicelab/hypertension/${c.id}`), ...drugMonographs.map(d=>`/monographs/${d.id}`)];
 // Static SPA build: every route is served by the same prerendered app shell, so cache it once per route URL.
 const shell=await fetch(BASE_URL,{credentials:"same-origin"});if(!shell.ok)throw new Error("Pack page unavailable");
 await Promise.all(paths.map(path=>pages.put(new Request(`${location.origin}${withBase(path)}`),shell.clone())));
 await cache.put(new Request(`${location.origin}${withBase(`offline-content/${id}.json`)}`),new Response(JSON.stringify({ cases:c?[c]:hypertensionCases,monographs:drugMonographs,illustrations:monographIllustrations,clinicalTechniques,evidence:evidenceSources,curatedSummaries:academyResources,formulary:formularies,scenarios:academyScenarios }),{headers:{"Content-Type":"application/json"}}));
}
