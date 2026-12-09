import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/session';
import AccountNav from '@/components/account-nav';
import { LogoutButton } from '@/components/account-view';

/**
 * Shared frame for the logged-in account pages: name/email on top, section nav, logout.
 * Every page under here also checks the session itself (lib/account.ts) so a direct hit is never served without one.
 */
export default async function AccountAreaLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) redirect('/akun/masuk');
  const { data } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
  const name = (data?.full_name as string | undefined)?.trim();
  return (
    <div className="akun">
      <aside className="akun-side">
        <div className="akun-who">
          <b>{name || 'Akun saya'}</b>
          <span>{user.email}</span>
        </div>
        <AccountNav />
        <div className="akun-out"><LogoutButton /></div>
      </aside>
      <div className="akun-main">{children}</div>
    </div>
  );
}
