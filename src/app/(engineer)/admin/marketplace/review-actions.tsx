"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

export function ReviewActions({ id, status }: { id: string; status: "PENDING" | "APPROVED" | "REJECTED" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  async function decide(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/marketplace/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Couldn't save");
      toast.success(decision === "APPROVED" ? "Approved — the profile is public" : "Marked as not approved");
      setRejecting(false);
      setNote("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save");
    } finally {
      setBusy(false);
    }
  }

  if (rejecting) {
    return (
      <div className="mt-3 space-y-2">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={500}
          autoFocus
          placeholder="What should the engineer change? They will see this."
          className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200"
        />
        <div className="flex gap-2">
          <button
            onClick={() => setRejecting(false)}
            disabled={busy}
            className="flex-1 h-9 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600"
          >
            Cancel
          </button>
          <button
            onClick={() => decide("REJECTED")}
            disabled={busy || !note.trim()}
            className="flex-1 h-9 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
          >
            {busy ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />} Don&apos;t approve
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 flex gap-2">
      {status !== "REJECTED" && (
        <button
          onClick={() => setRejecting(true)}
          disabled={busy}
          className="flex-1 h-9 rounded-xl border border-red-200 text-red-600 text-xs font-semibold flex items-center justify-center gap-1"
        >
          <X size={13} /> {status === "APPROVED" ? "Remove approval" : "Don't approve"}
        </button>
      )}
      {status !== "APPROVED" && (
        <button
          onClick={() => decide("APPROVED")}
          disabled={busy}
          className="flex-1 h-9 rounded-xl bg-green-600 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Approve
        </button>
      )}
    </div>
  );
}
