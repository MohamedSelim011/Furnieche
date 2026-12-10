"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Home, Lock, Mail, MailCheck, MapPin, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { CAIRO_AREAS } from "@/lib/marketplace";
import { toast } from "sonner";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/engineers";
}

function JoinForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", area: "", address: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Enter your name");
    if (!/^[+\d][\d\s-]{6,}$/.test(form.phone.trim())) return toast.error("Enter a valid phone number");
    if (!form.area) return toast.error("Choose your area");
    if (form.password.length < 8) return toast.error("Password must be at least 8 characters");

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            account_type: "client",
            full_name: form.name.trim(),
            phone: form.phone.trim(),
            area: form.area,
            address: form.address.trim() || undefined,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (error) throw error;
      if (data.session) {
        router.push(next);
        router.refresh();
      } else {
        setSent(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your account");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-4">
          <MailCheck size={26} className="text-brand-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Check your email</h1>
        <p className="text-sm text-gray-500 mt-2">
          We sent a confirmation link to <strong>{form.email}</strong>. Open it to finish creating your account.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-gray-900">Create your free account</h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">
        See full engineer profiles and portfolios, and get ready to start your project.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} icon={<User size={15} />} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} icon={<Mail size={15} />} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="e.g. 010 1234 5678" value={form.phone} onChange={(e) => set("phone", e.target.value)} icon={<Phone size={15} />} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="area">Where is your home?</Label>
          <div className="relative flex items-center">
            <MapPin size={15} className="absolute left-4 text-gray-400 pointer-events-none" />
            <select
              id="area"
              value={form.area}
              onChange={(e) => set("area", e.target.value)}
              required
              className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            >
              <option value="">Choose your area in Cairo</option>
              {CAIRO_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <Input
            placeholder="Compound / street (optional)"
            autoComplete="street-address"
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
            icon={<Home size={15} />}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            icon={<Lock size={15} />}
            rightIcon={
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-gray-400 hover:text-gray-600" aria-label="Show password">
                {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            }
            required
          />
        </div>
        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-sm text-gray-500 text-center mt-5">
        Already have an account?{" "}
        <Link href={`/signin?next=${encodeURIComponent(next)}`} className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
      <p className="text-xs text-gray-400 text-center mt-3">
        Are you an engineer? <Link href="/register" className="underline">Create an engineer account</Link>
      </p>
    </div>
  );
}

export default function JoinPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <Suspense>
        <JoinForm />
      </Suspense>
    </div>
  );
}
