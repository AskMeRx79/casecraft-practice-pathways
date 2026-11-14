export interface Formulary { id:string; name:string; region:string; status:"demo"|"not_configured"|"not_verified"; version:string; checked:string; url?:string; preferred:string[] }
export const formularies:Formulary[] = [
 {id:"demo",name:"Example ICB — DEMO only",region:"North West",status:"demo",version:"Illustrative v1",checked:"2026-11-14",preferred:["amlodipine","ramipril","indapamide"]},
 {id:"unconfigured",name:"My ICB — not configured",region:"User selected",status:"not_configured",version:"None",checked:"Not verified",preferred:[]},
 {id:"unverified",name:"Imported local policy — not verified",region:"User selected",status:"not_verified",version:"Pending verification",checked:"Not verified",preferred:[]}
];
export const formularyPrecedence = ["Immediate safety","Current patient suitability","Verified supply availability","Current clinical guideline","Local formulary preference"];
export function getFormulary(id?:string){return formularies.find(f=>f.id===id)??formularies[0];}
export function coachIntervention(drug:string,f:Formulary){return Boolean(drug&&drug!=="none"&&f.preferred.length&&!f.preferred.includes(drug.toLowerCase()));}
export const exceptionReasons = ["allergy","intolerance","contraindication","pregnancy","formulation","adherence","shortage","availability","patient preference","specialist advice"];
export interface FormularyException { reason:string; justification:string; availability:string; riskBenefit:string; discussion:string; monitoring:string; documentation:string }
export const emptyException:FormularyException={reason:"",justification:"",availability:"",riskBenefit:"",discussion:"",monitoring:"",documentation:""};
export function exceptionComplete(e:FormularyException){return exceptionReasons.includes(e.reason)&&[e.justification,e.riskBenefit,e.discussion,e.monitoring,e.documentation].every(v=>v.trim().length>=12)&&(!["shortage","availability"].includes(e.reason)||e.availability.trim().length>=12);}