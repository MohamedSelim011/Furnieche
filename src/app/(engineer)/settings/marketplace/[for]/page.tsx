"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Camera, Check, ChevronLeft, ChevronRight, ImagePlus, Loader2, Lock, Plus, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SmartImg } from "@/components/smart-img";
import { createClient } from "@/lib/supabase/client";
import { imgUrl } from "@/lib/img";
import { cn } from "@/lib/utils";
import { CAIRO_AREAS, PROFILE_LIMITS, SPECIALTIES, type ProfileFor } from "@/lib/marketplace";
import { toast } from "sonner";

type PortfolioPick = { fileId: string; url: string; caption: string };
type Candidate = { id: string; name: string; url: string; projectName: string };

type Form = {
  displayName: string;
  headline: string;
  bio: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  specialties: string[];
  areas: string[];
  yearsExperience: string;
  priceMinPerM2: string;
  priceMaxPerM2: string;
  website: string;
  instagram: string;
  phone: string;
  whatsapp: string;
};

const EMPTY: Form = {
  displayName: "", headline: "", bio: "", avatarUrl: null, coverUrl: null, specialties: [], areas: [],
  yearsExperience: "", priceMinPerM2: "", priceMaxPerM2: "", website: "", instagram: "", phone: "", whatsapp: "",
};

async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image must be under 10 MB");
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `marketplace/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("furniche-media").upload(path, file, { contentType: file.type });
  if (error) throw new Error("Upload failed");
  return supabase.storage.from("furniche-media").getPublicUrl(path).data.publicUrl;
}

function Chips({ options, value, onChange }: { options: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              on ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
            )}
          >
            {on && <Check size={11} className="inline -mt-0.5 mr-1" />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
      <div>
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
        {hint && <p className="text-xs text-gray-500 mt-0.5">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export default function EditMarketplaceProfilePage() {
  const params = useParams<{ for: string }>();
  const target: ProfileFor = params.for === "company" ? "company" : "me";
  const router = useRouter();

  const [form, setForm] = useState<Form>(EMPTY);
  const [profileId, setProfileId] = useState<string | null>(null);
  // Photos as last saved — only those can be served by the image service
  const [saved, setSaved] = useState<{ avatarUrl: string | null; coverUrl: string | null }>({ avatarUrl: null, coverUrl: null });
  const [portfolio, setPortfolio] = useState<PortfolioPick[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [picker, setPicker] = useState<Candidate[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    fetch(`/api/marketplace/profile?for=${target}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        const p = d.profile;
        if (p) {
          setProfileId(p.id);
          setSaved({ avatarUrl: p.avatarUrl, coverUrl: p.coverUrl });
          setForm({
            displayName: p.displayName ?? "",
            headline: p.headline ?? "",
            bio: p.bio ?? "",
            avatarUrl: p.avatarUrl,
            coverUrl: p.coverUrl,
            specialties: p.specialties ?? [],
            areas: p.areas ?? [],
            yearsExperience: p.yearsExperience?.toString() ?? "",
            priceMinPerM2: p.priceMinPerM2?.toString() ?? "",
            priceMaxPerM2: p.priceMaxPerM2?.toString() ?? "",
            website: p.website ?? "",
            instagram: p.instagram ?? "",
            phone: p.phone ?? "",
            whatsapp: p.whatsapp ?? "",
          });
          setPortfolio(
            (p.portfolio ?? []).map((i: { fileId: string; imageUrl: string; caption: string | null }) => ({
              fileId: i.fileId,
              url: i.imageUrl,
              caption: i.caption ?? "",
            }))
          );
        } else {
          setForm({ ...EMPTY, displayName: d.defaults.displayName ?? "", avatarUrl: d.defaults.avatarUrl ?? null });
        }
      })
      .catch(() => {
        toast.error("You can't edit this profile");
        router.replace("/settings/marketplace");
      })
      .finally(() => setLoading(false));
  }, [target, router]);

  async function onImage(kind: "avatar" | "cover", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(kind);
    try {
      const url = await uploadImage(file);
      set(kind === "avatar" ? "avatarUrl" : "coverUrl", url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function openPicker() {
    setPickerOpen(true);
    if (picker) return;
    const res = await fetch(`/api/marketplace/portfolio?for=${target}`);
    const d = res.ok ? await res.json() : { candidates: [] };
    setPicker(d.candidates);
  }

  function togglePick(c: Candidate) {
    setPortfolio((list) => {
      if (list.some((p) => p.fileId === c.id)) return list.filter((p) => p.fileId !== c.id);
      if (list.length >= PROFILE_LIMITS.portfolioMax) {
        toast.error(`Up to ${PROFILE_LIMITS.portfolioMax} photos`);
        return list;
      }
      return [...list, { fileId: c.id, url: c.url, caption: "" }];
    });
  }

  function move(index: number, delta: number) {
    setPortfolio((list) => {
      const next = [...list];
      const j = index + delta;
      if (j < 0 || j >= next.length) return list;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }

  async function save() {
    if (!form.displayName.trim()) {
      toast.error("Display name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/marketplace/profile?for=${target}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error);
      setProfileId(d.profile.id);

      const pr = await fetch(`/api/marketplace/portfolio?for=${target}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: portfolio.map((p) => ({ fileId: p.fileId, caption: p.caption })) }),
      });
      const pd = await pr.json();
      if (!pr.ok) throw new Error(pd?.error);

      toast.success(
        pd.missing?.length ? "Saved — finish the checklist to go public" : "Profile saved"
      );
      router.push("/settings/marketplace");
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Couldn't save the profile");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen max-w-md mx-auto flex items-center justify-center">
        <Loader2 size={26} className="text-brand-600 animate-spin" />
      </div>
    );
  }

  const isCompany = target === "company";
  const preview = (url: string | null, kind: "avatar" | "pcover", w: 320 | 1080) =>
    url
      ? profileId && url === (kind === "avatar" ? saved.avatarUrl : saved.coverUrl)
        ? imgUrl(kind, profileId, w, url)
        : url
      : null;

  return (
    <div className="min-h-screen max-w-md mx-auto pb-44">
      <div className="px-4 pt-12 pb-4 flex items-center gap-3">
        <Link href="/settings/marketplace" className="w-9 h-9 bg-white border border-gray-100 rounded-full flex items-center justify-center shrink-0">
          <ArrowLeft size={18} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{isCompany ? "Company profile" : "Your profile"}</h1>
          <p className="text-xs text-gray-500">What customers see on the marketplace</p>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {/* Photos */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <button type="button" onClick={() => coverInput.current?.click()} className="relative block w-full h-32 bg-gray-100">
            {form.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview(form.coverUrl, "pcover", 1080) ?? undefined} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-400">
                <ImagePlus size={16} /> Add a cover photo
              </span>
            )}
            {uploading === "cover" && (
              <span className="absolute inset-0 bg-white/60 flex items-center justify-center"><Loader2 className="animate-spin text-brand-600" /></span>
            )}
          </button>
          <div className="px-4 pb-4 -mt-8 flex items-end gap-3">
            <button
              type="button"
              onClick={() => avatarInput.current?.click()}
              className="relative w-20 h-20 rounded-2xl border-4 border-white bg-brand-50 overflow-hidden shadow-sm shrink-0"
            >
              {form.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview(form.avatarUrl, "avatar", 320) ?? undefined} alt="" className="w-full h-full object-cover" />
              ) : (
                <Camera size={20} className="absolute inset-0 m-auto text-brand-600" />
              )}
              {uploading === "avatar" && (
                <span className="absolute inset-0 bg-white/60 flex items-center justify-center"><Loader2 size={18} className="animate-spin text-brand-600" /></span>
              )}
            </button>
            <p className="text-xs text-gray-500 pb-1">
              Tap to change your {isCompany ? "logo" : "profile photo"} and cover
            </p>
          </div>
          <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={(e) => onImage("avatar", e)} />
          <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(e) => onImage("cover", e)} />
        </section>

        <Section title="Basics">
          <div className="space-y-1.5">
            <Label htmlFor="displayName">{isCompany ? "Company name" : "Display name"}</Label>
            <Input id="displayName" autoComplete="off" maxLength={PROFILE_LIMITS.displayName} value={form.displayName} onChange={(e) => set("displayName", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              autoComplete="off"
              maxLength={PROFILE_LIMITS.headline}
              placeholder={isCompany ? "e.g. Turnkey interiors for homes and offices" : "e.g. Interior engineer · modern residential"}
              value={form.headline}
              onChange={(e) => set("headline", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio">About</Label>
            <textarea
              id="bio"
              rows={5}
              maxLength={PROFILE_LIMITS.bio}
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="Your experience, the kind of projects you love, and how you work with clients."
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
            <p className="text-[11px] text-gray-400 text-right">{form.bio.length} / {PROFILE_LIMITS.bio}</p>
          </div>
        </Section>

        <Section title="Specialties" hint="What you're best at">
          <Chips options={SPECIALTIES} value={form.specialties} onChange={(v) => set("specialties", v)} />
        </Section>

        <Section title="Areas you serve" hint="Cairo only for now">
          <Chips options={CAIRO_AREAS} value={form.areas} onChange={(v) => set("areas", v)} />
        </Section>

        <Section title="Experience & pricing" hint="Pricing is optional; leave it empty to show “Contact for pricing”">
          <div className="space-y-1.5">
            <Label htmlFor="years">Years of experience</Label>
            <Input id="years" type="number" min={0} max={60} value={form.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="pmin">From (EGP / m²)</Label>
              <Input id="pmin" type="number" min={0} value={form.priceMinPerM2} onChange={(e) => set("priceMinPerM2", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pmax">To (EGP / m²)</Label>
              <Input id="pmax" type="number" min={0} value={form.priceMaxPerM2} onChange={(e) => set("priceMaxPerM2", e.target.value)} />
            </div>
          </div>
        </Section>

        <Section
          title={`Portfolio (${portfolio.length}/${PROFILE_LIMITS.portfolioMax})`}
          hint={`Pick at least ${PROFILE_LIMITS.portfolioMin} of your best project photos. Only share photos your clients are happy to show.`}
        >
          {portfolio.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {portfolio.map((p, i) => (
                <div key={p.fileId} className="space-y-1">
                  <div className="relative">
                    <SmartImg src={imgUrl("file", p.fileId, 320, p.url)} className="aspect-square rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setPortfolio((l) => l.filter((x) => x.fileId !== p.fileId))}
                      aria-label="Remove"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center"
                    >
                      <X size={12} />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 text-[9px] font-bold uppercase bg-white/90 text-gray-800 rounded px-1.5 py-0.5">
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left" className="p-1 text-gray-400 disabled:opacity-30">
                      <ChevronLeft size={14} />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === portfolio.length - 1} aria-label="Move right" className="p-1 text-gray-400 disabled:opacity-30">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button type="button" variant="outline" fullWidth className="h-11" onClick={openPicker}>
            <Plus size={16} /> Choose photos from your projects
          </Button>
        </Section>

        <Section title="Links" hint="Shown on your public profile">
          <Input placeholder="Website" autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
          <Input placeholder="Instagram link" autoComplete="off" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} />
        </Section>

        <Section title="Private contact" hint="Never shown publicly. Used to notify you about customer requests.">
          <Input placeholder="Business phone" type="tel" autoComplete="off" icon={<Lock size={14} />} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          <Input placeholder="WhatsApp number" type="tel" autoComplete="off" icon={<Lock size={14} />} value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
        </Section>
      </div>

      {/* Save */}
      <div className="fixed left-0 right-0 bottom-24 z-30 px-3">
        <div className="max-w-md mx-auto">
          <Button fullWidth size="lg" className="shadow-lg shadow-brand-900/20" onClick={save} disabled={saving || uploading !== null}>
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
            Save profile
          </Button>
        </div>
      </div>

      {/* Portfolio picker */}
      {pickerOpen && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-end sm:items-center justify-center" onClick={() => setPickerOpen(false)}>
          <div
            className="w-full max-w-md max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100">
              <div>
                <p className="text-sm font-bold text-gray-900">Choose portfolio photos</p>
                <p className="text-xs text-gray-500">{portfolio.length} of {PROFILE_LIMITS.portfolioMax} selected</p>
              </div>
              <button onClick={() => setPickerOpen(false)} className="h-9 px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                Done
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              {picker === null ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin text-brand-600" /></div>
              ) : picker.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-12">No project photos yet. Upload photos to your project folders first.</p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {picker.map((c) => {
                    const index = portfolio.findIndex((p) => p.fileId === c.id);
                    return (
                      <button key={c.id} type="button" onClick={() => togglePick(c)} className="relative">
                        <SmartImg src={imgUrl("file", c.id, 320, c.url)} className={cn("aspect-square rounded-xl", index >= 0 && "ring-4 ring-brand-500")} />
                        {index >= 0 && (
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-brand-600 text-white text-[11px] font-bold flex items-center justify-center">
                            {index + 1}
                          </span>
                        )}
                        <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent text-white text-[9px] font-medium px-1.5 pt-3 pb-1 truncate text-left rounded-b-xl">
                          {c.projectName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
