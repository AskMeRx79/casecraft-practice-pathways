import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { monographById } from "@/lib/data";
import { MonographView } from "@/components/MonographView";
import { Button } from "@/components/ui/button";
export const Route=createFileRoute("/monographs/$drugId")({loader:({params})=>{const d=monographById(params.drugId);if(!d)throw notFound();return d;},head:({loaderData:d})=>({meta:[{title:`${d?.name??"Unavailable"} monograph – Flexylen`},{name:"description",content:d?.summary??"Drug learning reference"},{property:"og:title",content:`${d?.name??"Unavailable"} – MISTIME monograph`},{property:"og:description",content:d?.summary??"Clinical learning reference"},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),component:DrugPage});
function DrugPage(){const drug=Route.useLoaderData();return <div className="mx-auto max-w-4xl"><Button asChild variant="ghost" className="mb-4 px-0"><Link to="/monographs">← Drug Monographs</Link></Button><MonographView key={drug.id} drug={drug}/></div>;}
