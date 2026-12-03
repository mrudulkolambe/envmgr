'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function UserMenu() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('envmgr_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setEmail(parsed.email || null);
      } catch {
        setEmail(null);
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('envmgr_token');
    localStorage.removeItem('envmgr_user');
    router.replace('/');
  };

  return (
    <div className="flex items-center gap-3">
      {email && <span className="text-sm text-muted-foreground">{email}</span>}
      <Button variant="outline" size="sm" onClick={handleLogout}>
        Logout
      </Button>
    </div>
  );
}
