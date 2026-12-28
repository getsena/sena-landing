'use client'

import Script from 'next/script'

// The widget is served from /public and talks only to /api/nino; no credentials reach the browser.
export default function NinoChatInit() {
  return (
    <>
      <Script src="/nino/landing.js" strategy="lazyOnload" />
      <Script id="nino-chat-init" strategy="lazyOnload">
        {`
          (function check() {
            if (typeof NinoChat !== 'undefined') {
              NinoChat.init({
                endpoint: '/api/nino',
                agentName: 'Sena',
                theme: 'light',
                offsetBottom: 100,
                offsetSide: 34,
              });
            } else {
              setTimeout(check, 200);
            }
          })();
        `}
      </Script>
    </>
  )
}
