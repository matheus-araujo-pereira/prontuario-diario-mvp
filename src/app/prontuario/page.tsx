import { Suspense } from "react";
import { ProntuarioWorkspace } from "@/components/prontuario-workspace";

function ProntuarioFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm text-slate-600">
      Carregando prontuário diário...
    </div>
  );
}

export default function ProntuarioPage() {
  return (
    <Suspense fallback={<ProntuarioFallback />}>
      <ProntuarioWorkspace />
    </Suspense>
  );
}
