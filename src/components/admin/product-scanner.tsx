"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Keyboard, LoaderCircle, ScanBarcode, X } from "lucide-react";
import { adminFetch } from "@/components/admin/admin-client";
import type {
  AdminProduct,
  BarcodeLookup,
  BarcodeSuggestion,
} from "@/components/admin/product-types";
import { isValidBarcode, normalizeBarcode } from "@/lib/barcode";

type Props = {
  onClose: () => void;
  onFound: (product: AdminProduct) => void;
  onMissing: (barcode: string, suggestion: BarcodeSuggestion | null) => void;
};

type ScannerControls = { stop: () => void };

export function ProductScanner({ onClose, onFound, onMissing }: Props) {
  const [mode, setMode] = useState<"usb" | "camera">("usb");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<ScannerControls | null>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (mode === "usb") inputRef.current?.focus();
  }, [mode]);

  useEffect(
    () => () => {
      controlsRef.current?.stop();
      controlsRef.current = null;
    },
    [],
  );

  function stopCamera() {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCameraActive(false);
  }

  async function lookup(raw: string) {
    const barcode = normalizeBarcode(raw);
    if (!barcode) {
      setError("Escaneá o escribí un código");
      return;
    }
    if (!isValidBarcode(barcode)) {
      setError("Código inválido: usá EAN-8, UPC-A (12) o EAN-13");
      inputRef.current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    try {
      const data = await adminFetch<BarcodeLookup>(
        `/api/admin/products/by-barcode/${barcode}`,
      );
      if (data.found) {
        onFound(data.product);
      } else {
        onMissing(barcode, data.suggestion);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo buscar el código");
      inputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    setCameraError("");
    handledRef.current = false;
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      if (!videoRef.current) throw new Error("Video no disponible");
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        videoRef.current,
        (result) => {
          if (!result || handledRef.current) return;
          handledRef.current = true;
          const text = result.getText();
          controlsRef.current?.stop();
          controlsRef.current = null;
          setCameraActive(false);
          void lookup(text);
        },
      );
      controlsRef.current = controls;
      setCameraActive(true);
    } catch {
      setCameraError("No se pudo abrir la cámara. Revisá los permisos del navegador.");
      stopCamera();
    }
  }

  function close() {
    stopCamera();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="surface-card anim-fade-up bottom-nav w-full max-w-lg rounded-t-2xl p-5 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <ScanBarcode size={18} className="accent-text" /> Escanear código de barras
          </h2>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-2 hover:bg-[var(--surface-2)]"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-black/30 p-1">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode("usb");
            }}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold ${
              mode === "usb" ? "btn-primary" : "muted-text"
            }`}
          >
            <Keyboard size={14} /> Lector USB
          </button>
          <button
            type="button"
            onClick={() => setMode("camera")}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold ${
              mode === "camera" ? "btn-primary" : "muted-text"
            }`}
          >
            <Camera size={14} /> Cámara
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-semibold">
            {error}
          </p>
        )}

        {mode === "usb" ? (
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-bold">
              Código escaneado
              <input
                ref={inputRef}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void lookup(code);
                  }
                }}
                autoFocus
                autoComplete="off"
                inputMode="numeric"
                placeholder="Escaneá o escribí y presioná Enter"
                className="input-field mt-1 min-h-11 w-full rounded-lg px-3 font-mono text-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => void lookup(code)}
              disabled={busy}
              className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-60"
            >
              {busy ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" /> Buscando...
                </>
              ) : (
                <>
                  <ScanBarcode size={16} /> Buscar producto
                </>
              )}
            </button>
            <p className="muted-text text-xs">
              Con un lector USB el foco queda acá: al escanear y presionar Enter se
              abre la edición rápida del producto.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <video
              ref={videoRef}
              muted
              playsInline
              className={`aspect-video w-full rounded-xl bg-black ${cameraActive ? "" : "hidden"}`}
            />
            {cameraError && <p className="text-xs font-semibold text-red-400">{cameraError}</p>}
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="btn-outline min-h-11 w-full rounded-xl text-sm font-bold"
              >
                Detener cámara
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
              >
                <Camera size={16} /> Usar cámara
              </button>
            )}
            <p className="muted-text text-xs">
              Se usa la cámara trasera. Al detectar el código se detiene el video y se abre
              la edición o el alta con el código precargado.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
