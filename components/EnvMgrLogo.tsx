import React from 'react';
import { cn } from '@/lib/utils';

interface EnvMgrLogoProps {
  className?: string;
}

const ASCII_LOGO = `███████╗███╗   ██╗██╗   ██╗███╗   ███╗ ██████╗ ██████╗ 
██╔════╝████╗  ██║██║   ██║████╗ ████║██╔════╝ ██╔══██╗
█████╗  ██╔██╗ ██║██║   ██║██╔████╔██║██║  ███╗██████╔╝
██╔══╝  ██║╚██╗██║╚██╗ ██╔╝██║╚██╔╝██║██║   ██║██╔══██╗
███████╗██║ ╚████║ ╚████╔╝ ██║ ╚═╝ ██║╚██████╔╝██║  ██║
╚══════╝╚═╝  ╚═══╝  ╚═══╝  ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝`;

export function EnvMgrLogo({ className }: EnvMgrLogoProps) {
  return (
    <pre
      className={cn(
        'font-mono text-[3.5px] leading-[1.05] text-primary select-none whitespace-pre',
        className
      )}
      aria-label="EnvMgr"
    >
      {ASCII_LOGO}
    </pre>
  );
}
