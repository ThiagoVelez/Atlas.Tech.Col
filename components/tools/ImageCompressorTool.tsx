import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, ImageDown, Trash2, Upload } from 'lucide-react';
import ToolModal, { Field, downloadBlob, fieldClass } from './ToolModal';

const MAX_FILES = 20;
const MAX_BYTES = 25 * 1024 * 1024;

type Item = {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'done' | 'error';
  result?: { blob: Blob; url: string; width: number; height: number; format: 'webp' | 'jpeg' };
  error?: string;
};

const formatBytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Redimensiona y codifica en WebP. Si el navegador no sabe crear WebP (Safari antiguo), usa JPEG. */
const compress = async (file: File, quality: number, maxWidth: number) => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = maxWidth > 0 && bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await toBlob(canvas, 'image/webp', quality);
  let format: 'webp' | 'jpeg' = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    // JPEG no tiene transparencia: se pinta un fondo blanco.
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    blob = await toBlob(canvas, 'image/jpeg', quality);
    format = 'jpeg';
  }
  if (!blob) throw new Error('encode');
  return { blob, width, height, format };
};

const outName = (name: string, format: 'webp' | 'jpeg') => `${name.replace(/\.[^.]+$/, '') || 'imagen'}.${format === 'webp' ? 'webp' : 'jpg'}`;

export const ImageCompressorTool: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(1600);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  // Liberar las vistas previas al cerrar la herramienta.
  useEffect(
    () => () =>
      itemsRef.current.forEach((it) => {
        URL.revokeObjectURL(it.preview);
        if (it.result) URL.revokeObjectURL(it.result.url);
      }),
    []
  );

  const processAll = useCallback(async (list: Item[], q: number, w: number) => {
    for (const it of list) {
      try {
        const r = await compress(it.file, q, w);
        const url = URL.createObjectURL(r.blob);
        setItems((prev) =>
          prev.map((p) => {
            if (p.id !== it.id) return p;
            if (p.result) URL.revokeObjectURL(p.result.url);
            return { ...p, status: 'done', result: { ...r, url }, error: undefined };
          })
        );
      } catch {
        setItems((prev) =>
          prev.map((p) => (p.id === it.id ? { ...p, status: 'error', error: 'No se pudo leer esta imagen. Prueba con JPG, PNG o WebP.' } : p))
        );
      }
    }
  }, []);

  // Al cambiar calidad o ancho, se recalculan todas (con una pequeña espera mientras se mueve el control).
  useEffect(() => {
    if (!itemsRef.current.length) return;
    const t = window.setTimeout(() => processAll(itemsRef.current, quality, maxWidth), 250);
    return () => window.clearTimeout(t);
  }, [quality, maxWidth, processAll]);

  const addFiles = (files: FileList | File[]) => {
    const all = Array.from(files);
    const images = all.filter((f) => f.type.startsWith('image/') && f.size <= MAX_BYTES);
    const room = MAX_FILES - items.length;
    const accepted = images.slice(0, Math.max(0, room));
    const skipped = all.length - accepted.length;
    setNotice(
      skipped > 0
        ? `${skipped} archivo(s) no se agregaron: solo imágenes de hasta 25 MB y máximo ${MAX_FILES} a la vez.`
        : null
    );
    if (!accepted.length) return;
    const next: Item[] = accepted.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      preview: URL.createObjectURL(file),
      status: 'pending',
    }));
    setItems((prev) => [...prev, ...next]);
    processAll(next, quality, maxWidth);
  };

  const remove = (id: string) =>
    setItems((prev) => {
      const it = prev.find((p) => p.id === id);
      if (it) {
        URL.revokeObjectURL(it.preview);
        if (it.result) URL.revokeObjectURL(it.result.url);
      }
      return prev.filter((p) => p.id !== id);
    });

  const done = items.filter((i) => i.status === 'done' && i.result);
  const before = done.reduce((s, i) => s + i.file.size, 0);
  const after = done.reduce((s, i) => s + (i.result?.blob.size ?? 0), 0);

  return (
    <ToolModal
      title="Compresor de imágenes a WebP"
      subtitle="Tus fotos se procesan en este navegador: no se suben a ningún servidor"
      icon={ImageDown}
      tone="bg-emerald-50 text-emerald-600 border-emerald-200"
      onClose={onClose}
    >
      <div className="p-4 sm:p-7 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={`Calidad: ${Math.round(quality * 100)}%`} htmlFor="ic-q" hint="80% suele verse igual al original y pesar mucho menos.">
            <input
              id="ic-q"
              type="range"
              min={0.4}
              max={0.95}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </Field>
          <Field label="Ancho máximo" htmlFor="ic-w" hint="Las fotos más anchas se reducen; las más pequeñas no se agrandan.">
            <select id="ic-w" className={fieldClass} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))}>
              <option value={0}>Tamaño original</option>
              <option value={2560}>2560 px</option>
              <option value={1920}>1920 px (pantalla completa)</option>
              <option value={1600}>1600 px (recomendado para web)</option>
              <option value={1280}>1280 px</option>
              <option value={800}>800 px (miniaturas)</option>
            </select>
          </Field>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            dragging ? 'border-brand-emerald bg-emerald-50' : 'border-slate-300 bg-slate-50'
          }`}
        >
          <Upload className="mx-auto text-slate-400" size={28} />
          <p className="mt-2 text-sm text-slate-600">
            <span className="hidden sm:inline">Arrastra tus fotos aquí o </span>
            <button type="button" onClick={() => inputRef.current?.click()} className="font-bold text-brand-emeraldDark underline underline-offset-2">
              elige imágenes
            </button>
          </p>
          <p className="mt-1 text-xs text-slate-500">JPG, PNG o WebP. Hasta {MAX_FILES} imágenes de 25 MB.</p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        {notice && <p role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">{notice}</p>}

        {done.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3">
            <p className="text-sm text-emerald-900">
              {formatBytes(before)} → <strong>{formatBytes(after)}</strong>
              {before > 0 && after < before && <> · ahorraste {Math.round((1 - after / before) * 100)}%</>}
            </p>
            <button
              type="button"
              onClick={() => done.forEach((i, n) => setTimeout(() => downloadBlob(i.result!.blob, outName(i.file.name, i.result!.format)), n * 300))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-emerald-600"
            >
              <Download size={16} /> Descargar todas
            </button>
          </div>
        )}

        <ul className="space-y-3">
          {items.map((it) => {
            const r = it.result;
            const bigger = r && r.blob.size >= it.file.size;
            return (
              <li key={it.id} className="flex items-center gap-3 sm:gap-4 rounded-2xl border border-slate-200 p-3">
                <img src={r?.url ?? it.preview} alt="" className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-slate-100 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{it.file.name}</p>
                  {it.status === 'pending' && <p className="text-xs text-slate-500">Procesando…</p>}
                  {it.status === 'error' && <p className="text-xs text-rose-600">{it.error}</p>}
                  {r && (
                    <p className="text-xs text-slate-600">
                      {formatBytes(it.file.size)} → <strong className="text-slate-900">{formatBytes(r.blob.size)}</strong>
                      {!bigger && <span className="text-emerald-700"> (−{Math.round((1 - r.blob.size / it.file.size) * 100)}%)</span>}
                      <span className="text-slate-400"> · {r.width}×{r.height} · {r.format.toUpperCase()}</span>
                    </p>
                  )}
                  {bigger && <p className="text-xs text-amber-700">Esta imagen ya estaba optimizada: conviene usar la original.</p>}
                </div>
                {r && (
                  <button
                    type="button"
                    onClick={() => downloadBlob(r.blob, outName(it.file.name, r.format))}
                    aria-label={`Descargar ${outName(it.file.name, r.format)}`}
                    className="w-10 h-10 shrink-0 rounded-xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800"
                  >
                    <Download size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(it.id)}
                  aria-label={`Quitar ${it.file.name}`}
                  className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </ToolModal>
  );
};

export default ImageCompressorTool;
