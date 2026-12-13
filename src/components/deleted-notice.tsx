"use client";

import { useSearchParams } from "next/navigation";

export function DeletedNotice() {
  const params = useSearchParams();
  if (!params.get("deleted")) return null;
  return (
    <div
      role="status"
      className="border-b border-slate-200 bg-emerald-50 px-4 py-2.5 text-center text-xs font-medium text-emerald-900 sm:px-6"
    >
      Your ProofMyCV account and data have been permanently deleted.
    </div>
  );
}
