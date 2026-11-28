import { useState } from 'react';
import { AiImageLabel } from "@/components/AiImageLabel";
import { ZoomIn, ZoomOut, ScanEye } from 'lucide-react';
import { clinicalTechniques, type ClinicalTechnique } from '@/lib/clinical-techniques';
import { GlossCard } from './GlossCard';
import { ListenButton } from './ListenButton';
import { narrationText } from '@/lib/voice';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
export function ClinicalTechniqueCard({technique:t}:{technique:ClinicalTechnique}){
 const [open,setOpen]=useState(false),[zoom,setZoom]=useState(false),[imageType,setImageType]=useState<'technique'|'finding'>('technique');
 const f=t.findings;
 const enlarged=imageType==='finding'&&f?{title:'What retinal damage may look like',image:f.image,alt:f.alt,caption:f.caption}:{title:t.title,image:t.image,alt:t.alt,caption:t.caption};
 const enlarge=(type:'technique'|'finding')=>{setImageType(type);setZoom(false);setOpen(true);};
 return <GlossCard color="blue" className="my-3">
  <div className="flex items-center justify-between gap-2"><h3 className="font-bold">{t.title}</h3>{t.image&&<Button variant="ghost" size="icon" aria-label={`Enlarge ${t.title}`} title="Enlarge illustration" onClick={()=>enlarge('technique')}><ScanEye/></Button>}</div>
  {f&&<h4 className="mt-4 font-semibold text-primary">How to examine</h4>}
  <figure>{t.image&&<div className="relative mt-3"><img src={t.image} alt={t.alt} loading="lazy" width={800} height={500} className="aspect-[8/5] w-full rounded-lg object-contain"/>{t.kind!=="diagram"&&<AiImageLabel />}</div>}<figcaption className="mt-3 text-base leading-relaxed">{t.caption}</figcaption></figure>
  <ListenButton clipId={`technique:${t.id}`} text={narrationText(t.title,t.steps)} label="Listen to the steps"/>
  <details className="mt-3 text-base leading-relaxed"><summary className="cursor-pointer font-semibold text-primary">{f?'Examination and assessment steps':'What to look for'}</summary><ol className="ml-5 mt-2 list-decimal space-y-2">{t.steps.map(s=><li key={s}>{s}</li>)}</ol></details>
  <a href={t.source.url} target="_blank" rel="noopener noreferrer" className="mt-3 block text-xs font-semibold text-primary underline">{t.source.title} · {t.recommendations}</a>
  {t.image&&<p className="mt-2 text-xs text-muted-foreground">{t.kind==='photo'?'Illustrative generated scene · not a real patient photograph · offline image pack':'Original instructional diagram · offline bundled'}</p>}
  {f&&<section className="mt-6 border-t pt-5" aria-label="Retinal damage findings">
   <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-primary">What retinal damage may look like</h4>{f.image&&<Button variant="ghost" size="icon" aria-label="Enlarge severe hypertensive retinopathy fundus photograph" title="Enlarge fundus photograph" onClick={()=>enlarge('finding')}><ScanEye/></Button>}</div>
   {f.image&&<figure className="mt-3"><img src={f.image} alt={f.alt} loading="lazy" width={700} height={571} className="h-auto w-full object-contain"/><figcaption className="mt-3 space-y-2 text-sm leading-relaxed"><p>{f.caption}</p><a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold text-primary underline">{f.attribution}</a></figcaption></figure>}
   <div className="mt-5 text-sm leading-relaxed"><p>{f.explanation}</p><a href={f.explanationUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs font-semibold text-primary underline">Mayo Clinic · High blood pressure dangers</a></div>
   <h4 className="mt-5 font-semibold">What to look for</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{f.signs.map(sign=><li key={sign}>{sign}</li>)}</ul>
   <a href={f.signsUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs font-semibold text-primary underline">Patient.info · Non-diabetic retinal vascular disease (professional reference)</a>
   <div className="mt-5 border-l-4 border-destructive bg-destructive/5 p-3 text-sm leading-relaxed"><h4 className="font-bold text-destructive">Same-day specialist assessment</h4><p className="mt-1">Clinic BP ≥{f.escalation.systolic}/{f.escalation.diastolic} mmHg with {f.escalation.findings.join(' or ')} is a reason for same-day specialist assessment, not a standalone diagnosis. Interpret findings in the full clinical context.</p><a href={f.escalation.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs font-semibold text-primary underline">NICE NG136 · recommendation 1.5.1</a></div>
   {f.image&&<p className="mt-3 text-xs text-muted-foreground">Historical CDC clinical photograph · educational use · offline image pack</p>}
  </section>}
  <Dialog open={open} onOpenChange={v=>{setOpen(v);setZoom(false);}}><DialogContent className="max-h-[90dvh] w-[95vw] max-w-5xl overflow-y-auto"><DialogTitle>{enlarged.title}</DialogTitle><DialogDescription>{enlarged.caption}</DialogDescription><Button variant="outline" onClick={()=>setZoom(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}{zoom?'Fit illustration':'Zoom illustration'}</Button><div className="overflow-auto"><img src={enlarged.image} alt={enlarged.alt} className={zoom?'h-auto min-w-[1000px]':'h-auto w-full'}/></div>{imageType==='finding'&&f&&<a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary underline">{f.attribution}</a>}</DialogContent></Dialog>
 </GlossCard>;
}
export function TechniqueCards({ids}:{ids:string[]}){return <div className="grid gap-3 xl:grid-cols-2">{clinicalTechniques.filter(t=>ids.includes(t.id)).map(t=><ClinicalTechniqueCard key={t.id} technique={t}/>)}</div>;}
export function TechniqueLessons(){
 const [active,setActive]=useState('seated');
 return <Tabs value={active} onValueChange={setActive}>
  <TabsList aria-label="Examination lessons" className="my-4 h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0">{clinicalTechniques.map((t,index)=><TabsTrigger key={t.id} value={t.id} className="h-auto max-w-full whitespace-normal border px-3 py-2 text-left data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{index+1}. {t.title}</TabsTrigger>)}</TabsList>
  {clinicalTechniques.map((t,index)=><TabsContent key={t.id} value={t.id} className="max-w-3xl"><p className="text-sm font-semibold text-muted-foreground">Examination {index+1} of {clinicalTechniques.length}</p><ClinicalTechniqueCard technique={t}/><div className="mt-4 flex justify-between gap-3"><Button variant="outline" disabled={index===0} onClick={()=>{const previous=clinicalTechniques[index-1];if(previous)setActive(previous.id);}}>Previous examination</Button><Button disabled={index===clinicalTechniques.length-1} onClick={()=>{const next=clinicalTechniques[index+1];if(next)setActive(next.id);}}>Next examination</Button></div></TabsContent>)}
 </Tabs>;
}
