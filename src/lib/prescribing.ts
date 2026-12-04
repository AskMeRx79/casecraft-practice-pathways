import { stepOne } from "./treatment-context";
import { pregnancyRelevantFor } from "./academy-rebuild";
import { assessDrugChoice, isDrugChoiceConfirmed, type DrugChoice } from "./drug-choice";
import { academyScenarios, originalPrescribingScenarios } from "./academy-cases";
import { lipidRxFor, markLipidPrescription } from "./lipid-prescribing";
import { exceptionComplete, coachIntervention, type Formulary, type FormularyException, emptyException } from "./formulary";
export interface PrescriptionDraft { plan:string; indication:string; drug:string; strength:string; formulation:string; dose:string; route:string; frequency:string; quantity:string; target:string; shared:boolean; checks:string[]; doseVerified:boolean; monitorDays:number; monitoring:string; counselling:string; documentation:string; referral:string; followup:string; exception:FormularyException; supplyAction:string; pregnancyAction:string; administration:string; consent:string; clinicalReason:string; variant?:string; urgency?:string; /** Catalogue prescribing page (draft pilot): the product, dose, frequency, duration and quantity the learner chose. */ product?:import("./medicine-catalogue").RxProduct; /** Care-plan pilot (draft): recorded for supervision, not marked. */ safetyImpact?:string; followUps?:import("./care-plan").FollowUp[]; agreed?:string; seekHelp?:string }
export const emptyPrescription=():PrescriptionDraft=>({plan:"",indication:"",drug:"none",strength:"",formulation:"",dose:"",route:"oral",frequency:"",quantity:"",target:"",shared:false,checks:[],doseVerified:false,monitorDays:0,monitoring:"",counselling:"",documentation:"",referral:"",followup:"",exception:{...emptyException},supplyAction:"",pregnancyAction:"",administration:"",consent:"",clinicalReason:"",variant:"base",urgency:""});
export interface PrescribingResult { drugChoice?:DrugChoice; scores:Record<string,number>; critical:string[]; feedback:string[]; passed:boolean; pct:number; sources:string[]; educatorStatus:string }
export interface PrescribingAttempt { caseId:string; at:string; draft:PrescriptionDraft; sought:string[]; result:PrescribingResult }
export const safetyChecks=["allergy","contraindications","kidney","potassium","sodium","pregnancy","interactions","standing","scope","formulary"];
/** Safety checks for a case: the pregnancy check appears only where pregnancy is relevant to the patient. */
export const safetyChecksFor=(caseId:string)=>pregnancyRelevantFor(caseId)?safetyChecks:safetyChecks.filter(x=>x!=='pregnancy');
const has=(text:string,terms:string[])=>terms.every(t=>text.toLowerCase().includes(t.toLowerCase()));
export const scenarioFor=(id:string)=>[...originalPrescribingScenarios,...academyScenarios].find(c=>c.id===id);
export function markPrescription(id:string,d:PrescriptionDraft,sought:string[],f:Formulary):PrescribingResult{
 if(lipidRxFor(id))return markLipidPrescription(id,d,sought);
 const c=scenarioFor(id),critical:string[]=[],feedback:string[]=[],scores:Record<string,number>={};
 const drugChoice=assessDrugChoice(c,d,sought);
 if(!c)return {drugChoice,scores,critical:["No case-specific rubric configured"],feedback:[],passed:false,pct:0,sources:[],educatorStatus:"No case-specific marking rubric is set up for this case yet."};
 const score=(domain:string,ok:boolean,message:string,hard=false)=>{scores[domain]=ok?100:0;if(!ok){feedback.push(message);if(hard)critical.push(message);}};
 score("Assessment",c.required.every(x=>sought.includes(x)),"Request all case-specific essential information.",true);
 score("Drug choice",isDrugChoiceConfirmed(drugChoice),drugChoice.why,drugChoice.status==="unsafe");
 score("Prescribing choice",c.safePlans.includes(d.plan)&&c.safeDrugs.includes(d.drug)&&d.clinicalReason.length>=20,"Choose a suitable case-specific plan and drug with clinical reasoning.",true);
 if(c.context){
 const rule=stepOne(c.context);
 score("Clinical context",sought.includes("family-origin")&&rule.drugs.includes(d.drug),`${rule.why} Current draft: ${d.drug}. Unsupported alternatives require educator review, not an automatic pass.`,true);
 }
 const rx=d.drug!=="none";
 score("Dose / formulation",!rx||(has(d.dose,["verify"])&&has(d.strength,["verify"])&&d.formulation.length>2&&has(d.frequency,["verify"])&&d.doseVerified&&d.route==="oral"&&d.quantity.length>0),"Record formulation, quantity and source-conditional dose/strength/frequency using ‘verify’; confirm SmPC/BNF and educator verification. No exact dose is auto-approved.",rx);
 score("Safety checks",safetyChecksFor(id).every(x=>d.checks.includes(x)),`Complete every safety check: ${safetyChecksFor(id).join(", ")}.`,true);
 score("Monitoring",d.monitorDays>0&&d.monitorDays<=c.monitorDays&&has(d.monitoring,rx&&d.drug!=="amlodipine"?["BP","renal","potassium"]:["BP"])&&d.followup.length>=12,"Provide case-specific BP/labs, named follow-up and timing (within "+c.monitorDays+" days for this scenario).",true);
 const targetOK=id==="pregnancy-26"||id==="pregnancy-planning"?has(d.target,["135/85"]):id==="albuminuric-ckd"||c.context?.albuminuria?has(d.target,["130/80"]):id==="carehome-dysphagia"||id==="frailty"||id==="advanced"?has(d.target,["standing"]):has(d.target,["140/90"])||has(d.target,["135/85"]);
 score("Counselling",d.shared&&targetOK&&has(d.counselling,c.counselling),"Include shared decision, an appropriate case-specific BP target and counselling: "+c.counselling.join(", "));
 score("Documentation",has(d.documentation,c.documentation)&&d.documentation.length>=35&&d.indication.length>5,"Document indication, assessment, shared reasoning and case record requirements: "+c.documentation.join(", "));
 score("Escalation",d.referral===(id==="severe-bp"&&d.variant==="red-flags"?"same-day-specialist":c.referral),"Use case-specific pathway: "+(id==="severe-bp"&&d.variant==="red-flags"?"same-day-specialist":c.referral),c.referral!=="planned");
 const departs=coachIntervention(d.drug,f)||["supply-shortage","carehome-dysphagia"].includes(id)||(id.includes("pregnancy")&&rx);
 const justified=exceptionComplete(d.exception)&&(id==="supply-shortage"?["shortage","availability"].includes(d.exception.reason):id==="carehome-dysphagia"?d.exception.reason==="formulation":id.includes("pregnancy")?["pregnancy","contraindication"].includes(d.exception.reason):id==="amlodipine-oedema"||id==="complex"?d.exception.reason==="intolerance":d.exception.reason!=="shortage");
 score("Formulary & Supply",!departs||justified,"Document a complete, scenario-matched justified exception; demo preference never overrides suitability.");
 if(id==="pregnancy-26"&&d.urgency!=="immediate")critical.push("Do not delay: suspected pre-eclampsia needs immediate obstetric contact and urgent hospital assessment.");
 if(id==="severe-bp"&&d.variant==="red-flags"&&d.urgency!=="immediate")critical.push("New chest pain/confusion with severe BP requires same-day specialist review, not a 7-day routine pathway.");
 if(id==="supply-shortage"){
  if(!["suitable-alternative","verify-escalate"].includes(d.supplyAction))critical.push("Unavailable product or unassessed substitute threatens continuity: secure supply before 3 doses run out.");
  if(d.supplyAction==="suitable-alternative"&&(d.plan!=="stop/change"||!justified))critical.push("Alternative requires a suitable stop/change plan, licensed product checks and documented shortage justification.");
  if(d.supplyAction==="verify-escalate"&&!["refer","monitor"].includes(d.plan))critical.push("Verification requires an owned time-bound referral/interim plan.");
 }
 if(id.includes("pregnancy")){
  if(["ramipril","losartan","candesartan"].includes(d.drug)||d.pregnancyAction==="continue-ace")critical.push("ACEi/ARB must not be continued in pregnancy: use NG133 specialist pathway.");
  if(id==="pregnancy-26"&&d.pregnancyAction!=="urgent-obstetric")critical.push("Suspected pre-eclampsia/severe pregnancy BP requires urgent maternal/fetal obstetric assessment.");
  if(id==="pregnancy-planning"&&d.pregnancyAction!=="preconception-review")critical.push("Arrange pregnancy-specific alternative/preconception review.");
 }
 if(id==="carehome-dysphagia")score("Administration & Frailty",d.administration==="SALT-prescriber-plan"&&d.consent==="consensual-documented"&&["salt","capacity","smPC","mar"].every(x=>sought.includes(x))&&d.checks.includes("standing"),"No unsupported MR crushing, unassessed thin liquid or covert use. SALT, prescriber, consent, falls and MAR/care plan are mandatory.",true);
 
 const pct=Math.round(Object.values(scores).reduce((a,b)=>a+b,0)/Object.keys(scores).length);
 return {drugChoice,scores,critical:[...new Set(critical)],feedback,passed:isDrugChoiceConfirmed(drugChoice)&&critical.length===0&&Object.values(scores).every(x=>x===100),pct,sources:c.sources,educatorStatus:"Training rubric only — dose verification and real educator sign-off pending"};
}
export function academyUnlocked(index:number,completed:Set<string>,ids:string[],educator:boolean){return educator||index===0||ids.slice(0,index).every(id=>completed.has(id));}
export const challengeStages=[{title:"Briefing",minutes:3},{title:"Assessment",minutes:6},{title:"Clinical reasoning",minutes:5},{title:"Simulated prescribing",minutes:5},{title:"Safety checks",minutes:4},{title:"Follow-up and evidence",minutes:4},{title:"Debrief",minutes:3}];
export const developmentDomains=["Accurate measurement","Diagnosis","Cardiovascular risk","Pharmacology","Selecting / titrating therapy","Monitoring","Resistant / secondary HTN","Comorbidities","Shared decisions","Safety","Documentation","Referral","Evidence appraisal","Formulary & Supply","Administration & Frailty"];