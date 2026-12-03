'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Theme = 'light' | 'dark' | 'system';

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', prefersDark);
  } else {
    root.classList.toggle('dark', theme === 'dark');
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const saved = (localStorage.getItem('envmgr_theme') as Theme) || 'dark';
    setTheme(saved);
    applyTheme(saved);
  }, []);

  const handleChange = (val: string | null) => {
    const next = (val as Theme) || 'dark';
    setTheme(next);
    localStorage.setItem('envmgr_theme', next);
    applyTheme(next);
  };

  return (
    <Select value={theme} onValueChange={handleChange}>
      <SelectTrigger className="w-[115px] h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="light">
          <span className="flex items-center gap-1.5">
            <Sun className="h-3.5 w-3.5" />
            Light
          </span>
        </SelectItem>
        <SelectItem value="dark">
          <span className="flex items-center gap-1.5">
            <Moon className="h-3.5 w-3.5" />
            Dark
          </span>
        </SelectItem>
        <SelectItem value="system">
          <span className="flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5" />
            System
          </span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
