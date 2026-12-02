import { describe, expect, it } from "vitest";
import { hypertensionCases, drugMonographs, canCommitDecision } from "@/lib/data";
import { emptyCaseProgress } from "@/lib/store";
import { offlineRegistrationBlocked } from "@/lib/offline";

describe("Hypertension pathway rules", () => {
 it("retains the original four ordered complexity levels",()=>expect(hypertensionCases.slice(0,4).map(c=>c.complexity)).toEqual(["Foundation","Intermediate","Advanced","Complex"]));
 it("keeps each fictional case within 10–15 minutes",()=>{expect(hypertensionCases.every(c=>c.fictional&&c.minutes>=10&&c.minutes<=15)).toBe(true);});
 it("starts the foundation patient at age 48, 154/96, without treatment or known CVD",()=>{const c=hypertensionCases[0];expect(c.patient.age).toBe(48);expect(c.initialFacts.map(f=>f.value)).toEqual(["154/96 mmHg","None","None"]);});
 it("starts the intermediate patient at age 62, 152/94 on ramipril 2.5 mg",()=>{const c=hypertensionCases[1];expect(c.patient.age).toBe(62);expect(c.initialFacts.map(f=>f.value)).toEqual(["152/94 mmHg","Ramipril 2.5 mg once daily"]);});
 it("provides a 7-day diary averaging 128/80 after discarding day one",()=>{const rows=hypertensionCases[1].homeLog??[];expect(rows).toHaveLength(7);const readings=rows.slice(1).flatMap(r=>[...r.am.split(" · "),...r.pm.split(" · ")]).map(r=>r.split("/").map(Number));expect(readings.reduce((s,r)=>s+r[0],0)/readings.length).toBe(128);expect(readings.reduce((s,r)=>s+r[1],0)/readings.length).toBe(80);});
 it("requires actively sought symptoms and standing BP in the advanced case",()=>{const d=hypertensionCases[2].decisions[0];expect(canCommitDecision(d,["symptoms"])).toBe(false);expect(canCommitDecision(d,["symptoms","standing"])).toBe(true);});
 it("blocks fourth-drug decisions before adherence, OTC, renal and additional investigations",()=>{const d=hypertensionCases[3].decisions[1];expect(d.requires).toEqual(["adherence","otc","meds","home","standing","bloods","secondary"]);for(const id of d.requires)expect(canCommitDecision(d,d.requires.filter(x=>x!==id))).toBe(false);expect(canCommitDecision(d,d.requires)).toBe(true);expect(d.options.find(o=>o.id==="b")?.quality).toBe("unsafe");});
 it("does not share revealed information between case progress objects",()=>{const first=emptyCaseProgress(),second=emptyCaseProgress();first.revealed.push("standing");expect(second.revealed).toEqual([]);});
});
describe("Drug reference rules",()=>{
 it("includes the six requested drugs and lercanidipine",()=>expect(drugMonographs.map(d=>d.name)).toEqual(["Ramipril","Amlodipine","Indapamide","Spironolactone","Doxazosin","Bisoprolol","Lercanidipine"]));
 it("lercanidipine: counselling in plain words, the oedema evidence and its interactions",()=>{const d=drugMonographs.find(x=>x.id==="lercanidipine")!;const edu=d.sections.find(x=>x.key==="education")!.points;expect(edu.length).toBeGreaterThanOrEqual(5);for(const x of edu)expect(x.split(/\s+/).length).toBeLessThanOrEqual(28);expect(edu.join(" ")).toMatch(/15 minutes before breakfast/);expect(edu.join(" ")).toMatch(/grapefruit/);expect(d.sources.some(x=>/10\.1016\/j\.clinthera\.2009\.08\.010/.test(x.title))).toBe(true);expect(d.sections.find(x=>x.key==="interactions")!.points.join(" ")).toMatch(/CYP3A4/);expect(d.cases).toEqual(["amlodipine-oedema"]);});
 it("has MISTIME, five discussion questions, mini-cases and offline content for every drug",()=>{for(const d of drugMonographs){expect(d.sections.map(s=>s.letter).join("")).toBe("MISTIME");expect(d.questions).toHaveLength(5);expect(d.offline).toBe(true);expect(d.choices[d.correct]).toBeDefined();}});
 it("links ramipril to case 2 and case 4",()=>expect(drugMonographs[0].cases).toEqual(expect.arrayContaining(["intermediate","complex"])));
 it("keeps the exact ramipril 10 mg / potassium 5.6 mini-case input",()=>{expect(drugMonographs[0].miniCase).toBe("Your patient is taking ramipril 10 mg daily. BP remains elevated and potassium is 5.6 mmol/L. What would you check before changing treatment?");});
});
describe("Offline safety",()=>{
 it("refuses workers in dev, iframes, previews and kill-switch contexts",()=>{expect(offlineRegistrationBlocked("localhost",false,false,false)).toBe(true);expect(offlineRegistrationBlocked("app.example.com",true,true,false)).toBe(true);expect(offlineRegistrationBlocked("id-preview--project.lovable.app",true,false,false)).toBe(true);expect(offlineRegistrationBlocked("preview-2--project.gpt-eng.com",true,false,false)).toBe(true);expect(offlineRegistrationBlocked("app.example.com",true,false,true)).toBe(true);});
 it("allows published domains, even if a custom label resembles a preview",()=>{expect(offlineRegistrationBlocked("flexylen.lovable.app",true,false,false)).toBe(false);expect(offlineRegistrationBlocked("preview-v2--shop.example.com",true,false,false)).toBe(false);expect(offlineRegistrationBlocked("askmerx79.github.io",true,false,false)).toBe(false);});
});