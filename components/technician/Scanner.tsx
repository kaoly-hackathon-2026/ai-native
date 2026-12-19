"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { play } from "@/lib/sound";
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
          play("scan");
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

  const icon: Record<NonNullable<typeof problem>, IconName> = { unsupported: "scan", refused: "close", unknown: "scan" };
  const camera = problem !== "unsupported" && problem !== "refused";

  return (
    <div role="dialog" aria-modal="true" aria-label={t("Scan a machine", "Scanner une machine")} className="fixed inset-0 z-50 flex animate-fade flex-col overflow-y-auto bg-page">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 p-5 pt-8">
        <h2 className="text-3xl font-medium tracking-tight text-balance">{t("Scan the label on the machine", "Scannez l'étiquette de la machine")}</h2>
        {camera && (
          <div className="relative aspect-square w-full overflow-hidden rounded-[2.5rem] bg-surface shadow-float">
            <video ref={video} muted playsInline className="size-full object-cover" />
            {/* Where to aim: four corners, and a line that sweeps while the camera looks. */}
            <div aria-hidden className="pointer-events-none absolute inset-[14%]">
              <span className="absolute top-0 left-0 size-10 rounded-tl-3xl border-t-4 border-l-4 border-page" />
              <span className="absolute top-0 right-0 size-10 rounded-tr-3xl border-t-4 border-r-4 border-page" />
              <span className="absolute bottom-0 left-0 size-10 rounded-bl-3xl border-b-4 border-l-4 border-page" />
              <span className="absolute right-0 bottom-0 size-10 rounded-br-3xl border-r-4 border-b-4 border-page" />
              <span className="scan-line absolute inset-x-2 top-0 h-0.5 rounded-full bg-page shadow-[0_0_12px_2px_rgb(255_255_255/0.7)]" />
            </div>
          </div>
        )}
        {!camera && (
          <div aria-hidden className="hatch relative grid aspect-[4/3] w-full place-items-center rounded-[2.5rem] bg-surface text-muted">
            <span className="grid size-20 place-items-center rounded-full bg-page shadow-card">
              <Icon name={problem ? icon[problem] : "scan"} size={36} />
            </span>
          </div>
        )}
        {problem ? (
          <p role="status" className="animate-rise text-xl text-pretty">
            {message[problem]}
          </p>
        ) : (
          <p className="text-lg text-muted">{t("Hold the label inside the frame.", "Gardez l'étiquette dans le cadre.")}</p>
        )}
        <Button look="secondary" onClick={onClose} className="mt-auto min-h-16 w-full">
          <Icon name="close" />
          {t("Close", "Fermer")}
        </Button>
      </div>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .scan-line { animation: scan-sweep 2.6s ease-in-out infinite alternate; }
        }
        @keyframes scan-sweep { to { top: calc(100% - 2px); } }
      `}</style>
    </div>
  );
}
