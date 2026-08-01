import { motion } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "ghost" | "outline";
  size?: "sm" | "md";
}

export default function Button({ children, variant = "primary", size = "md", className = "", ...rest }: Props) {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus-visible:outline-2";
  const sizes = size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-sm";
  const variants: Record<string, string> = {
    primary: "text-white shadow-lg shadow-violet-500/20",
    ghost: "bg-transparent hover:bg-white/5 text-current",
    outline: "border border-white/10 hover:border-white/20 bg-white/[0.02]",
  };

  const style =
    variant === "primary"
      ? { backgroundImage: "linear-gradient(90deg, var(--color-violet), var(--color-cyan))" }
      : undefined;

  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      style={style}
      className={`${base} ${sizes} ${variants[variant]} ${className}`}
      {...(rest as any)}
    >
      {children}
    </motion.button>
  );
}
