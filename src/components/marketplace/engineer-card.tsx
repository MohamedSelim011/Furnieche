import Link from "next/link";
import { Building2, MapPin, Sparkles, User } from "lucide-react";
import { SmartImg } from "@/components/smart-img";
import { formatPriceRange, isSampleProfile } from "@/lib/marketplace";
import type { PublicCard } from "@/lib/marketplace-public";

export function EngineerCard({ card }: { card: PublicCard }) {
  const price = formatPriceRange(card.priceMinPerM2, card.priceMaxPerM2);
  const KindIcon = card.kind === "COMPANY" ? Building2 : User;

  return (
    <Link
      href={`/engineers/${card.slug}`}
      className="group block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="relative h-40 bg-gray-100">
        {card.cover && <SmartImg src={card.cover} className="w-full h-full" />}
        <span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-white/90 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-gray-700">
          <KindIcon size={11} /> {card.kind === "COMPANY" ? "Company" : "Engineer"}
        </span>
      </div>
      <div className="p-4 pt-0">
        <div className="-mt-7 flex items-end gap-3">
          <span className="relative w-14 h-14 rounded-2xl border-4 border-white bg-brand-50 overflow-hidden shadow-sm shrink-0">
            {card.avatar ? (
              <SmartImg src={card.avatar} className="w-full h-full" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-brand-700 font-bold">
                {card.displayName[0]?.toUpperCase()}
              </span>
            )}
          </span>
          {isSampleProfile(card.slug) ? (
            <span className="mb-1 rounded-full bg-gray-100 text-gray-600 border border-gray-200 px-2 py-0.5 text-[10px] font-bold">
              Sample profile
            </span>
          ) : (
            <span className="mb-1 flex items-center gap-1 rounded-full bg-oak-50 text-oak-700 px-2 py-0.5 text-[10px] font-bold">
              <Sparkles size={10} /> New on Furniche
            </span>
          )}
        </div>
        <h3 className="mt-2 text-base font-bold text-gray-900 group-hover:text-brand-700 truncate">{card.displayName}</h3>
        {card.headline && <p className="text-sm text-gray-500 line-clamp-2">{card.headline}</p>}
        <div className="mt-3 flex flex-wrap gap-1">
          {card.specialties.slice(0, 3).map((s) => (
            <span key={s} className="rounded-full bg-gray-100 text-gray-600 px-2 py-0.5 text-[11px] font-medium">{s}</span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="flex items-center gap-1 truncate">
            <MapPin size={12} className="shrink-0" /> {card.areas.slice(0, 2).join(", ")}
            {card.areas.length > 2 && ` +${card.areas.length - 2}`}
          </span>
          <span className="font-semibold text-gray-700 shrink-0">{price ?? "Contact for pricing"}</span>
        </div>
      </div>
    </Link>
  );
}
