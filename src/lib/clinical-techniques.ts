import { clinicalSources } from './treatment-context';
import seatedBpAsset from '@/assets/seated-bp-consultation.jpg.asset.json';
import posturalAsset from '@/assets/flexylen-postural-bp-standing.png.asset.json';
import cuffAsset from '@/assets/flexylen-cuff-sizing-both-arms.png.asset.json';
import homeAsset from '@/assets/flexylen-abpm-hbpm-diary.png.asset.json';
import pulseAsset from '@/assets/flexylen-pulse-palpation.png.asset.json';
import retinaAsset from '@/assets/flexylen-fundoscopy-examination.png.asset.json';
import oedemaAsset from '@/assets/flexylen-ankle-oedema-examination.png.asset.json';
import fundusAsset from '@/assets/cdc-20475-hypertensive-retinopathy.jpg.asset.json';
import { withBase } from './base-path';
// The scene photographs were hosted by Lovable (the `url` in each .asset.json), which is no longer used,
// so they are not part of the static build. Each .asset.json keeps the image metadata; placing the
// downloaded file at src/assets/clinical-photos/<original_filename> (or the same name as .webp) bundles it automatically.
// Until then, scenes fall back to the bundled public/clinical/*.svg diagram or render without an image.
export interface PhotoAsset { original_filename: string }
const bundledPhotos = import.meta.glob<string>('../assets/clinical-photos/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' });
export function bundledPhoto(asset: PhotoAsset, photos: Record<string, string> = bundledPhotos): string | undefined {
 const dir = '../assets/clinical-photos/';
 // Prefer a compressed .webp copy with the same base name (much lighter for phones and offline packs),
 // then the original file name.
 const webp = asset.original_filename.replace(/\.(png|jpe?g)$/i, '.webp');
 return photos[`${dir}${webp}`] ?? photos[`${dir}${asset.original_filename}`];
}
/** Scenes with an original instructional diagram in public/clinical/<id>.svg. */
export const diagramFallbacks = ['pulse', 'cuff', 'home', 'postural', 'oedema', 'retina'];
export function resolveScene(id: string, asset: PhotoAsset, photos: Record<string, string> = bundledPhotos): { image?: string; kind: 'photo' | 'diagram' } {
 const photo = bundledPhoto(asset, photos);
 if (photo) return { image: photo, kind: 'photo' };
 return diagramFallbacks.includes(id) ? { image: withBase(`clinical/${id}.svg`), kind: 'diagram' } : { kind: 'photo' };
}
export interface TechniqueFindings {
 image?:string; alt:string; attribution:string; sourceUrl:string; caption:string;
 explanation:string; explanationUrl:string; signs:string[]; signsUrl:string;
 escalation:{systolic:number;diastolic:number;findings:string[];sourceUrl:string};
}
export const retinalFindings:TechniqueFindings={
 image:bundledPhoto(fundusAsset),
 alt:'Severe hypertensive retinopathy fundus photograph of the right eye, showing blotchy retinal haemorrhages and pale, sclerotic vessels; CDC PHIL image 20475, 1965.',
 attribution:'CDC Public Health Image Library, image 20475; CDC/Lucille H. Young, 1965',
 sourceUrl:'https://wwwn.cdc.gov/phil/Details.aspx?pid=20475',
 caption:'Historical fundus photograph: the CDC describes blotchy retinal haemorrhages and pale, sclerotic vessels in severe hypertensive retinopathy. This is a real retinal photograph, not an AI-generated image. Not every sign listed below is demonstrated in this image; it is not a standalone diagnostic reference.',
 explanation:'The retina is the light-sensitive layer at the back of the eye. High blood pressure can damage its tiny blood vessels. This may cause small bleeds and blurred vision; severe damage can threaten sight. There may be no early symptoms.',
 explanationUrl:'https://www.mayoclinic.org/diseases-conditions/high-blood-pressure/in-depth/high-blood-pressure/art-20045868',
 signs:['Flame-shaped or dot/blot haemorrhages','Cotton-wool spots','Hard exudates','Arteriolar narrowing / AV crossing changes','Optic-disc swelling'],
 signsUrl:'https://patient.info/doctor/ophthalmology/non-diabetic-retinal-vascular-disease',
 escalation:{systolic:180,diastolic:120,findings:['retinal haemorrhage','papilloedema'],sourceUrl:clinicalSources.nice.url},
};
export interface ClinicalTechnique {id:string;title:string;image?:string;alt:string;caption:string;steps:string[];recommendations:string;source:typeof clinicalSources.nice;kind?:'photo'|'diagram';findings?:TechniqueFindings}
const make=(id:string,title:string,alt:string,caption:string,steps:string[],recommendations:string,asset:PhotoAsset):ClinicalTechnique=>{const {image,kind}=resolveScene(id,asset);return {id,title,...(image?{image}:{}),alt:kind==='photo'?alt:`Original instructional diagram: ${title}`,caption,steps,recommendations,source:clinicalSources.nice,kind};};
export const clinicalTechniques:ClinicalTechnique[]=[
 make('seated','Seated BP: set up a reliable reading','Realistic UK primary-care consulting room: a seated patient with supported back and flat feet rests a cuffed bare upper arm on a table at heart level while a clinician observes; a validated digital BP monitor sits on the table.','Quiet rest, correct cuff and a supported arm make readings comparable. The ~5-minute rest is practical preparation, not a separate NG136 numeric requirement.',['Explain the check and allow quiet rest, commonly about 5 minutes.','Use a validated device and manufacturer-sized cuff on the bare upper arm.','Support back and arm at heart level, feet flat and legs uncrossed.','Avoid talking; repeat and record readings using NG136 clinic sequence.'],'1.1.2–1.1.4; 1.2.2',seatedBpAsset),
 make('pulse','Pulse first: check regularity','Illustrative generated clinical scene: a clinician palpates a seated patient’s radial pulse with fingers on the thumb side of the wrist.','An irregular pulse can make automated BP unreliable.',['Use index/middle fingers, not the thumb, to palpate radial or brachial pulse.','Assess rhythm before measuring BP.','If irregular, use manual direct auscultation over the brachial artery with trained technique.','Assess the rhythm separately; this check alone does not diagnose atrial fibrillation.'],'1.1.2',pulseAsset),
 make('cuff','Both arms and cuff-size errors','Illustrative generated clinical scene: a clinician measures upper-arm circumference with a tape and checks cuff positioning on a seated patient’s bare arm.','Measure both arms initially; repeat a difference >15 mmHg, then use the higher-reading arm if persistent.',['Measure arm circumference and follow manufacturer sizing/index marks.','Align cuff artery marker and lower edge around 2–3 cm above elbow according to device instructions.','Measure both arms; repeat a >15 mmHg difference.','Small cuffs can overestimate; large cuffs can underestimate BP.'],'1.1.4; 1.2.1',cuffAsset),
 make('home','ABPM fitting and paired HBPM','Illustrative generated clinical scene: a clinician fits an upper-arm cuff connected to a waist-worn ambulatory recorder; a home BP monitor and paper diary sit on the table.','ABPM averages waking readings; HBPM uses paired morning and evening readings.',['Explain fitting, correct cuff, inflation and keeping the arm still.','Record waking activities, sleep and symptoms in an ABPM diary.','ABPM: at least 2 readings/hour during usual waking hours; average at least 14 readings.','HBPM: 2 seated readings ≥1 minute apart, morning/evening, at least 4 days ideally 7; discard day 1.'],'1.2.6–1.2.8',homeAsset),
 make('postural','Lying-to-standing BP','Illustrative generated clinical scene: the man from the seated BP scene now stands beside a chair with a cuffed arm supported on a raised table; a clinician stands nearby and the monitor and feet remain visible.','NICE minimum: baseline lying (seated if inconvenient), then standing ≥1 minute; fall ≥20 systolic or ≥10 diastolic mmHg.',['Explain and assist a safe stand; do not leave a dizzy person unsupported.','Measure lying baseline; seated is an alternative if lying is inconvenient.','Repeat after standing for at least 1 minute; record symptoms.','A 3-minute repeat may add practical information; it is not the NICE minimum.','Review medicines/causes if the threshold is met. If symptoms persist with a negative seated test, repeat from lying and consider specialist assessment.'],'1.1.5–1.1.8',posturalAsset),
 make('oedema','Ankle oedema: compare and contextualise','Illustrative generated clinical scene: a clinician supports a seated patient’s foot and gently presses the lower shin during an ankle oedema examination; this does not establish diagnostic findings.','Pitting is assessed by touch; skin colour is not a diagnostic rule. Representative tones do not establish diagnostic precision.',['Compare sides, distribution and timing; gently assess pitting.','Ask about breathlessness, unilateral pain and changes in medicines.','Consider CCB-associated swelling but assess other causes; do not add a diuretic reflexively.','Escalate new severe breathlessness or other acute red flags.'],'1.4.36–1.4.37',oedemaAsset),
 {...make('retina','Retina and target-organ damage','Illustrative generated clinical scene: a clinician uses a handheld ophthalmoscope to examine a seated patient’s eye; examination technique only, no retinal findings are shown.','Illustrative teaching only: examination technique, not diagnostic retinal findings or a skin-tone comparison.',['Arrange trained fundal examination and target-organ damage assessment.','Assess urine ACR/haematuria, HbA1c, renal/electrolytes, lipids and ECG.','Severe BP ≥180/120 with retinal haemorrhage or papilloedema needs same-day specialist assessment.','Never diagnose retinal disease from this illustrative examination scene.'],'1.3.3; 1.5.1',retinaAsset),findings:retinalFindings},
];
export const techniqueAssets=clinicalTechniques.flatMap(t=>[t.image,t.findings?.image]).filter((u):u is string=>Boolean(u));
export function techniquesForAction(caseId:string,id:string,category:string){
 if(id==='standing'||id==='a-standing')return ['postural'];
 if(id==='examination')return caseId==='amlodipine-oedema'?['oedema','pulse']:['postural','pulse'];
 if(id==='baseline'||(id==='bloods'&&caseId==='severe-bp'))return ['retina'];
 if(['home','confirm','technique','a-homebp'].includes(id))return ['seated','cuff','home'];
 if(category==='Examine')return caseId==='amlodipine-oedema'?['oedema','pulse']:['seated','cuff','pulse'];
 return [];
}
