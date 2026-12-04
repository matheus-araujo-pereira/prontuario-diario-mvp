"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProntuario } from "@/lib/prontuario-store";
import { STAFF_ROLE_LABELS, type StaffRole } from "@/types/prontuario";

const NAV_ITEMS = [
  { href: "/", label: "Início" },
  { href: "/residentes", label: "Residentes" },
  { href: "/prontuario", label: "Prontuário" },
  { href: "/historico", label: "Histórico" },
  { href: "/login", label: "Perfis" },
] as const;

const ROLE_BADGE_STYLES: Record<StaffRole, string> = {
  enfermeiro: "bg-teal-50 text-teal-800 ring-teal-600/20",
  cuidador: "bg-sky-50 text-sky-800 ring-sky-600/20",
  gestor: "bg-indigo-50 text-indigo-800 ring-indigo-600/20",
};

export function AppNav() {
  const pathname = usePathname();
  const { currentStaff } = useProntuario();

  function isActivePath(href: string): boolean {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white shadow-xs"
              >
                PD
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                    Prontuário Diário
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    demo_vitrine
                  </span>
                </div>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Gestão Assistencial • Casa de Repouso (ILPI)
                </p>
              </div>
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 lg:hidden"
            >
              Trocar perfil
            </Link>
          </div>

          <nav
            aria-label="Navegação principal"
            className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-0.5 lg:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-teal-700 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 lg:justify-end lg:border-t-0 lg:pt-0">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Colaborador ativo
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                    {currentStaff.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${ROLE_BADGE_STYLES[currentStaff.role]}`}
                  >
                    {STAFF_ROLE_LABELS[currentStaff.role]}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="hidden items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 lg:inline-flex"
            >
              Trocar perfil
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
