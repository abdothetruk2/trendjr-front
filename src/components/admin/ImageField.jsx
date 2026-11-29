import React, { useEffect, useId, useRef, useState } from 'react';
import { Cloud, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import ProductImage from '../ProductImage';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getImageUrl, isExternalUrl } from '../../utils/product';
import i18n from '../../i18n';

const t = (key, options) => i18n.t(key, { ns: 'admin', ...options });

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const ALLOWED_MEDIA_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];
export const MAX_IMAGE_MB = 10; // same limits as the API
export const MAX_VIDEO_MB = 50;

// Uploads one image or video file (POST /api/admin/uploads) and returns its stored path:
// "uploads/abc.jpg" (backend disk) or a https://res.cloudinary.com/… URL (Cloudinary).
// Throws an Error with a readable message.
// allowVideo: false for single images (main product image, category image).
export async function uploadMedia(file, { allowVideo = true } = {}) {
  // Some systems report .mov files with an empty type
  const type = file.type || (/\.mov$/i.test(file.name) ? 'video/quicktime' : '');
  const isVideo = ALLOWED_VIDEO_TYPES.includes(type);
  if (!ALLOWED_IMAGE_TYPES.includes(type) && !(allowVideo && isVideo)) {
    throw new Error(t(allowVideo ? 'gallery.wrongType' : 'image.wrongType', { name: file.name }));
  }
  const maxMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
  if (file.size > maxMb * 1024 * 1024) throw new Error(t('image.tooLarge', { name: file.name, max: maxMb }));
  try {
    const res = await api.post('/api/admin/uploads', file, {
      headers: { 'Content-Type': type },
      timeout: isVideo ? 300000 : 60000,
    });
    return res.data.path;
  } catch (err) {
    throw new Error(getErrorMessage(err));
  }
}

export const uploadImage = (file) => uploadMedia(file, { allowVideo: false });

// Where uploads are stored ("cloudinary" | "local"), asked once per page load
let storageStatus = null;
export function useUploadStorage() {
  const [status, setStatus] = useState(storageStatus);
  useEffect(() => {
    if (storageStatus) return undefined;
    let alive = true;
    api.get('/api/admin/uploads/status')
      .then((res) => { storageStatus = res.data?.storage || 'local'; })
      .catch(() => { storageStatus = 'local'; })
      .finally(() => { if (alive) setStatus(storageStatus); });
    return () => { alive = false; };
  }, []);
  return status;
}

export function StorageNote() {
  const storage = useUploadStorage();
  if (!storage) return null;
  return (
    <p className="flex items-start gap-1.5 text-[11px] text-slate-400">
      <Cloud className={`mt-px h-3.5 w-3.5 shrink-0 ${storage === 'cloudinary' ? 'text-sky-500' : ''}`} aria-hidden="true" />
      {storage === 'cloudinary' ? t('image.storageCloud') : t('image.storageLocal')}
    </p>
  );
}

// Image picker (photos only): upload a file (POST /api/admin/uploads) or paste a URL / media path.
// `value` is what gets saved in the product or category ("uploads/abc.jpg", "media/x.jpg", "https://…").
export default function ImageField({ value, onChange, label, error }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const pathId = useId();
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function upload(file) {
    if (!file) return;
    setUploading(true);
    try {
      onChange(await uploadImage(file));
      toast.success(t('image.uploaded'));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    upload(e.dataTransfer.files?.[0]);
  }

  return (
    <div className="@container">
      <p className="mb-1.5 block text-xs font-bold text-slate-600">{label ?? t('image.label')}</p>
      {/* Side by side only when this field itself is wide enough (not the screen) */}
      <div className="flex flex-col gap-4 @md:flex-row">
        <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {value ? (
            <ProductImage src={getImageUrl(value)} fallbackSrc={isExternalUrl(value) ? value : ''} alt={t('image.preview')} fit="contain" className="h-full w-full" />
          ) : (
            <div className="grid h-full place-items-center text-slate-300">
              <ImagePlus className="h-9 w-9" aria-hidden="true" />
            </div>
          )}
          {uploading && (
            <div className="absolute inset-0 grid place-items-center bg-white/80" role="status">
              <Loader2 className="h-6 w-6 animate-spin text-primary-500" aria-hidden="true" />
              <span className="sr-only">{t('image.uploading')}</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
              dragging ? 'border-primary-400 bg-primary-50' : 'border-slate-200 bg-white'
            }`}
          >
            <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
            <p className="text-xs text-slate-500">{t('image.drop')}</p>
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="btn-outline btn-sm">
              {uploading ? t('image.uploading') : t('image.choose')}
            </button>
            <p className="text-[11px] text-slate-400">{t('image.formats', { max: MAX_IMAGE_MB })}</p>
            <input
              ref={inputRef}
              type="file"
              accept={ALLOWED_IMAGE_TYPES.join(',')}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </div>

          <div>
            <label htmlFor={pathId} className="mb-1 block text-[11px] font-semibold text-slate-500">{t('image.orUrl')}</label>
            <div className="flex gap-2">
              <input
                id={pathId}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={t('image.urlPlaceholder')}
                className="input"
                aria-invalid={error ? true : undefined}
              />
              {value && (
                <button type="button" onClick={() => onChange('')} className="btn-outline px-3" aria-label={t('image.remove')}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            {error && <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>}
          </div>
          <StorageNote />
        </div>
      </div>
    </div>
  );
}
