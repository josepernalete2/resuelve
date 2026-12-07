import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { api } from '../services/api';
import { obtenerSvgRespaldo } from '../utils/visual';

interface Props {
  valor: string;
  onChange: (url: string) => void;
  carpeta: 'recetas' | 'productos';
  etiqueta?: string;
}

/**
 * Redimensiona y comprime la foto en el navegador (máx. 960px JPEG 0.82)
 * antes de enviarla al backend / Supabase Storage.
 */
async function optimizarArchivoImagen(
  file: File,
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const MAX_DIM = 960;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ base64: dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = String(lector.result);
    };
    lector.readAsDataURL(file);
  });
}

export default function SelectorImagenCampo({
  valor,
  onChange,
  carpeta,
  etiqueta = 'Foto (opcional)',
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [modoUrl, setModoUrl] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);

  async function handleArchivo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setSubiendo(true);
      setErrorLocal(null);
      const optimizada = await optimizarArchivoImagen(file);
      const res = await api.subirImagen({
        base64: optimizada.base64,
        mimeType: optimizada.mimeType,
        carpeta,
      });
      onChange(res.url);
    } catch (err) {
      setErrorLocal(
        err instanceof Error ? err.message : 'No se pudo subir la foto.',
      );
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-ink">{etiqueta}</label>
        <button
          type="button"
          onClick={() => setModoUrl((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:underline"
        >
          <Link2 className="w-3.5 h-3.5" />
          {modoUrl ? 'Subir archivo' : 'Pegar enlace URL'}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleArchivo(e)}
        className="hidden"
      />

      {valor.trim() ? (
        <div className="relative rounded-2xl overflow-hidden border border-line bg-cream h-36 group">
          <img
            src={valor}
            alt="Vista previa"
            onError={(ev) => {
              ev.currentTarget.src = obtenerSvgRespaldo('Foto');
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/65 to-transparent flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-white/90 text-xs font-semibold text-[#2F2E2C] hover:bg-white transition-colors"
            >
              Cambiar
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Quitar foto"
              className="p-1.5 rounded-xl bg-terra text-white hover:bg-terra-dark transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : modoUrl ? (
        <input
          type="url"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://ejemplo.com/foto-del-plato.jpg"
          className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm text-ink focus:outline-none focus:border-sage focus:bg-surface"
        />
      ) : (
        <button
          type="button"
          disabled={subiendo}
          onClick={() => inputRef.current?.click()}
          className="w-full py-5 px-4 rounded-2xl border border-dashed border-line-strong bg-cream/60 hover:bg-cream hover:border-sage transition-colors flex flex-col items-center justify-center gap-1.5 text-muted"
        >
          {subiendo ? (
            <>
              <Upload className="w-5 h-5 text-sage animate-bounce" />
              <span className="text-xs font-medium text-ink">
                Optimizando y subiendo foto...
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="w-5 h-5 text-sage" />
              <span className="text-xs font-semibold text-ink">
                Toca para elegir una foto
              </span>
              <span className="text-[11px] text-muted">
                JPG, PNG o WEBP (se optimiza automáticamente)
              </span>
            </>
          )}
        </button>
      )}

      {errorLocal && (
        <p className="text-xs text-terra-dark">{errorLocal}</p>
      )}
    </div>
  );
}
