"use client";

import { cn } from "@/lib/utils";

export type VisitorScope = {
  allFolders: boolean;
  folderIds: string[];
  showUpdates: boolean;
  allowChat: boolean;
};

export const DEFAULT_VISITOR_SCOPE: VisitorScope = { allFolders: true, folderIds: [], showUpdates: true, allowChat: true };

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex items-center gap-3 py-2 cursor-pointer">
      <span className="flex-1 min-w-0">
        <span className="block text-xs font-semibold text-gray-800">{label}</span>
        <span className="block text-[11px] text-gray-500">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={cn("relative w-10 h-6 rounded-full transition-colors shrink-0", on ? "bg-brand-600" : "bg-gray-300")}
      >
        <span className={cn("absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all", on ? "left-5" : "left-1")} />
      </button>
    </label>
  );
}

/** Lets the engineer choose what a visitor link shows. The wallet is never shown. */
export function VisitorScopeEditor({
  value,
  onChange,
  folders,
}: {
  value: VisitorScope;
  onChange: (v: VisitorScope) => void;
  folders: { id: string; name: string }[];
}) {
  const set = (patch: Partial<VisitorScope>) => onChange({ ...value, ...patch });
  const toggleFolder = (fid: string) =>
    set({ folderIds: value.folderIds.includes(fid) ? value.folderIds.filter((x) => x !== fid) : [...value.folderIds, fid] });

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-1 mb-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 pt-2">What visitors can see</p>
      <Switch
        on={value.showUpdates}
        onChange={(v) => set({ showUpdates: v })}
        label="Updates"
        hint="The project timeline and its photos"
      />
      <Switch
        on={value.allowChat}
        onChange={(v) => set({ allowChat: v })}
        label="Chat"
        hint="Visitors can read and send messages in the project chat"
      />
      <div className="py-2 border-t border-gray-100">
        <p className="text-xs font-semibold text-gray-800 mb-1.5">Folders</p>
        <div className="flex gap-1.5 mb-2">
          {[
            { all: true, label: "All folders" },
            { all: false, label: "Only some" },
          ].map((o) => (
            <button
              key={String(o.all)}
              type="button"
              onClick={() => set({ allFolders: o.all })}
              className={cn(
                "flex-1 h-8 rounded-lg text-xs font-semibold border",
                value.allFolders === o.all ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-gray-200 text-gray-600"
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        {!value.allFolders &&
          (folders.length === 0 ? (
            <p className="text-[11px] text-gray-400">No folders yet.</p>
          ) : (
            <div className="space-y-1">
              {folders.map((f) => (
                <label key={f.id} className="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" checked={value.folderIds.includes(f.id)} onChange={() => toggleFolder(f.id)} />
                  {f.name}
                </label>
              ))}
              {value.folderIds.length === 0 && (
                <p className="text-[11px] text-amber-600">No folders selected — visitors won&apos;t see any files.</p>
              )}
            </div>
          ))}
      </div>
      <p className="text-[11px] text-gray-400 pb-2 border-t border-gray-100 pt-2">The wallet is never shown on visitor links.</p>
    </div>
  );
}
