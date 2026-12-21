import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { AdminAcademyClient } from '@/components/AdminAcademyClient';
import type { Course, Lesson } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminAcademyPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [{ data: courses }, { data: lessons }] = await Promise.all([
    admin.from('courses').select('*').order('sort_order', { ascending: true }),
    admin.from('lessons').select('*').order('sort_order', { ascending: true }),
  ]);

  return (
    <AdminAcademyClient
      initialCourses={(courses || []) as Course[]}
      initialLessons={(lessons || []) as Lesson[]}
    />
  );
}
