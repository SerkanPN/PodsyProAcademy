import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import {
  AdminProgressClient,
  type StudentProgressRow,
} from '@/components/AdminProgressClient';
import type { CertificateRecord } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminProgressPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [profilesRes, lessonsCountRes, progressRes, certsRes] = await Promise.all([
    admin
      .from('profiles')
      .select('id, full_name, email, role, account_status')
      .order('created_at', { ascending: false }),
    admin.from('lessons').select('id', { count: 'exact', head: true }).eq('is_published', true),
    admin.from('lesson_progress').select('user_id, is_completed').eq('is_completed', true),
    admin.from('certificates').select('*').order('issued_at', { ascending: false }),
  ]);

  const missingCertTable =
    certsRes.error?.code === '42P01' || certsRes.error?.code === 'PGRST205';

  const completedByUser = new Map<string, number>();
  for (const row of progressRes.data || []) {
    completedByUser.set(row.user_id, (completedByUser.get(row.user_id) || 0) + 1);
  }

  const certByUser = new Map<string, CertificateRecord>();
  if (!missingCertTable) {
    for (const c of (certsRes.data || []) as CertificateRecord[]) {
      if (!certByUser.has(c.user_id)) certByUser.set(c.user_id, c);
    }
  }

  const rows: StudentProgressRow[] = (profilesRes.data || []).map((p) => ({
    id: p.id,
    full_name: p.full_name || '',
    email: p.email || '',
    role: p.role,
    account_status: p.account_status || 'active',
    completedLessons: completedByUser.get(p.id) || 0,
    certificate: certByUser.get(p.id) || null,
  }));

  return (
    <AdminProgressClient
      initialRows={rows}
      totalPublishedLessons={lessonsCountRes.count ?? 0}
      certificatesReady={!missingCertTable}
      verifyBaseUrl={getSubdomainUrl('root', '')}
    />
  );
}
