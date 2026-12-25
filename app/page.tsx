import UploadForm from './uploadForm';

export default function Home() {
    return (
        <main className="wedding-page wedding-home font-sans">
            <header className="mx-auto mb-5 max-w-xl text-center text-white sm:mb-6">
                <p className="mb-2 text-xs font-semibold tracking-[.18em] uppercase text-wedding-cream">April 17, 2027 · Landoll&apos;s Mohican Castle</p>
                <h1 className="wedding-heading text-4xl sm:text-5xl">Denver &amp; Kylan Kosch</h1>
                <div aria-hidden="true" className="mx-auto my-3 h-px w-20 bg-wedding-champagne" />
                <p className="mx-auto max-w-md text-sm leading-relaxed text-wedding-cream sm:text-base">
                    Thank you for sharing in our special day! We&apos;d love to see your photos from the ceremony, reception, and all the little moments in between.
                </p>
            </header>
            <UploadForm />
            <footer className="mt-4 text-center text-sm text-wedding-cream">With love, Denver &amp; Kylan</footer>
        </main>
    );
}
