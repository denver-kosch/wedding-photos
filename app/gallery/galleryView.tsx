"use client";

import { useState } from 'react';
import ZoomedViewer from './zoomedViewer';

export type Asset = {
    id: string;
    immichAssetId: string | null;
    originalFilename: string;
};

type Submission = {
    id: string;
    submittedBy: string;
    message: string | null;
    assets: Asset[];
};

export default function GalleryView({submissions}: {submissions: Submission[]}) {
    const [viewerAssets, setViewerAssets] = useState<Asset[]>([]);
    const [viewerIndex, setViewerIndex] = useState(0);

    if (!submissions.length) return (
        <section className="wedding-panel p-8 text-center">
            <h2 className="wedding-heading text-2xl">The memories start here</h2>
            <p className="mt-2 text-wedding-stormcloud">Photos shared by our guests will appear in this gallery.</p>
        </section>
    );

    return (
        <>
            <div className="flex flex-col gap-5">
                {submissions.map((submission) => (
                    <article key={submission.id} className="wedding-panel min-w-0 p-4 sm:p-6">
                        <header className="mb-4 border-b border-[#e5ded2] pb-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                <h2 className="wedding-heading min-w-0 wrap-break-word text-2xl sm:text-3xl">{submission.submittedBy}</h2>
                                <span className="text-xs font-medium text-wedding-stormcloud">{submission.assets.length} photo{submission.assets.length === 1 ? '' : 's'}</span>
                            </div>
                            {submission.message && <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-wedding-stormcloud">{submission.message}</p>}
                        </header>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
                            {submission.assets.map((asset, index) => (
                                <button type="button" className="group block min-w-0 cursor-zoom-in overflow-hidden rounded-md bg-[#e8efea]" key={asset.id} aria-label={`View photo ${index + 1} by ${submission.submittedBy}`} onClick={() => {setViewerIndex(index); setViewerAssets(submission.assets);}}>
                                    <img className="aspect-square w-full object-cover transition-opacity group-hover:opacity-85" loading="lazy" src={`/api/gallery-assets/${asset.immichAssetId}`} alt={`Photo submitted by ${submission.submittedBy}`} />
                                </button>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
            {viewerAssets.length > 0 && <ZoomedViewer assets={viewerAssets} initialIndex={viewerIndex} onClose={() => setViewerAssets([])} />}
        </>
    );
}
