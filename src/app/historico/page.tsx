import { Suspense } from "react";
import { HistoricoWorkspace } from "@/components/historico-workspace";

function HistoricoFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm text-slate-600">
      Carregando histórico mensal...
    </div>
  );
}

export default function HistoricoPage() {
  return (
    <Suspense fallback={<HistoricoFallback />}>
      <HistoricoWorkspace />
    </Suspense>
  );
}
