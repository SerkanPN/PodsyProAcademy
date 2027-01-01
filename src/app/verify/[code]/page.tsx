import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl } from '@/lib/config/domains';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const normalized = decodeURIComponent(code || '').trim().toUpperCase().slice(0, 64);
  return {
    title: `Certificate Verification ${normalized} | Digital Art House - Podsy Pro Academy`,
    description:
      'Official Digital Art House - Podsy Pro Academy participation certificate verification record.',
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code || '').trim().toUpperCase().slice(0, 64);

  const admin = createAdminClient();
  // STRICTLY non-PII public lookup: never select email, phone, user_id, or notes
  const { data: cert, error } = await admin
    .from('certificates')
    .select('certificate_code, recipient_name, program_title, issued_at, status')
    .eq('certificate_code', normalizedCode)
    .maybeSingle();

  const missingTable = error?.code === '42P01' || error?.code === 'PGRST205';
  const isRevoked = Boolean(cert && cert.status === 'revoked');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0E0E10] px-4 py-16 text-neutral-100">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#151518] p-8 shadow-2xl sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
          <div className="flex flex-col gap-1">
            <img
              src="/brand/logo-dark.svg"
              alt="Digital Art House - Podsy Pro Academy"
              className="h-8 w-auto object-contain object-left"
            />
            <p className="text-[11px] font-medium tracking-wide text-neutral-400">
              Digital Art House — Podsy Pro Academy
            </p>
          </div>
          <Award className="h-6 w-6 text-[#D6B260]" />
        </div>

        <div className="mt-7 text-center">
          {missingTable ? (
            <>
              <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
              <h1 className="mt-4 text-xl font-bold text-white">
                Verification Service Initializing
              </h1>
              <p className="mt-2 text-xs text-neutral-400">
                Doğrulama servisi hazırlanıyor. Lütfen daha sonra tekrar deneyin.
              </p>
            </>
          ) : !cert ? (
            <>
              <XCircle className="mx-auto h-12 w-12 text-rose-500" />
              <h1 className="mt-4 text-2xl font-extrabold text-white">
                Certificate Not Found
              </h1>
              <p className="mt-2 text-sm text-neutral-400">
                No participation certificate matches code{' '}
                <span className="font-mono font-semibold text-white">{normalizedCode}</span>.
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Bu koda ait bir katılım sertifikası bulunamadı.
              </p>
            </>
          ) : isRevoked ? (
            <>
              <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
              <h1 className="mt-4 text-2xl font-extrabold text-amber-300">
                Certificate Revoked
              </h1>
              <p className="mt-2 text-sm text-neutral-300">
                Certificate{' '}
                <span className="font-mono font-semibold text-white">
                  {cert.certificate_code}
                </span>{' '}
                has been revoked and is no longer valid.
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Bu katılım sertifikası iptal edilmiştir ve geçerliliğini yitirmiştir.
              </p>
            </>
          ) : (
            <>
              <span className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                VERIFIED · GEÇERLİ BELGE
              </span>
              <h1 className="mt-5 font-serif text-3xl font-bold text-white">
                {cert.recipient_name}
              </h1>
              <p className="mt-2 text-sm font-medium text-orange-300">{cert.program_title}</p>

              <dl className="mt-7 grid gap-3 rounded-2xl border border-white/10 bg-[#0E0E10] p-5 text-left text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-neutral-500">Certificate Number / Sertifika No</dt>
                  <dd className="mt-1 font-mono font-bold text-white">{cert.certificate_code}</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Issued Date / Düzenlenme Tarihi</dt>
                  <dd className="mt-1 font-mono font-semibold text-white">
                    {new Date(cert.issued_at).toLocaleDateString('en-GB', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Certifying Authority / Onay Mercii</dt>
                  <dd className="mt-1 font-semibold text-white">Digital Art House</dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Academy / Akademi</dt>
                  <dd className="mt-1 font-semibold text-white">
                    Digital Art House — Podsy Pro Academy
                  </dd>
                </div>
              </dl>

              <p className="mt-5 text-[11px] leading-relaxed text-neutral-500">
                This is a digital Certificate of Participation confirming active participation in the
                program. It is not an accredited academic diploma or degree.
              </p>
            </>
          )}
        </div>

        <div className="mt-8 flex items-center justify-center border-t border-white/10 pt-5">
          <Link
            href={getSubdomainUrl('root', '/')}
            className="text-xs font-semibold text-[#F1641E] hover:underline"
          >
            ← podsy.pro
          </Link>
        </div>
      </div>
    </div>
  );
}
