"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Home, LogOut, MapPin, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { CAIRO_AREAS } from "@/lib/marketplace";
import { toast } from "sonner";

type Details = { name: string; phone: string; area: string; address: string };

export function AccountForm({ initial }: { initial: Details }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof Details, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/client/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error);
      toast.success("Details saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/engineers");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" value={form.name} onChange={(e) => set("name", e.target.value)} icon={<User size={15} />} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} icon={<Phone size={15} />} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="area">Home area</Label>
          <div className="relative flex items-center">
            <MapPin size={15} className="absolute left-4 text-gray-400 pointer-events-none" />
            <select
              id="area"
              value={form.area}
              onChange={(e) => set("area", e.target.value)}
              className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            >
              <option value="">Choose your area in Cairo</option>
              {CAIRO_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <Input placeholder="Compound / street (optional)" value={form.address} onChange={(e) => set("address", e.target.value)} icon={<Home size={15} />} />
        </div>
        <Button type="submit" fullWidth disabled={saving}>{saving ? "Saving…" : "Save details"}</Button>
      </form>
      <Button variant="ghost" fullWidth onClick={signOut} className="text-gray-500">
        <LogOut size={16} /> Sign out
      </Button>
    </div>
  );
}
