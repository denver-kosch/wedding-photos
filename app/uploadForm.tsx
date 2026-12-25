"use client";

import { useActionState } from "react";
import { uploadPhotos } from "./actions";
import PhotoPicker from "./photoPicker";
import { UploadState } from "./upload-types";

const initialState = { status: "idle", message: "" } satisfies UploadState;

export default function UploadForm() {
    const [state, formAction, isPending] = useActionState(uploadPhotos, initialState);

    if (state.status === "success") return (
        <section className="wedding-panel mx-auto max-w-[420px] px-5 py-6 text-center" role="status">
            <div aria-hidden="true" className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#e8efea] text-2xl text-[#36594e]">✓</div>
            <h2 className="wedding-heading text-3xl">Thank you!</h2>
            <p className="mt-3 leading-relaxed text-wedding-stormcloud">Your photos have been added to our wedding album. We can&apos;t wait to look through them!</p>
            <button type="button" className="wedding-button mt-6 w-full" onClick={() => window.location.reload()}>Share more photos</button>
        </section>
    );

    return (
        <form className="wedding-panel mx-auto w-full max-w-[420px] p-4 sm:p-5" action={formAction} aria-busy={isPending}>
            <div className="mb-4">
                <h2 className="wedding-heading text-2xl">Share your photos</h2>
            </div>
            {state.status === "partial" && (
                <div role="alert" className="mb-5 rounded-md border border-[#cbb58b] bg-[#fff8e8] p-3 text-sm leading-relaxed text-[#674f25]">
                    <p className="font-semibold">{state.successfulCount} uploaded · {state.failedCount} didn&apos;t upload</p>
                    <p className="mt-1">Some photos made it into our album. Please only select the photos that didn&apos;t upload if you try again.</p>
                </div>
            )}
            {state.status === "error" && (<p className="mb-5 rounded-md border border-[#e1b5b5] bg-[#fff0ef] p-3 text-sm text-[#842e30]" role="alert">{state.message}</p>)}
            <fieldset className="flex min-w-0 flex-col gap-3" disabled={isPending}>
                <div className="flex flex-col gap-1">
                    <label htmlFor="name" className="text-sm font-semibold">Your name(s)</label>
                    <input id="name" type="text" name="name" autoComplete="name" placeholder="First and last name" maxLength={100} className="wedding-field" required />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="message" className="text-sm font-semibold">A message for us <span className="font-normal text-wedding-stormcloud">(optional)</span></label>
                    <textarea id="message" name="message" placeholder="Leave a little note..." maxLength={500} rows={2} className="wedding-field resize-y" />
                </div>
                <PhotoPicker />
                <button type="submit" className="wedding-button w-full" disabled={isPending}>{isPending ? "Uploading photos…" : "Upload photos"}</button>
            </fieldset>
            {isPending && <p role="status" className="mt-3 text-center text-sm text-wedding-stormcloud">Please keep this page open until the upload finishes.</p>}
        </form>
    );
}
