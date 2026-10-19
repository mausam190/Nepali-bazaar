"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveProduct } from "@/app/admin/products/actions";
import { IMAGE_BUCKET, IMAGE_TYPES, imageFileError, validateProduct, type AdminProduct, type ProductErrors } from "@/lib/admin";
import { createClient } from "@/lib/supabase/client";
import { ProductImage } from "@/components/product-image";

const inputClass = "mt-2 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/20";
type Category = { id: string; name: string };

export function ProductForm({ product, categories }: { product?: AdminProduct; categories: Category[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(product?.image_url ?? null);
  const submitting = useRef(false);
  const uploaded = useRef<{ file: File; url: string } | null>(null);

  useEffect(() => {
    if (!file) { setPreview(product?.image_url ?? null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, product?.image_url]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = new FormData(event.currentTarget);
    const raw = {
      name: form.get("name"), slug: form.get("slug"), category_id: form.get("category_id"),
      description: form.get("description"), price_npr: form.get("price_npr"), stock: form.get("stock"),
      image_url: product?.image_url ?? "", is_active: form.get("is_active") === "on",
    };
    const validation = validateProduct(raw);
    const imageError = file ? imageFileError(file) : null;
    setMessage("");
    setErrors({ ...validation.errors, ...(imageError ? { image_url: imageError } : {}) });
    if (!validation.value || imageError) {
      setMessage("Check the highlighted fields.");
      const field = ["name", "slug", "category_id", "price_npr", "stock", "description"].find((name) => validation.errors[name as keyof ProductErrors]);
      (event.currentTarget.elements.namedItem(field ?? "image") as HTMLElement | null)?.focus();
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      const value = validation.value;
      if (file) {
        if (uploaded.current?.file !== file) {
          const storage = createClient().storage.from(IMAGE_BUCKET);
          const path = `${crypto.randomUUID()}.${IMAGE_TYPES[file.type]}`;
          const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
          if (error) { setMessage("The image could not be uploaded. Check your admin access and try again."); return; }
          uploaded.current = { file, url: storage.getPublicUrl(path).data.publicUrl };
        }
        value.image_url = uploaded.current.url;
      }
      const result = await saveProduct(product?.id ?? null, value, product?.stock);
      if (!result.ok) { setErrors(result.errors ?? {}); setMessage(result.message ?? "Could not save this product."); return; }
      router.push("/admin/products");
      router.refresh();
    } catch { setMessage("Could not confirm the save. Check the product list before retrying."); }
    finally { submitting.current = false; setPending(false); }
  }

  const errorProps = (field: keyof ProductErrors) => ({ "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `product-${field}-error` : undefined });
  const errorText = (field: keyof ProductErrors) => errors[field] ? <p id={`product-${field}-error`} className="mt-2 text-sm text-red-700">{errors[field]}</p> : null;

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="mt-7 max-w-3xl rounded-2xl border border-stone-200 bg-white p-5 sm:p-8">
      {!categories.length ? <p role="status" className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">No categories are available. Please try again later.</p> : null}
      <fieldset disabled={pending} className="grid min-w-0 gap-5 disabled:opacity-60 sm:grid-cols-2 [&>div]:min-w-0">
        <legend className="sr-only">Product details</legend>
        <div className="sm:col-span-2"><label htmlFor="product-name" className="font-medium">Name</label><input id="product-name" name="name" defaultValue={product?.name} required maxLength={160} className={inputClass} {...errorProps("name")} />{errorText("name")}</div>
        <div><label htmlFor="product-slug" className="font-medium">Slug</label><input id="product-slug" name="slug" defaultValue={product?.slug} required maxLength={160} placeholder="nepali-cotton-t-shirt" autoCapitalize="none" spellCheck={false} className={inputClass} {...errorProps("slug")} /><p className="mt-2 text-sm text-stone-500">Unique URL name, using lowercase letters and hyphens.</p>{errorText("slug")}</div>
        <div><label htmlFor="product-category" className="font-medium">Category</label><select id="product-category" name="category_id" defaultValue={product?.category_id ?? ""} required className={inputClass} {...errorProps("category_id")}><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{errorText("category_id")}</div>
        <div><label htmlFor="product-price" className="font-medium">Price (NPR)</label><input id="product-price" name="price_npr" type="number" inputMode="numeric" min={0} max={2147483647} step={1} defaultValue={product?.price_npr} required className={inputClass} {...errorProps("price_npr")} />{errorText("price_npr")}</div>
        <div><label htmlFor="product-stock" className="font-medium">Stock</label><input id="product-stock" name="stock" type="number" inputMode="numeric" min={0} max={2147483647} step={1} defaultValue={product?.stock ?? 0} required className={inputClass} {...errorProps("stock")} />{errorText("stock")}</div>
        <div className="sm:col-span-2"><label htmlFor="product-description" className="font-medium">Description</label><textarea id="product-description" name="description" rows={5} maxLength={5000} defaultValue={product?.description ?? ""} className={inputClass} {...errorProps("description")} />{errorText("description")}</div>
        <div className="sm:col-span-2"><label htmlFor="product-image" className="font-medium">Product image</label><input id="product-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const selected = event.target.files?.[0] ?? null; const error = selected ? imageFileError(selected) : null; setErrors((current) => ({ ...current, image_url: error ?? undefined })); setFile(error ? null : selected); if (error) event.target.value = ""; }} className="mt-2 block w-full rounded-xl border border-stone-300 p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-emerald-950" {...errorProps("image_url")} /><p className="mt-2 text-sm text-stone-500">JPEG, PNG or WebP, up to 5 MB. Choose a file to replace the current image.</p>{errorText("image_url")}{preview ? <div className="mt-4 w-40 overflow-hidden rounded-xl border border-stone-200"><ProductImage src={preview} name={product?.name ? `${product.name} preview` : "Selected product image preview"} sizes="160px" /></div> : null}</div>
        <div className="sm:col-span-2"><label className="flex min-h-11 items-center gap-3 font-medium"><input name="is_active" type="checkbox" defaultChecked={product?.is_active ?? true} className="h-5 w-5 accent-emerald-900" />Active on the storefront</label>{errorText("is_active")}</div>
      </fieldset>
      {message ? <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{message}</p> : null}
      <div className="mt-7 flex flex-wrap items-center gap-5"><button type="submit" disabled={pending || !categories.length} className="min-h-12 rounded-xl bg-emerald-900 px-6 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">{pending ? "Saving product…" : product ? "Save changes" : "Create product"}</button><Link href="/admin/products" className="inline-flex min-h-11 items-center text-stone-600 underline underline-offset-4">Back to products</Link></div>
    </form>
  );
}
