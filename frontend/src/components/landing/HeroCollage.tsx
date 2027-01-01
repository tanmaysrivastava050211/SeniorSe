import { motion } from "framer-motion";
import { Fan, Laptop, BedDouble, BookOpen, Sparkles, CheckCircle2 } from "lucide-react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

export function HeroCollage() {
  const shouldReduceMotion = useReducedMotion();

  const floatTransition1 = shouldReduceMotion
    ? { duration: 0 }
    : {
        duration: 4,
        repeat: Infinity,
        repeatType: "reverse" as const,
        ease: "easeInOut",
      };

  const floatTransition2 = shouldReduceMotion
    ? { duration: 0 }
    : {
        duration: 5,
        repeat: Infinity,
        repeatType: "reverse" as const,
        ease: "easeInOut",
        delay: 0.5,
      };

  const floatTransition3 = shouldReduceMotion
    ? { duration: 0 }
    : {
        duration: 4.5,
        repeat: Infinity,
        repeatType: "reverse" as const,
        ease: "easeInOut",
        delay: 1,
      };

  const floatTransition4 = shouldReduceMotion
    ? { duration: 0 }
    : {
        duration: 5.5,
        repeat: Infinity,
        repeatType: "reverse" as const,
        ease: "easeInOut",
        delay: 1.5,
      };

  return (
    <div
      data-testid="hero-framer-collage"
      className="relative flex h-full min-h-[300px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-sage-200 bg-gradient-to-br from-primary-50 via-background to-sage-100 p-5 shadow-sm dark:border-ink-700 dark:from-ink-900 dark:via-ink-800 dark:to-sage-900/30"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-800 dark:bg-primary-900/60 dark:text-primary-200">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Senior-Passed Essentials
        </span>
        <span className="flex items-center gap-1 text-[11px] font-medium text-sage-800 dark:text-sage-300">
          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
          Campus Handover Code
        </span>
      </div>

      {/* Floating 4 items collage */}
      <div className="my-auto grid grid-cols-2 gap-3 py-4">
        {/* Item 1: Room Cooler */}
        <motion.div
          animate={shouldReduceMotion ? {} : { y: [-4, 6, -4] }}
          transition={floatTransition1}
          className="group flex items-center gap-3 rounded-xl border border-sage-200 bg-background/95 p-3 shadow-sm backdrop-blur transition hover:border-primary dark:border-ink-700 dark:bg-ink-900/95"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary dark:bg-ink-800 dark:text-primary-300">
            <Fan className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink dark:text-background">
              Room Air Cooler
            </p>
            <p className="text-[11px] font-medium text-sage-700 dark:text-sage-300">
              Hostel Ready • ₹2,800
            </p>
          </div>
        </motion.div>

        {/* Item 2: Student Laptop */}
        <motion.div
          animate={shouldReduceMotion ? {} : { y: [5, -5, 5] }}
          transition={floatTransition2}
          className="group flex items-center gap-3 rounded-xl border border-sage-200 bg-background/95 p-3 shadow-sm backdrop-blur transition hover:border-primary dark:border-ink-700 dark:bg-ink-900/95"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-background dark:bg-primary-700">
            <Laptop className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink dark:text-background">
              Laptop & Gadgets
            </p>
            <p className="text-[11px] font-medium text-sage-700 dark:text-sage-300">
              Tested at Pickup
            </p>
          </div>
        </motion.div>

        {/* Item 3: Rolled Mattress */}
        <motion.div
          animate={shouldReduceMotion ? {} : { y: [-5, 5, -5] }}
          transition={floatTransition3}
          className="group flex items-center gap-3 rounded-xl border border-sage-200 bg-background/95 p-3 shadow-sm backdrop-blur transition hover:border-primary dark:border-ink-700 dark:bg-ink-900/95"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-background">
            <BedDouble className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink dark:text-background">
              Hostel Mattress
            </p>
            <p className="text-[11px] font-medium text-sage-700 dark:text-sage-300">
              Clean • Save 60%
            </p>
          </div>
        </motion.div>

        {/* Item 4: Textbooks */}
        <motion.div
          animate={shouldReduceMotion ? {} : { y: [4, -6, 4] }}
          transition={floatTransition4}
          className="group flex items-center gap-3 rounded-xl border border-sage-200 bg-background/95 p-3 shadow-sm backdrop-blur transition hover:border-primary dark:border-ink-700 dark:bg-ink-900/95"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-background">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink dark:text-background">
              Notes & Textbooks
            </p>
            <p className="text-[11px] font-medium text-sage-700 dark:text-sage-300">
              From ₹99
            </p>
          </div>
        </motion.div>
      </div>

      {/* Trust reassurance banner */}
      <div className="rounded-xl bg-white/70 px-3 py-2 text-center text-[11px] font-medium text-ink-600 backdrop-blur dark:bg-ink-900/70 dark:text-sage-300">
        Direct checkout • Zero off-platform contact • 100% escrow protection
      </div>
    </div>
  );
}
