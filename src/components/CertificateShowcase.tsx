import { Award, CheckCircle2, FileBadge2, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { getSubdomainUrl } from '@/lib/config/domains';

interface CertificateShowcaseProps {
  locale: string;
}

const CERT_COPY = {
  en: {
    kicker: 'Flagship Program Credential',
    title: 'Certificate of Participation',
    subtitle:
      'Every student who completes the 365-Day Guided Program receives a personalized Certificate of Participation issued by Digital Art House — proving hands-on mastery of modern digital store systems.',
    docIssuer: 'Digital Art House',
    docAcademy: 'Podsy Pro Academy',
    docLabel: 'Official Certificate of Participation',
    docPresentedTo: 'This certifies that',
    docStudentPlaceholder: 'Your Full Name',
    docBody:
      'has successfully completed the 365-Day Automated Digital Art Store Program, covering product creation workflows, marketplace positioning, listing optimization, and store operations.',
    docDateLabel: 'Date Issued',
    docIdLabel: 'Credential ID',
    docVerifyLabel: 'Digital Verification',
    docSignLabel: 'Program Director',
    highlights: [
      {
        title: 'Unique Credential ID',
        desc: 'Individually numbered certificate tied directly to your verified student record.',
      },
      {
        title: 'Portfolio & LinkedIn Ready',
        desc: 'High-resolution digital document ready to attach to client proposals, agencies, and social profiles.',
      },
      {
        title: 'Digital Art House Issued',
        desc: 'Issued directly by Digital Art House - Podsy Pro Academy upon completion.',
      },
      {
        title: 'Included With Enrollment',
        desc: 'Zero extra certification fees — automatically unlocked when you finish your program track.',
      },
    ],
    legalNote:
      'Transparency note: This is a private Certificate of Participation recognizing program completion, not an academic diploma or government degree.',
    cta: 'Enroll & Earn Your Certificate',
  },
  tr: {
    kicker: 'Programın Öne Çıkan Değeri',
    title: 'Katılım Sertifikası',
    subtitle:
      '365 Günlük Rehber Programı tamamlayan her öğrenci, Digital Art House tarafından düzenlenen kişiye özel Katılım Sertifikasına hak kazanır. Bu belge, uçtan uca dijital mağaza kurulum ve otomasyon sürecini tamamladığınızı belgeler.',
    docIssuer: 'Digital Art House',
    docAcademy: 'Podsy Pro Academy',
    docLabel: 'Katılım Sertifikası',
    docPresentedTo: 'Bu belge aşağıda adı geçen katılımcıya verilmiştir',
    docStudentPlaceholder: 'Adınız Soyadınız',
    docBody:
      '365 Günlük Otomatik Dijital Sanat Mağazası Programını; ürün üretim akışları, pazaryeri konumlandırma, listeleme optimizasyonu ve mağaza yönetimi modüllerini tamamlayarak başarıyla bitirmiştir.',
    docDateLabel: 'Veriliş Tarihi',
    docIdLabel: 'Sertifika No',
    docVerifyLabel: 'Dijital Doğrulama',
    docSignLabel: 'Program Direktörü',
    highlights: [
      {
        title: 'Benzersiz Sertifika Numarası',
        desc: 'Doğrudan doğrulanmış öğrenci kaydınıza bağlı, kişiye özel seri numaralı belge.',
      },
      {
        title: 'Portföy ve LinkedIn Uyumlu',
        desc: 'Yüksek çözünürlüklü dijital tasarım; özgeçmiş, LinkedIn ve müşteri sunumlarınızda paylaşmaya hazır.',
      },
      {
        title: 'Digital Art House Onaylı',
        desc: 'Program sonunda Digital Art House - Podsy Pro Academy tarafından düzenlenir.',
      },
      {
        title: 'Üyeliğe Ücretsiz Dâhil',
        desc: 'Ek sertifika ücreti yoktur; programınızı tamamladığınızda ücretsiz olarak tanımlanır.',
      },
    ],
    legalNote:
      'Şeffaflık notu: Bu belge program tamamlama başarısını belgeleyen özel bir Katılım Sertifikasıdır; akademik diploma veya üniversite derecesi değildir.',
    cta: 'Kayıt Ol ve Sertifikanı Kazan',
  },
  id: {
    kicker: 'Nilai Utama Program',
    title: 'Certificate of Participation',
    subtitle:
      'Setiap siswa yang menyelesaikan Program Terpandu 365 Hari berhak menerima Certificate of Participation yang diterbitkan oleh Digital Art House sebagai bukti penguasaan sistem toko digital.',
    docIssuer: 'Digital Art House',
    docAcademy: 'Podsy Pro Academy',
    docLabel: 'Certificate of Participation',
    docPresentedTo: 'Diberikan dengan bangga kepada',
    docStudentPlaceholder: 'Nama Lengkap Anda',
    docBody:
      'telah berhasil menyelesaikan Program Toko Seni Digital Otomatis 365 Hari, mencakup alur produksi produk, riset marketplace, optimasi listing, dan operasional toko.',
    docDateLabel: 'Tanggal Terbit',
    docIdLabel: 'ID Sertifikat',
    docVerifyLabel: 'Verifikasi Digital',
    docSignLabel: 'Direktur Program',
    highlights: [
      {
        title: 'ID Kredensial Unik',
        desc: 'Nomor sertifikat khusus yang terhubung langsung ke akun siswa terverifikasi Anda.',
      },
      {
        title: 'Siap untuk Portofolio & LinkedIn',
        desc: 'Dokumen digital resolusi tinggi yang siap dilampirkan di CV, LinkedIn, maupun profil bisnis.',
      },
      {
        title: 'Resmi Digital Art House',
        desc: 'Diterbitkan langsung oleh Digital Art House - Podsy Pro Academy saat program selesai.',
      },
      {
        title: 'Sudah Termasuk di Paket',
        desc: 'Tanpa biaya tambahan — langsung terbuka setelah Anda menyelesaikan seluruh modul program.',
      },
    ],
    legalNote:
      'Catatan transparansi: Sertifikat ini adalah Certificate of Participation non-akademik sebagai bukti penyelesaian program, bukan ijazah resmi pemerintah.',
    cta: 'Daftar & Raih Sertifikat Anda',
  },
};

export function CertificateShowcase({ locale }: CertificateShowcaseProps) {
  const c = CERT_COPY[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

  return (
    <section
      id="certificate"
      className="relative overflow-hidden border-y border-[#F1641E]/20 bg-[#141417] text-white"
    >
      {/* Ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-[#F1641E]/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-400/15 blur-[100px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Prestige Certificate Document Mockup */}
          <div className="lg:col-span-7">
            <div className="group relative rounded-3xl border-[5px] border-[#0F2038] bg-gradient-to-br from-[#FDFBF6] via-[#F7F2E6] to-[#ECE4D3] p-2.5 shadow-[0_32px_90px_-24px_rgba(15,32,56,0.55)] transition-transform duration-500 hover:-translate-y-1 sm:p-4">
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#B8903D]/80 px-6 py-7 text-[#0F2038] sm:px-9 sm:py-9">
                {/* Inner architectural hairline */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#0F2038]/15"
                />

                {/* Canvas-fitted transparent brand logo watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10"
                >
                  <img
                    src="/brand/logo-light.svg"
                    alt=""
                    className="w-full max-w-[88%] select-none object-contain opacity-[0.065]"
                  />
                </div>

                {/* Decorative corner accents */}
                <span aria-hidden="true" className="absolute left-3.5 top-3.5 h-5 w-5 border-l-2 border-t-2 border-[#0F2038]" />
                <span aria-hidden="true" className="absolute right-3.5 top-3.5 h-5 w-5 border-r-2 border-t-2 border-[#0F2038]" />
                <span aria-hidden="true" className="absolute bottom-3.5 left-3.5 h-5 w-5 border-b-2 border-l-2 border-[#0F2038]" />
                <span aria-hidden="true" className="absolute bottom-3.5 right-3.5 h-5 w-5 border-b-2 border-r-2 border-[#0F2038]" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#B8903D]/40 pb-5">
                  <div className="flex items-center gap-3">
                    <img
                      src="/brand/logo-light.svg"
                      alt="Digital Art House - Podsy Pro Academy"
                      className="h-8 w-auto object-contain sm:h-9"
                    />
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0F2038]">
                      {c.docIssuer} — {c.docAcademy}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#8F6A20]">
                      <ShieldCheck className="h-3 w-3 text-[#D95A16]" aria-hidden="true" />
                      {c.docVerifyLabel}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 py-7 text-center sm:py-9">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#8F6A20]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D95A16]" aria-hidden="true" />
                    {c.docLabel}
                  </p>
                  <p className="mt-4 font-serif text-xs italic text-[#8F6A20]">{c.docPresentedTo}</p>
                  <p className="mt-2 font-serif text-3xl font-extrabold tracking-tight text-[#0F2038] sm:text-4xl">
                    {c.docStudentPlaceholder}
                  </p>
                  <div className="relative mx-auto mt-3 flex items-center justify-center">
                    <div className="h-px w-52 bg-gradient-to-r from-transparent via-[#B8903D] to-transparent" />
                    <span
                      aria-hidden="true"
                      className="absolute h-[3px] w-10 rounded-full bg-[#D95A16]"
                    />
                  </div>
                  <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-[#475060] sm:text-sm">
                    {c.docBody}
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-end justify-between gap-6 border-t border-[#0F2038]/15 pt-5">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8F6A20]">
                      {c.docSignLabel} · Certifying Authority
                    </p>
                    <p className="mt-1 font-serif text-base font-bold italic text-[#0F2038]">
                      Digital Art House
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono text-[9px] uppercase tracking-wider text-[#525C6C]">
                        {c.docIdLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#0F2038] tabular-nums">
                        PODSY-2026-0001
                      </p>
                    </div>
                    <span className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border-2 border-[#0F2038] bg-[#FCF9F2] text-[#0F2038]">
                      <QrCode className="h-7 w-7" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Value Narrative & Highlights */}
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A4C]">
              <FileBadge2 className="h-4 w-4" aria-hidden="true" />
              {c.kicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-[-0.025em] text-white sm:text-4xl lg:text-[42px]">
              {c.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-300 sm:text-base">
              {c.subtitle}
            </p>

            <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              {c.highlights.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/35 hover:bg-white/[0.07]"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#F1641E]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={getSubdomainUrl('join')}
                className="btn-shimmer inline-flex items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(241,100,30,0.6)] transition hover:-translate-y-0.5 hover:bg-[#D95314]"
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                {c.cta}
              </a>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-neutral-500">
              {c.legalNote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
