'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui';

export function SignOutButton() {
  return <Button type="button" variant="secondary" onClick={() => void signOut({ redirectTo: '/login' })}><LogOut size={15}/>Sign out</Button>;
}
