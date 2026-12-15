import React from 'react';
import { motion } from 'framer-motion';

// Abanico de 5 cartas cuadradas, sin borde. La de arriba es negra con la diana de Miiles; las de atrás usan colores de la marca.
const CAPAS = ['#FEEDED', '#FCB5B9', '#000000', '#4059F1', '#E8ECFE'];
const CENTRO = 2;

interface CardWheelFanProps {
  abierto?: boolean;
  className?: string;
}

export default function CardWheelFan({ abierto = false, className = '' }: CardWheelFanProps) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-[9.5rem] w-[7rem] ${className}`}>
      {CAPAS.map((fondo, i) => {
        const dist = i - CENTRO;
        // Arco largo: se abren a los lados, juntitas, y bajan apenas hacia las orillas.
        const bajada = Math.abs(dist) === 2 ? 6 : Math.abs(dist) === 1 ? 2 : -3;

        return (
          <motion.div
            key={i}
            animate={{
              rotate: abierto ? dist * 4 : 0,
              x: abierto ? dist * 26 : 0,
              y: abierto ? bajada : 0,
              scale: abierto && dist === 0 ? 1.05 : 1,
            }}
            transition={{ type: 'spring', stiffness: 180, damping: 23, mass: 0.8 }}
            style={{ zIndex: 5 - Math.abs(dist), originX: 0.5, originY: 1, background: fondo }}
            className="absolute inset-0 flex items-center justify-center rounded-xl"
          >
            {dist === 0 && <img src="/constructor/diana-miiles.png" alt="" className="h-11 w-11" draggable={false} />}
          </motion.div>
        );
      })}
    </div>
  );
}
