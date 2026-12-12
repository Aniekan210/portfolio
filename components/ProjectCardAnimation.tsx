"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function ProjectCardAnimation({ index, children }: { index: number; children: ReactNode }) {
  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
    >
      {children}
    </motion.div>
  );
}
