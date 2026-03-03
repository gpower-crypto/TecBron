import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface CubeHeroProps {
  background?: boolean;
}

const CubeHero: React.FC<CubeHeroProps> = ({ background = false }) => {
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

  const size = background ? 600 : 192;
  const cubeSize = background ? 300 : 96;
  const faceZ = background ? 150 : 48;
  const coreSize = background ? 'w-20 h-20' : 'w-8 h-8';
  const dotSize = background ? 'w-8 h-8' : 'w-4 h-4';

  return (
    <div
      className="relative flex items-center justify-center cursor-pointer"
      style={{
        width: size,
        height: size,
        perspective: background ? '2000px' : '1000px',
        opacity: background ? 0.55 : 1,
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        style={{
          rotateX: isHovered ? rotateX : 0,
          rotateY: isHovered ? rotateY : 0,
          transformStyle: 'preserve-3d',
          width: cubeSize,
          height: cubeSize,
          position: 'relative',
        }}
        animate={{ rotateY: isHovered ? undefined : [0, 360] }}
        transition={{ rotateY: { duration: background ? 30 : 20, repeat: Infinity, ease: 'linear' } }}
      >
        {[
          { rotateY: 0,    translateZ: faceZ },
          { rotateY: 180,  translateZ: faceZ },
          { rotateY: 90,   translateZ: faceZ },
          { rotateY: -90,  translateZ: faceZ },
          { rotateX: 90,   translateZ: faceZ },
          { rotateX: -90,  translateZ: faceZ },
        ].map((face, i) => (
          <motion.div
            key={i}
            className={`absolute inset-0 border border-blue-400/60 bg-blue-500/10 flex items-center justify-center`}
            style={{
              transform: `rotateX(${face.rotateX ?? 0}deg) rotateY(${face.rotateY ?? 0}deg) translateZ(${face.translateZ}px)`,
              backfaceVisibility: 'visible',
            }}
          >
            <div className={`${dotSize} rounded-full bg-cyan-500/20 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]`} />
          </motion.div>
        ))}

        <motion.div
          className={`absolute inset-0 m-auto ${coreSize} bg-gradient-to-br from-cyan-400 to-blue-600 rounded-sm shadow-[0_0_30px_rgba(34,211,238,0.8)]`}
          animate={{
            scale: isHovered ? [1, 1.2, 1] : 1,
            rotate: isHovered ? 45 : 0,
          }}
          transition={{
            scale: { duration: 2, repeat: Infinity },
            rotate: { duration: 0.5 },
          }}
          style={{ transform: 'translateZ(0px)' }}
        />
      </motion.div>

      {/* Ambient Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(background ? 12 : 6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-cyan-400 rounded-full"
            animate={{
              x: [Math.random() * 200 - 100, Math.random() * 400 - 200],
              y: [Math.random() * 200 - 100, Math.random() * 400 - 200],
              opacity: [0, 1, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{
              duration: 2 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
            style={{ left: '50%', top: '50%' }}
          />
        ))}
      </div>

      <motion.div
        className="absolute inset-0 bg-blue-500/10 rounded-full blur-3xl -z-10"
        animate={{
          scale: isHovered ? 1.5 : 1,
          opacity: isHovered ? 0.4 : 0.2,
        }}
      />
    </div>
  );
};

export default CubeHero;
