import { motion } from "framer-motion";
import type { HTMLAttributes, ReactNode } from "react";

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  strong?: boolean;
  hover?: boolean;
  delay?: number;
}

export default function GlassCard({ children, strong, hover = true, delay = 0, className = "", ...rest }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover ? { y: -3 } : undefined}
      className={`${strong ? "glass-strong" : "glass"} rounded-2xl p-5 transition-shadow ${className}`}
      {...(rest as any)}
    >
      {children}
    </motion.div>
  );
}
