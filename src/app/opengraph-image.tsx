import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Podsy Pro Digital Art Academy — 365-Day Guided App & 30+ Product Generators';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#212121',
          padding: '64px 72px',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: '#F1641E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                fontWeight: 800,
                color: '#FFFFFF',
              }}
            >
              P
            </div>
            <div style={{ display: 'flex', fontSize: '32px', fontWeight: 800 }}>
              Podsy&nbsp;<span style={{ color: '#F1641E' }}>Pro</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '10px 22px',
              borderRadius: '999px',
              background: 'rgba(241, 100, 30, 0.16)',
              border: '1px solid rgba(241, 100, 30, 0.45)',
              color: '#FDB996',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            Founder Pricing · 100 Seats Only
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div style={{ fontSize: '60px', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.02em' }}>
            Build your global digital store from zero.
          </div>
          <div style={{ fontSize: '26px', color: '#D4D4D4', lineHeight: 1.4 }}>
            365-Day Guided App · 30+ Product Generators · 100 Winning Niches · Mockups &amp; Listing Wizard
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #3A3A3A', paddingTop: '28px' }}>
          <div style={{ display: 'flex', gap: '48px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '36px', fontWeight: 800, color: '#F1641E' }}>100</span>
              <span style={{ fontSize: '16px', color: '#A3A3A3' }}>Founding Seats</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '36px', fontWeight: 800, color: '#FFFFFF' }}>365 Days</span>
              <span style={{ fontSize: '16px', color: '#A3A3A3' }}>Guided App</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '36px', fontWeight: 800, color: '#FFFFFF' }}>80%+</span>
              <span style={{ fontSize: '16px', color: '#A3A3A3' }}>Margin Target</span>
            </div>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 600, color: '#A3A3A3' }}>podsy.pro</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
