import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPathwayCase } from "@/lib/data";
import { CaseRunner } from "@/components/CaseRunner";
export const Route=createFileRoute("/practicelab/hypertension/$caseId")({loader:({params})=>{const c=getPathwayCase(params.caseId);if(!c)throw notFound();return c;},head:({loaderData:c})=>({meta:[{title:`${c?.title??"Case unavailable"} – Flexylen PracticeLab`},{name:"description",content:c?.learning??"Fictional hypertension consultation."},{property:"og:title",content:`${c?.title??"Case unavailable"} – Flexylen`},{property:"og:description",content:c?.learning??"Practice clinical reasoning."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),component:CasePage});
function CasePage(){const c=Route.useLoaderData();return <CaseRunner key={c.id} c={c}/>;}
