
import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { cn } from '../../lib/utils';

interface LogoProps {
  className?: string;
  isCollapsed?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className, isCollapsed = false }) => {
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [30, -30]), { stiffness: 100, damping: 30 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-30, 30]), { stiffness: 100, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div className={cn("flex items-center gap-3 font-sans font-black text-xl group select-none", className)}>
      {/* 3D Cube Logo */}
      <div
        className="relative flex items-center justify-center shrink-0 w-8 h-8"
        style={{ perspective: '200px' }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          style={{
            rotateX: isHovered ? rotateX : 0,
            rotateY: isHovered ? rotateY : 0,
            transformStyle: 'preserve-3d',
          }}
          animate={{ rotateY: isHovered ? undefined : [0, 360] }}
          transition={{ rotateY: { duration: 20, repeat: Infinity, ease: 'linear' } }}
          className="relative w-5 h-5"
        >
          {[
            { rotateY: 0,    translateZ: 10 },
            { rotateY: 180,  translateZ: 10 },
            { rotateY: 90,   translateZ: 10 },
            { rotateY: -90,  translateZ: 10 },
            { rotateX: 90,   translateZ: 10 },
            { rotateX: -90,  translateZ: 10 },
          ].map((face, i) => (
            <div
              key={i}
              className="absolute inset-0 border border-blue-500/40 bg-blue-500/5"
              style={{
                transform: `rotateX(${face.rotateX ?? 0}deg) rotateY(${face.rotateY ?? 0}deg) translateZ(${face.translateZ}px)`,
                backfaceVisibility: 'visible',
              }}
            />
          ))}

          {/* Central glowing core */}
          <motion.div
            className="absolute inset-0 m-auto w-2 h-2 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-sm shadow-[0_0_8px_rgba(34,211,238,0.8)]"
            animate={{
              scale: isHovered ? [1, 1.3, 1] : 1,
              rotate: isHovered ? 45 : 0,
            }}
            transition={{
              scale: { duration: 1.5, repeat: Infinity },
              rotate: { duration: 0.4 },
            }}
            style={{ transform: 'translateZ(0px)' }}
          />
        </motion.div>

        {/* Ambient glow */}
        <motion.div
          className="absolute inset-0 bg-blue-500/10 rounded-full blur-md -z-10"
          animate={{ scale: isHovered ? 1.8 : 1, opacity: isHovered ? 0.5 : 0.2 }}
        />
      </div>

      {!isCollapsed && (
        <span className="tracking-tight leading-none overflow-hidden animate-in fade-in slide-in-from-left-2 duration-300">
          Tec<span className="text-primary">bron</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
