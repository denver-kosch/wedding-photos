"use client";

import { useEffect, useRef, useState } from "react";

type Preview = {
  file: File;
  url: string;
};

export default function PhotoPicker() {
    const [previews, setPreviews] = useState<Preview[]>([]);
    const previewUrls = useRef<string[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    const handlePhotosSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
        previewUrls.current.forEach((url) => {URL.revokeObjectURL(url)});
        const files = Array.from(event.target.files ?? []);
        const newPreviews = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
        previewUrls.current = newPreviews.map((preview) => preview.url);
        setPreviews(newPreviews);
    };

    const removePhoto = (urlToRemove: string) => {
        const remainingPreviews = previews.filter((preview) => preview.url !== urlToRemove);
        URL.revokeObjectURL(urlToRemove);
        previewUrls.current = previewUrls.current.filter((url) => url !== urlToRemove);
        setPreviews(remainingPreviews);

        if (inputRef.current) {
            const dataTransfer = new DataTransfer();
            remainingPreviews.forEach((preview) => {dataTransfer.items.add(preview.file)});
            inputRef.current.files = dataTransfer.files;
        }
    }

    useEffect(() => {
        const form = inputRef.current?.form;

        function handleFormReset() {
            previewUrls.current.forEach((url) => {URL.revokeObjectURL(url)});
            previewUrls.current = [];
            setPreviews([]);
        }

        form?.addEventListener("reset", handleFormReset);

        return () => {
            form?.removeEventListener("reset", handleFormReset);
            previewUrls.current.forEach((url) => {URL.revokeObjectURL(url)});
        };
    }, []);

    return (
        <div className="min-w-0">
            <p className="mb-2 text-sm font-semibold">Photos</p>
            <div className={`rounded-md border border-[#aabbb1] bg-[#f1f5f1] px-3 py-2.5 ${previews.length > 0 ? 'flex flex-wrap items-center justify-between gap-2' : 'border-dashed text-center'}`}>
                <input ref={inputRef} id="photos" type="file" name="photos" accept="image/*" multiple required className="peer sr-only" onChange={handlePhotosSelected} />
                <label htmlFor="photos" className="photo-button min-h-10! px-3! py-2! text-sm peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#b87579]">
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg>
                    {previews.length > 0 ? "Choose different photos" : "Choose photos"}
                </label>
                <p className={`text-xs leading-relaxed text-wedding-stormcloud ${previews.length > 0 ? '' : 'mt-1.5'}`} aria-live="polite">{previews.length > 0 ? `${previews.length} photo${previews.length === 1 ? "" : "s"} selected` : "Select one or more photos from your device."}</p>
                {previews.length > 0 && <div className="grid max-h-44 min-w-0 basis-full grid-cols-4 gap-2 overflow-y-auto border-t border-[#cbd7cd] pt-2 sm:grid-cols-5">
                    {previews.map((preview) => (
                        <div className="relative min-w-0" key={preview.url}>
                            <img src={preview.url} alt={`Preview of ${preview.file.name}`} className="block aspect-square w-full rounded-md bg-[#e8efea] object-cover" />
                            <button type="button" onClick={() => removePhoto(preview.url)} aria-label={`Remove ${preview.file.name}`} className="absolute right-0.5 top-0.5 flex size-8 items-center justify-center rounded-full bg-black/80 text-xl leading-none text-white hover:bg-black">×</button>
                        </div>
                    ))}
                </div>}
            </div>
        </div>
    );
}
