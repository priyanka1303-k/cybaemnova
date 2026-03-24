import React from 'react';
import logoIcon from '@/assets/logo-icon.png';
import logoFull from '@/assets/logo-full.png';

interface LogoProps {
  variant?: 'icon' | 'full';
  className?: string;
  iconSize?: string; // tailwind w/h class e.g. "w-9 h-9"
}

export const Logo: React.FC<LogoProps> = ({ variant = 'icon', className = '', iconSize = 'w-9 h-9' }) => {
  if (variant === 'full') {
    return <img src={logoFull} alt="Cybaem Tech" className={`h-8 object-contain ${className}`} />;
  }
  return <img src={logoIcon} alt="Cybaem Tech" className={`${iconSize} object-contain ${className}`} />;
};
