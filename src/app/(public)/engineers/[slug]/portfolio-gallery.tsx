"use client";

import { useState } from "react";
import { PhotoViewer } from "@/components/photo-viewer";
import { SmartImg } from "@/components/smart-img";
import { imgUrl } from "@/lib/img";

type Item = { id: string; imageUrl: string; caption: string | null };

export function PortfolioGallery({ items }: { items: Item[] }) {
  const [openAt, setOpenAt] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {items.map((item, i) => (
          <button
            key={item.id}
            onClick={() => setOpenAt(i)}
            className={`relative rounded-2xl overflow-hidden bg-gray-100 ${i === 0 ? "col-span-2 row-span-2 aspect-square" : "aspect-square"}`}
          >
            <SmartImg src={imgUrl("portfolio", item.id, i === 0 ? 1080 : 640, item.imageUrl)} className="w-full h-full" />
            {item.caption && (
              <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent text-white text-xs px-3 pt-6 pb-2 text-left">
                {item.caption}
              </span>
            )}
          </button>
        ))}
      </div>
      {openAt !== null && (
        <PhotoViewer
          photos={items.map((item, i) => ({
            id: item.id,
            name: item.caption ?? `Project photo ${i + 1}`,
            previewSrc: imgUrl("portfolio", item.id, 320, item.imageUrl),
            src: imgUrl("portfolio", item.id, 1600, item.imageUrl),
            originalUrl: imgUrl("portfolio", item.id, 2048, item.imageUrl),
          }))}
          startIndex={openAt}
          onClose={() => setOpenAt(null)}
        />
      )}
    </>
  );
}
