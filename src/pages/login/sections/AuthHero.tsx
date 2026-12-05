import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ProductPreview } from "./ProductPreview";

const EASE = [0.23, 1, 0.32, 1] as [number, number, number, number];

const COPY = {
  login: {
    heading: "Fikirden projeye, ekiple birlikte.",
    text: "Projeni aç, işleri ekibinle paylaş, her adımı tek yerden takip et.",
  },
  register: {
    heading: "Bir fikirle başla, ekibini kur.",
    text: "Ücretsiz hesabını oluştur. Projene kimin katılacağına sen karar verirsin.",
  },
} as const;

/** Giriş sayfasının tek koreografisi: kelimeler 40ms aralıkla, 0.3em yükselerek belirir */
const RevealHeading: React.FC<{ text: string }> = ({ text }) => {
  const words = text.split(" ");
  return (
    <h1 className="font-display text-headline font-semibold tracking-display text-foreground sm:text-5xl lg:text-hero">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <React.Fragment key={word + i}>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: "0.3em" }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.04 + i * 0.04, ease: EASE }}
            >
              {word}
            </motion.span>{" "}
          </React.Fragment>
        ))}
      </span>
    </h1>
  );
};

export interface AuthHeroProps {
  mode: "login" | "register";
  className?: string;
}

/** Sol sahne: başlık, tek cümle, ürün önizlemesi */
export const AuthHero: React.FC<AuthHeroProps> = ({ mode, className }) => {
  const copy = COPY[mode];
  return (
    <div className={cn("flex w-full flex-col gap-8 text-center lg:text-left", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="space-y-4"
        >
          <RevealHeading text={copy.heading} />
          <p className="mx-auto max-w-measure-tight text-body text-muted-foreground sm:text-base lg:mx-0">
            {copy.text}
          </p>
        </motion.div>
      </AnimatePresence>

      <ProductPreview className="mx-auto hidden max-w-md sm:block lg:mx-0" />
    </div>
  );
};
