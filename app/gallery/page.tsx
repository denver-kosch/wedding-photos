import { prisma } from '@/app/lib/prisma';
import GalleryView from './galleryView';

export const dynamic = "force-dynamic";

export default async function Gallery() {
	const submissions = await prisma.submission.findMany({
		where: { status: { in: ["COMPLETED", "PARTIAL"] } },
		include: { assets: { where: { status: "COMPLETED", immichAssetId: {not: null} }, orderBy: { uploadOrder: "asc" } } },
		orderBy: { createdAt: "desc" },
	});

    return (
        <main className="wedding-page font-sans">
            <header className="mb-7 text-white">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[.15em] text-wedding-cream">Denver &amp; Kylan · April 17, 2027</p>
                <h1 className="wedding-heading text-4xl sm:text-6xl">Wedding gallery</h1>
                <p className="mt-3 text-sm text-wedding-cream">Moments captured by our guests.</p>
            </header>
            <GalleryView submissions={submissions.map(({id, submittedBy, message, assets}) => ({
                id, submittedBy, message,
                assets: assets.map(({id, immichAssetId, originalFilename}) => ({id, immichAssetId, originalFilename})),
            }))} />
        </main>
    );
}
