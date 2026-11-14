import { useState } from "react";
import { Download, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { useApp } from "@/lib/store";
import { saveOfflinePack } from "@/lib/offline";
export function OfflineDownload({ id, compact=false }: { id: string; compact?: boolean }) {
 const {state,update,online}=useApp(); const [busy,setBusy]=useState(false);
 const saved=Boolean(state.downloads[id] || state.downloads["pack-htn"]);
 const download=async()=>{setBusy(true);try { await saveOfflinePack(id); update(s=>({...s,downloads:{...s.downloads,[id]:new Date().toISOString()}}),{type:"download",detail:id}); toast.success("Saved on this device. Offline reopening works in the published app."); }catch {toast.error("Could not save the pack. Reconnect and try again.");}finally{setBusy(false);}};
 return <Button variant="outline" size={compact?"icon":"sm"} title={saved?"Saved on this device":"Download for offline use"} aria-label={`${saved?"Saved offline":"Download offline"}: ${id}`} disabled={saved || busy || !online} onClick={download}>{busy?<Loader2 className="animate-spin"/>:saved?<Check className="text-success-strong"/>:<Download/>}{!compact&&(saved?"Saved offline":busy?"Saving…":"Download offline")}</Button>;
}
