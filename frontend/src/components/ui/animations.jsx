import { motion } from 'framer-motion';

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
};

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

export const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export const tapScale = { scale: 0.96 };
export const hoverLift = { y: -4, scale: 1.01 };

export function MotionGroup({ children, className = '', ...rest }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function MotionItem({ children, className = '', as = 'div', ...rest }) {
  const Component = motion[as] || motion.div;
  return (
    <Component variants={item} whileHover={hoverLift} whileTap={tapScale} className={className} {...rest}>
      {children}
    </Component>
  );
}
