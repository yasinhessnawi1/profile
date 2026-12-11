"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/signal/button";
import { Icon } from "@/components/signal/icon";

// From the blog back into the room. Hidden where the room can't run (no WebGL2).
export function OpenRoomButton({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    try {
      setWebgl(!!document.createElement("canvas").getContext("webgl2"));
    } catch {}
  }, []);

  if (!webgl) return null;
  return (
    <Button
      variant="signal-outline"
      size="sm"
      href={`${locale === "en" ? "" : `/${locale}`}/?room`}
      icon={<Icon name="sparkles" size={14} />}
      aria-label={t("openLab")}
      className={className}
    >
      <span className="max-[620px]:hidden">{t("openLab")}</span>
    </Button>
  );
}
