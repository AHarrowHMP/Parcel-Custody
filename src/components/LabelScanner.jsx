import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function LabelScanner({ open, onOpenChange, onDetected }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    let timer = null;

    const start = async () => {
      setMessage("");
      if (!("BarcodeDetector" in window)) {
        setMessage("This device cannot read barcodes in the browser. Type the reference instead.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const detector = new window.BarcodeDetector();
        const scan = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              onDetected(codes[0].rawValue);
              onOpenChange(false);
              return;
            }
          } catch {
            // A dropped frame should not stop the scan loop.
          }
          timer = setTimeout(scan, 350);
        };
        scan();
      } catch {
        setMessage("Camera access was refused. Type the reference instead.");
      }
    };

    start();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-none border-2 border-gov-black">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Camera className="h-5 w-5 text-gov-blue" />
            Scan the parcel label
          </DialogTitle>
          <DialogDescription>
            Hold the barcode or QR label inside the frame. The reference fills in automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="relative aspect-square w-full overflow-hidden bg-gov-black">
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-8 border-2 border-white/80" />
        </div>
        {message && (
          <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-sm text-gov-black">{message}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}