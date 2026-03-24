import React from 'react';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  animation?: 'fade-up' | 'scale-in' | 'fade-in';
}

const animationClasses: Record<string, { initial: string; visible: string }> = {
  'fade-up': {
    initial: 'opacity-0 translate-y-8',
    visible: 'opacity-100 translate-y-0',
  },
  'scale-in': {
    initial: 'opacity-0 scale-95',
    visible: 'opacity-100 scale-100',
  },
  'fade-in': {
    initial: 'opacity-0',
    visible: 'opacity-100',
  },
};

export const AnimateOnScroll: React.FC<Props> = ({
  children, className = '', delay = 0, animation = 'fade-up'
}) => {
  const { ref, isVisible } = useScrollAnimation(0.1);
  const anim = animationClasses[animation];

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${isVisible ? anim.visible : anim.initial} ${className}`}
      style={{
        transitionDelay: `${delay}ms`,
        willChange: isVisible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
};