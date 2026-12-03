// Training rules, not autonomous prescribing. Family origin is self-reported, never image-derived.
export interface TreatmentContext { age:number; familyOrigin:string; blackAfricanCaribbean:boolean; diabetes:boolean; albuminuria?:boolean; diseaseOverride?:boolean; pregnancy?:boolean }
export const clinicalSources = {
 nice: {title:'NICE NG136 · Hypertension in adults: diagnosis and management',url:'https://www.nice.org.uk/guidance/ng136/chapter/recommendations'},
 ckd: {title:'NICE NG203 · Chronic kidney disease: assessment and management',url:'https://www.nice.org.uk/guidance/ng203/chapter/Recommendations'},
 sps: {title:'SPS · ACE inhibitors and angiotensin II receptor blockers monitoring',url:'https://www.sps.nhs.uk/monitorings/ace-inhibitors-and-angiotensin-ii-receptor-blockers-monitoring/'},
 risk: {title:'NICE NG238 · Cardiovascular disease: risk assessment and reduction',url:'https://www.nice.org.uk/guidance/ng238/chapter/Recommendations'},
};
export function stepOne(c:TreatmentContext) {
 if(c.pregnancy||c.diseaseOverride)return {class:'review',drugs:[] as string[],preferred:'Disease-specific review',why:'Pregnancy, cardiovascular disease or heart failure needs its own guidance; the simple step-1 rule cannot safely decide treatment.'};
 if(c.albuminuria)return {class:'ace-arb',drugs:c.blackAfricanCaribbean?['losartan']:['ramipril','losartan'],preferred:c.blackAfricanCaribbean?'Eligible ARB under CKD guidance':'Eligible ACE inhibitor or ARB under CKD guidance',why:'Albuminuric CKD changes the indication: use NG203 renal-protective guidance and renal/potassium monitoring, not age or family origin alone. NG136 1.4.30 favours an ARB when selecting renin–angiotensin treatment for Black African/African-Caribbean family origin; ACE inhibitors are not automatically contraindicated.'};
 if(c.diabetes)return {class:'ace-arb',drugs:c.blackAfricanCaribbean?['losartan']:['ramipril','losartan'],preferred:c.blackAfricanCaribbean?'ARB preferred; ACE inhibitor is not automatically contraindicated':'ACE inhibitor or ARB',why:`Type 2 diabetes changes step 1: NG136 1.4.32 offers ACEi/ARB at any age or family origin. ${c.blackAfricanCaribbean?'Recommendation 1.4.30 favours ARB over ACEi for self-reported Black African/African-Caribbean family origin. This is a preference, not a contraindication to ACEi.':'Family origin does not change the diabetes recommendation.'}`};
 if(c.age>=55||c.blackAfricanCaribbean)return {class:'ccb',drugs:['amlodipine'],preferred:'Eligible calcium-channel blocker (CCB)',why:c.age>=55?'At age 55 or over without type 2 diabetes, NG136 1.4.35 offers a CCB regardless of family origin. Disease-specific indications and individual suitability still take priority.':'At age 48 without type 2 diabetes, self-reported Black African/African-Caribbean family origin makes CCB the NG136 1.4.35 step-1 offer. This is a guideline selection factor, not an inferred physiology or a blanket ACEi contraindication.'};
 return {class:'ace-arb',drugs:['ramipril','losartan'],preferred:'Eligible ACE inhibitor or ARB',why:'Under age 55, without type 2 diabetes and not of Black African/African-Caribbean family origin, NG136 1.4.32 offers ACEi/ARB. South Asian or East/Southeast Asian heritage is not a separate categorical drug rule. Use self-reported ethnicity in validated cardiovascular risk assessment where appropriate (NG238), alongside actual metabolic, renal and personal findings; never assume risk from appearance.'};
}
export const contrastContexts:Record<string,TreatmentContext> = {
 'context-black-48':{age:48,familyOrigin:'Black African family origin',blackAfricanCaribbean:true,diabetes:false},
 'context-south-asian-48':{age:48,familyOrigin:'South Asian family origin',blackAfricanCaribbean:false,diabetes:false},
 'context-black-diabetes':{age:48,familyOrigin:'Black African family origin',blackAfricanCaribbean:true,diabetes:true},
 'context-age-58':{age:58,familyOrigin:'East Asian family origin',blackAfricanCaribbean:false,diabetes:false},
 'context-albuminuria':{age:58,familyOrigin:'African-Caribbean family origin',blackAfricanCaribbean:true,diabetes:true,albuminuria:true},
 'context-diabetes-liver':{age:46,familyOrigin:'African-Caribbean family origin',blackAfricanCaribbean:true,diabetes:true},
};
export const isContrastCase=(id:string)=>Object.hasOwn(contrastContexts,id);
