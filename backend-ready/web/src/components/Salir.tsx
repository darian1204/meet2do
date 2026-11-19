'use client';

import { useRouter } from 'next/navigation';
import { supabaseNavegador } from '@/lib/supabase/navegador';

export default function Salir() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await supabaseNavegador().auth.signOut();
        router.push('/');
        router.refresh();
      }}
      className="text-sm text-suave underline"
    >
      Salir
    </button>
  );
}
