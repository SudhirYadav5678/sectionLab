"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { sectionCreateSchema } from "@sectionlab/shared";
import { Button } from "./button";

type DraftInput = z.infer<typeof sectionCreateSchema>;

export function AdminDraftForm() {
  const { register, handleSubmit, formState, reset } = useForm<DraftInput>({
    resolver: zodResolver(sectionCreateSchema),
    defaultValues: {
      currency: "USD",
      priceMinor: 2900,
      isFree: false,
      isFeatured: false,
      tags: [],
      compatibility: ["Online Store 2.0"],
      features: [],
      supportedTemplates: ["index"],
      licenseType: "Single-store commercial license",
      supportDetails: "Installation guidance and bug-fix support for the purchased version.",
      installationSummary: "Upload files to the Shopify theme and add the section from the theme editor."
    }
  });

  const onSubmit = handleSubmit(async () => {
    reset(undefined, { keepValues: true });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-card border border-line bg-white p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">
          Title
          <input {...register("name")} className="h-11 rounded-control border border-line px-3 font-normal" placeholder="Editorial Image Gallery" />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Slug
          <input {...register("slug")} className="h-11 rounded-control border border-line px-3 font-normal" placeholder="editorial-image-gallery" />
        </label>
      </div>
      <label className="grid gap-2 text-sm font-semibold">
        Short description
        <input {...register("shortDescription")} className="h-11 rounded-control border border-line px-3 font-normal" placeholder="A compact gallery section for campaign pages." />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Description
        <textarea {...register("description")} className="min-h-28 rounded-control border border-line p-3 font-normal" placeholder="Describe the section, settings, responsive behavior, and best use cases." />
      </label>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="grid gap-2 text-sm font-semibold">
          Category ID
          <input {...register("categoryId")} className="h-11 rounded-control border border-line px-3 font-normal" placeholder="UUID from categories" />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Price minor
          <input type="number" {...register("priceMinor", { valueAsNumber: true })} className="h-11 rounded-control border border-line px-3 font-normal" />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Currency
          <input {...register("currency")} className="h-11 rounded-control border border-line px-3 font-normal uppercase" />
        </label>
      </div>
      {Object.keys(formState.errors).length > 0 ? <p className="text-sm font-semibold text-red-700">Fix the highlighted draft fields before submitting to the API.</p> : null}
      <Button type="submit">Validate draft metadata</Button>
    </form>
  );
}
