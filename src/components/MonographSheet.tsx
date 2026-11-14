import { MonographView } from "./MonographView";
import { monographById } from "@/lib/data";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
export function MonographSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
 const drug=id?monographById(id):undefined;
 return <Sheet open={Boolean(drug)} onOpenChange={o=>{if(!o)onClose();}}><SheetContent className="w-full overflow-y-auto sm:max-w-3xl"><SheetHeader><SheetTitle>Drug monograph · {drug?.name}</SheetTitle><SheetDescription>MISTIME clinical learning reference</SheetDescription></SheetHeader><div className="px-4 pb-8">{drug&&<MonographView key={drug.id} drug={drug}/>}</div></SheetContent></Sheet>;
}
