"use client";

import { useEffect, useRef, useState } from 'react';
import type { Asset } from './galleryView';

export default function AssetViewer({assets, initialIndex, onClose}: {assets: Asset[], initialIndex: number, onClose: () => void}) {
    const [index, setIndex] = useState(initialIndex);
    const dialog = useRef<HTMLDialogElement>(null);
    const touchStart = useRef<number | null>(null);
    const asset = assets[index];

    useEffect(() => {
        dialog.current?.showModal();
    }, []);

    const previous = () => setIndex((current) => Math.max(0, current - 1));
    const next = () => setIndex((current) => Math.min(assets.length - 1, current + 1));

    return (
        <dialog ref={dialog} aria-label="Photo viewer" className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none bg-[#16201d] p-0 text-white backdrop:bg-black/90" onCancel={(event) => {event.preventDefault(); onClose();}} onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') previous();
            if (event.key === 'ArrowRight') next();
        }}>
            <div className="flex h-full min-h-0 flex-col">
                <header className="flex shrink-0 items-center justify-between gap-4 p-3 sm:p-5">
                    <span className="text-sm font-medium" aria-live="polite">Photo {index + 1} of {assets.length}</span>
                    <button type="button" autoFocus aria-label="Close photo viewer" className="flex size-11 items-center justify-center rounded-md bg-white/15 text-2xl hover:bg-white/25" onClick={onClose}>×</button>
                </header>
                <div className="flex min-h-0 flex-1 items-center justify-center" onTouchStart={(event) => {touchStart.current = event.touches[0].clientX;}} onTouchEnd={(event) => {
                    if (touchStart.current === null) return;
                    const movement = event.changedTouches[0].clientX - touchStart.current;
                    if (movement < -45) next();
                    else if (movement > 45) previous();
                    touchStart.current = null;
                }}>
                    <img key={asset.id} className="h-full w-full object-contain" src={`/api/gallery-assets/${asset.immichAssetId}`} alt={asset.originalFilename} />
                </div>
                <nav aria-label="Photo navigation" className="flex shrink-0 items-center justify-center gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <button type="button" className="min-h-11 rounded-md bg-white/15 px-5 hover:bg-white/25 disabled:opacity-35" disabled={index === 0} onClick={previous}>‹ Previous</button>
                    <button type="button" className="min-h-11 rounded-md bg-white/15 px-5 hover:bg-white/25 disabled:opacity-35" disabled={index === assets.length - 1} onClick={next}>Next ›</button>
                </nav>
            </div>
        </dialog>
    );
}
