"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => Detector;
  }
}

/** Reads a machine label with the camera where the browser can; elsewhere the phone's own camera app opens the label. */
export function Scanner({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  // Only shown after a tap, so the browser is known here.
  const supported = typeof window !== "undefined" && Boolean(window.BarcodeDetector && navigator.mediaDevices?.getUserMedia);
  const [problem, setProblem] = useState<"unsupported" | "refused" | "unknown" | null>(supported ? null : "unsupported");

  useEffect(() => {
    if (!supported || !window.BarcodeDetector) return;
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    const look = async () => {
      if (stopped || !video.current) return;
      try {
        const [code] = await detector.detect(video.current);
        const path = code ? new URL(code.rawValue, window.location.href).pathname : null;
        if (path?.startsWith("/m/")) {
          router.push(path);
          return;
        }
        if (code) setProblem("unknown");
      } catch {
        // The video is not ready yet: look again.
      }
      timer = setTimeout(look, 250);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then(async (media) => {
        stream = media;
        if (stopped || !video.current) return;
        video.current.srcObject = media;
        await video.current.play();
        void look();
      })
      .catch(() => setProblem("refused"));

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [router, supported]);

  const message = {
    unsupported: t("Open your phone's camera and point it at the label: the machine opens by itself.", "Ouvrez l'appareil photo du téléphone et visez l'étiquette : la machine s'ouvre toute seule."),
    refused: t("The camera is blocked. Use your phone's camera app on the label instead.", "La caméra est bloquée. Utilisez plutôt l'appareil photo du téléphone sur l'étiquette."),
    unknown: t("This code is not a coldflow.ai label.", "Ce code n'est pas une étiquette coldflow.ai."),
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={t("Scan a machine", "Scanner une machine")} className="fixed inset-0 z-50 flex flex-col gap-5 bg-page p-5">
      <h2 className="text-2xl font-medium tracking-tight">{t("Scan the label on the machine", "Scannez l'étiquette de la machine")}</h2>
      {problem !== "unsupported" && problem !== "refused" && (
        <video ref={video} muted playsInline className="aspect-square w-full rounded-card bg-surface object-cover" />
      )}
      {problem && <p className="text-lg">{message[problem]}</p>}
      <Button look="secondary" onClick={onClose} className="mt-auto w-full">
        {t("Close", "Fermer")}
      </Button>
    </div>
  );
}
