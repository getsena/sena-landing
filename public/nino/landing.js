/**
 * Nino Chat — Landing Agent v2
 * Conversational AI widget for landing pages
 *
 * Uso:
 *   <script src="/nino/landing.js"></script>
 *   <script>
 *     NinoChat.init({
 *       endpoint: '/api/nino'
 *     });
 *   </script>
 *
 * The widget never talks to the model provider directly: it POSTs the conversation to
 * `endpoint`, a server route that holds the credentials, the model and the system prompt.
 * If the endpoint is unset or fails, the local intent classifier answers instead.
 */
;(function () {
  'use strict'

  if (window.NinoChat && window.NinoChat._initialized) return

  // ============================================================
  // THEME PRESETS
  // ============================================================
  const THEMES = {
    dark: {
      primary: '#3771d1',
      primaryDark: '#1e2c50',
      accent: '#f6793a',
      accentLight: '#f79243',
      text: '#ffffff',
      botBg: '#1e2c50',
      botText: '#e8ecf4',
      userBg: '#3771d1',
      userText: '#ffffff',
      chipBorder: 'rgba(55,113,209,0.3)',
      chipBg: 'rgba(55,113,209,0.06)',
      chipText: '#8ea8d8',
      chipHoverBg: 'rgba(55,113,209,0.15)',
      chipHoverText: '#fff',
      chipHoverBorder: 'rgba(55,113,209,0.5)',
      inputBg: '#162040',
      inputBorder: 'rgba(55,113,209,0.2)',
      inputText: '#e0e8f8',
      inputPlaceholder: 'rgba(255,255,255,0.28)',
      inputFocusBg: '#1a2548',
      windowBg: '#0f1a30',
      windowBorder: 'rgba(55,113,209,0.15)',
      windowShadow: '0 20px 60px rgba(0,0,0,0.5)',
      headerBg: '#1e2c50',
      messagesBg: '#0f1a30',
      scrollbarThumb: 'rgba(55,113,209,0.25)',
      inputAreaBg: '#1a2545',
      formInputBg: '#162040',
      formInputText: '#e0e8f8',
      formPlaceholder: 'rgba(255,255,255,0.3)',
      statusDot: '#34d399',
    },
    light: {
      primary: '#3771d1',
      primaryDark: '#1e2c50',
      accent: '#f6793a',
      accentLight: '#f79243',
      text: '#ffffff',
      botBg: '#ffffff',
      botText: '#1e2c50',
      botBorder: '#e8ecf2',
      userBg: '#3771d1',
      userText: '#ffffff',
      chipBorder: 'rgba(55,113,209,0.25)',
      chipBg: 'rgba(55,113,209,0.05)',
      chipText: '#3771d1',
      chipHoverBg: '#3771d1',
      chipHoverText: '#ffffff',
      chipHoverBorder: '#3771d1',
      inputBg: '#f8fafc',
      inputBorder: '#e2e8f0',
      inputText: '#1e2c50',
      inputPlaceholder: '#94a3b8',
      inputFocusBg: '#ffffff',
      windowBg: '#ffffff',
      windowBorder: '#e2e8f0',
      windowShadow: '0 20px 60px rgba(30,44,80,0.12)',
      headerBg: '#1e2c50',
      messagesBg: '#f8fafc',
      scrollbarThumb: 'rgba(55,113,209,0.15)',
      inputAreaBg: '#ffffff',
      formInputBg: '#f1f5f9',
      formInputText: '#1e2c50',
      formPlaceholder: '#94a3b8',
      statusDot: '#34d399',
    },
  }

  // ============================================================
  // DEFAULT CONFIG
  // ============================================================
  const DEFAULTS = {
    endpoint: '/api/nino',
    agentName: 'Sena',
    agentTagline: 'Tu asistente de cobranza',
    theme: 'light',
    position: 'right',
    offsetBottom: 24,
    offsetSide: 24,
    greetingDelay: 0,
    inactivityTimeout: 300000,
    hubspotMeetingLink: 'https://meetings.hubspot.com/francisco472',
    hubspotWebhookUrl: '',
    whatsapp: {
      chile: 'https://wa.me/56944489673',
      peru: 'https://wa.me/51958969041',
      default: 'https://wa.me/56944489673',
    },
    colors: {},
  }

  // ============================================================
  // STYLES
  // ============================================================
  function injectStyles(cfg) {
    const c = cfg.colors
    const side = cfg.position === 'left' ? 'left' : 'right'
    const sidePos = `${side}:${cfg.offsetSide}px;`
    const winBottom = cfg.offsetBottom + 68

    const css = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
      .nino-toggle{position:fixed;bottom:${cfg.offsetBottom}px;${sidePos}width:56px;height:56px;border-radius:50%;border:none;background:${c.primaryDark};color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 24px rgba(30,44,80,0.35);transition:all .25s cubic-bezier(.4,0,.2,1);z-index:10001;font-family:'Inter',sans-serif}
      .nino-toggle:hover{transform:scale(1.06);box-shadow:0 6px 32px rgba(30,44,80,0.45)}
      .nino-toggle svg{width:26px;height:26px}
      .nino-hidden{display:none!important}
      .nino-window{position:fixed;bottom:${winBottom}px;${sidePos}width:380px;max-width:calc(100vw - 32px);height:580px;max-height:calc(100vh - ${winBottom + 24}px);border-radius:20px;background:${c.windowBg};border:1px solid ${c.windowBorder};display:flex;flex-direction:column;overflow:hidden;box-shadow:${c.windowShadow};z-index:10000;animation:ninoSlideUp .35s cubic-bezier(.4,0,.2,1);font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
      @keyframes ninoSlideUp{from{opacity:0;transform:translateY(16px) scale(0.98)}to{opacity:1;transform:translateY(0) scale(1)}}
      .nino-header{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;background:${c.headerBg};border-radius:20px 20px 0 0}
      .nino-header-info{display:flex;align-items:center;gap:12px}
      .nino-avatar{width:38px;height:38px;border-radius:50%;background:${c.accent};display:flex;align-items:center;justify-content:center;font-weight:600;font-size:16px;color:#fff;flex-shrink:0}
      .nino-header-name{font-weight:600;font-size:15px;color:#fff;letter-spacing:-0.01em}
      .nino-header-status{font-size:12px;color:rgba(255,255,255,0.5);display:flex;align-items:center;gap:5px}
      .nino-status-dot{width:6px;height:6px;border-radius:50%;background:${c.statusDot};display:inline-block}
      .nino-minimize{background:none;border:none;color:rgba(255,255,255,0.4);cursor:pointer;padding:6px;border-radius:8px;transition:all .2s}
      .nino-minimize:hover{background:rgba(255,255,255,0.1);color:#fff}
      .nino-messages{flex:1;overflow-y:auto;padding:20px 16px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth;background:${c.messagesBg}}
      .nino-messages::-webkit-scrollbar{width:3px}
      .nino-messages::-webkit-scrollbar-thumb{background:${c.scrollbarThumb};border-radius:4px}
      .nino-msg{max-width:82%;padding:12px 16px;border-radius:18px;font-size:14px;line-height:1.55;word-wrap:break-word;animation:ninoFadeIn .3s cubic-bezier(.4,0,.2,1)}
      @keyframes ninoFadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
      .nino-msg-bot{align-self:flex-start;background:${c.botBg};color:${c.botText};border-bottom-left-radius:6px${c.botBorder ? ';border:1px solid ' + c.botBorder : ''}}
      .nino-msg-bot strong{color:${c.accent};font-weight:600}
      .nino-msg-bot a{color:${c.accent};text-decoration:none;font-weight:500;border-bottom:1px solid ${c.accent}40}
      .nino-msg-bot a:hover{border-bottom-color:${c.accent}}
      .nino-msg-user{align-self:flex-end;background:${c.userBg};color:${c.userText};border-bottom-right-radius:6px}
      .nino-typing{display:flex;gap:5px;padding:10px 14px;align-self:flex-start;background:${c.botBg};border-radius:18px;border-bottom-left-radius:6px${c.botBorder ? ';border:1px solid ' + c.botBorder : ''}}
      .nino-dot{width:7px;height:7px;border-radius:50%;background:${c.accent}80;animation:ninoBounce 1.4s infinite ease-in-out}
      .nino-dot:nth-child(2){animation-delay:.16s}
      .nino-dot:nth-child(3){animation-delay:.32s}
      @keyframes ninoBounce{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:scale(1);opacity:1}}
      .nino-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 12px}
      .nino-chips:empty{display:none}
      .nino-chip{padding:7px 14px;border-radius:20px;border:1px solid ${c.chipBorder};background:${c.chipBg};color:${c.chipText};font-size:13px;font-weight:400;cursor:pointer;transition:all .2s cubic-bezier(.4,0,.2,1);white-space:nowrap;font-family:inherit}
      .nino-chip:hover{background:${c.chipHoverBg};border-color:${c.chipHoverBorder};color:${c.chipHoverText};transform:translateY(-1px)}
      .nino-input-area{display:flex;align-items:center;gap:8px;padding:12px 14px;background:${c.inputAreaBg};border-top:1px solid ${c.inputBorder}}
      .nino-input{flex:1;padding:10px 16px;border-radius:24px;border:1px solid ${c.inputBorder};background:${c.inputBg};color:${c.inputText};font-size:14px;font-family:inherit;outline:none;transition:all .2s}
      .nino-input::placeholder{color:${c.inputPlaceholder}}
      .nino-input:focus{border-color:${c.accent}80;background:${c.inputFocusBg};box-shadow:0 0 0 3px ${c.accent}12}
      .nino-send{width:38px;height:38px;border-radius:50%;border:none;background:${c.accent};color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s;flex-shrink:0}
      .nino-send:hover{transform:scale(1.06);background:${c.accentLight}}
      .nino-send:disabled{opacity:.3;cursor:not-allowed;transform:none}
      .nino-send svg{width:18px;height:18px}
      .nino-form{display:flex;flex-direction:column;gap:8px;margin-top:6px}
      .nino-form input{padding:9px 14px;border-radius:10px;border:1px solid ${c.inputBorder};background:${c.formInputBg};color:${c.formInputText};font-size:13px;font-family:inherit;outline:none;transition:all .2s}
      .nino-form input:focus{border-color:${c.accent}80;box-shadow:0 0 0 3px ${c.accent}12}
      .nino-form input::placeholder{color:${c.formPlaceholder}}
      .nino-form button{padding:9px 16px;border-radius:10px;border:none;background:${c.accent};color:#fff;font-size:13px;font-weight:500;cursor:pointer;font-family:inherit;transition:all .2s}
      .nino-form button:hover{background:${c.accentLight}}
      .nino-powered{text-align:center;padding:4px 0 8px;font-size:10px;color:${c.inputPlaceholder};background:${c.inputAreaBg}}
      .nino-powered a{color:inherit;text-decoration:none;border-bottom:1px solid transparent}
      .nino-powered a:hover{border-bottom-color:currentColor}
      @media(max-width:480px){.nino-window{position:fixed;top:0;bottom:0;right:0;left:0;width:100vw;height:100%;max-height:100%;border-radius:0;max-width:100vw}.nino-header{border-radius:0;padding:14px 16px;flex-shrink:0}.nino-messages{flex:1;min-height:0}.nino-chips{flex-shrink:0;max-height:35vh;overflow-y:auto}.nino-input-area{flex-shrink:0;padding:8px 10px;padding-bottom:max(8px,env(safe-area-inset-bottom))}.nino-send{width:36px;height:36px}.nino-send svg{width:16px;height:16px}.nino-input{padding:9px 14px;font-size:14px}.nino-window:not(.nino-hidden)~.nino-toggle{display:none!important}}
    `

    const style = document.createElement('style')
    style.id = 'nino-chat-styles'
    style.textContent = css
    document.head.appendChild(style)
  }

  // ============================================================
  // HTML
  // ============================================================
  function injectHTML(cfg) {
    const wrapper = document.createElement('div')
    wrapper.id = 'nino-chat-root'
    wrapper.innerHTML = `
      <div id="nino-window" class="nino-window nino-hidden">
        <div class="nino-header">
          <div class="nino-header-info">
            <div class="nino-avatar">${cfg.agentName.charAt(0).toUpperCase()}</div>
            <div>
              <div class="nino-header-name">${cfg.agentName}</div>
              <div class="nino-header-status"><span class="nino-status-dot"></span> ${cfg.agentTagline}</div>
            </div>
          </div>
          <button id="nino-minimize" class="nino-minimize" aria-label="Minimizar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
        <div id="nino-messages" class="nino-messages"></div>
        <div id="nino-chips" class="nino-chips"></div>
        <div class="nino-input-area">
          <input type="text" id="nino-input" class="nino-input" placeholder="Escribe tu mensaje..." autocomplete="off">
          <button id="nino-send" class="nino-send" aria-label="Enviar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
      </div>
      <button id="nino-toggle" class="nino-toggle" aria-label="Abrir ${cfg.agentName}">
        <svg class="nino-icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <svg class="nino-icon-close nino-hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>`
    document.body.appendChild(wrapper)
  }

  // ============================================================
  // KNOWLEDGE BASE (for local fallback when no API key)
  // ============================================================
  const INDUSTRY_RESPONSES = {
    Telecomunicaciones:
      'En telco B2B los ciclos de pago se estiran a 60-90+ días y las validaciones técnicas complican todo. Sena centraliza por cliente, contrato y SLA, y los casos difíciles los toma nuestro equipo humano.',
    'Belleza y Cosmética':
      'En belleza, cobrar agresivo no va con una marca premium. Sena automatiza el cobro a distribuidores y salones con mensajería elegante, acorde a tu marca.',
    Maquinaria:
      'En maquinaria las facturas son de alto valor y los pagos tardan. Sena gestiona cada cuenta por proyecto o contrato, con secuencias personalizables.',
    'Servicios Básicos':
      'En utilities los pagos B2B se atrasan por validaciones operativas y regulatorias. Sena centraliza por contrato y período de facturación.',
    Autopistas:
      'En concesiones viales, el desfase entre pórticos, TAG y facturación genera disputas constantes. Sena integra todo en dashboards unificados.',
    'Family Office':
      'En holdings las cuentas por cobrar se dispersan entre múltiples entidades. Sena consolida todo el portafolio y automatiza notificaciones formales.',
    'SaaS / Suscripciones':
      'En SaaS cada factura impaga es un cliente en riesgo. Sena protege tu MRR con secuencias automáticas y dashboard de ingresos en riesgo.',
    Inmobiliaria:
      'Entre promesas de compraventa y cuotas, es fácil perder trazabilidad. Sena consolida cuentas por cobrar entre proyectos.',
    Otra: 'Sena se adapta a múltiples industrias B2B. Automatizamos cobranza con recordatorios multicanal y equipo humano de respaldo.',
  }

  const FAQ_ANSWERS = {
    que_es:
      'Sena es una plataforma B2B de gestión de cobranza para LATAM. Combina automatización inteligente (WhatsApp, email, SMS) con un equipo humano especializado de Sena.',
    precio:
      'Tenemos 3 planes:<br><br>• <strong>Starter:</strong> USD 39/mes — 10 clientes, 50 facturas<br>• <strong>Growth:</strong> USD 349/mes — 100 clientes, 500 facturas, multicanal<br>• <strong>Enterprise:</strong> USD 799+/mes — ilimitado, API, white-label, equipo humano de Sena',
    whatsapp_auto:
      'Sí, Sena envía recordatorios y secuencias automatizadas por WhatsApp, email y SMS. Configuras flujos multicanal con escalamiento automático.',
    paises: 'Operamos en <strong>Chile, Perú, Colombia, Ecuador y México</strong>.',
    integracion:
      'El plan Enterprise incluye <strong>API REST</strong> para integrarte con tu sistema. También tenemos integraciones con Khipu y MercadoPago.',
    no_paga:
      'El caso escala al <strong>equipo humano especializado de Sena</strong>, enfocado en recuperación.',
  }

  // ============================================================
  // CORE ENGINE
  // ============================================================
  function createEngine(cfg) {
    const state = {
      industria: null,
      volumen: null,
      dolor: null,
      score: 0,
      plan_sugerido: null,
      nombre: null,
      email: null,
      empresa: null,
      pais: null,
      canal_preferido: null,
      datos_capturados: false,
      phase: 'greeting', // greeting, discovery, qualifying, closing, closed
      pending_destination: null,
      fallback_count: 0,
      conversation_history: [],
      is_processing: false,
      inactivity_timer: null,
    }

    const el = {
      toggle: document.getElementById('nino-toggle'),
      window: document.getElementById('nino-window'),
      minimize: document.getElementById('nino-minimize'),
      messages: document.getElementById('nino-messages'),
      chips: document.getElementById('nino-chips'),
      input: document.getElementById('nino-input'),
      send: document.getElementById('nino-send'),
      iconOpen: document.querySelector('.nino-icon-open'),
      iconClose: document.querySelector('.nino-icon-close'),
    }

    let chatOpened = false
    let inactivityCount = 0

    // --- Helpers ---
    function scroll() {
      requestAnimationFrame(() => {
        el.messages.scrollTop = el.messages.scrollHeight
      })
    }
    function wait(ms) {
      return new Promise((r) => setTimeout(r, ms))
    }

    function resetTimer(fromUser) {
      if (state.inactivity_timer) clearTimeout(state.inactivity_timer)
      if (fromUser) inactivityCount = 0
      if (inactivityCount >= 2 || state.phase === 'closed') return
      state.inactivity_timer = setTimeout(handleInactivity, cfg.inactivityTimeout)
    }

    function getWhatsAppLink() {
      const c = (state.pais || '').toLowerCase()
      if (c.includes('peru') || c.includes('perú')) return cfg.whatsapp.peru
      if (c.includes('chile')) return cfg.whatsapp.chile
      return cfg.whatsapp.default
    }

    function addMsg(text, cls) {
      const d = document.createElement('div')
      d.className = `nino-msg ${cls}`
      d.innerHTML = text
      el.messages.appendChild(d)
      scroll()
    }
    // Messages are rendered with innerHTML, so any text that does not come from this file is
    // escaped first. User text is fully escaped; model replies keep only <strong>.
    function escapeHtml(t) {
      return String(t)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
    }
    function formatReply(t) {
      return escapeHtml(t).replace(/&lt;(\/?)strong&gt;/g, '<$1strong>')
    }
    function addBot(t) {
      addMsg(t, 'nino-msg-bot')
      resetTimer(false)
    }
    function addUser(t) {
      addMsg(escapeHtml(t), 'nino-msg-user')
      resetTimer(true)
    }

    function showTyping() {
      const d = document.createElement('div')
      d.className = 'nino-typing'
      d.id = 'nino-typing'
      d.innerHTML = '<div class="nino-dot"></div><div class="nino-dot"></div><div class="nino-dot"></div>'
      el.messages.appendChild(d)
      scroll()
    }
    function hideTyping() {
      const t = document.getElementById('nino-typing')
      if (t) t.remove()
    }

    async function botSay(text, delay) {
      delay = delay || 500 + Math.random() * 400
      showTyping()
      await wait(delay)
      hideTyping()
      addBot(text)
    }

    function setChips(chips) {
      el.chips.innerHTML = ''
      chips.forEach(({ label, action }) => {
        const b = document.createElement('button')
        b.className = 'nino-chip'
        b.textContent = label
        b.addEventListener('click', () => {
          addUser(label)
          el.chips.innerHTML = ''
          action()
        })
        el.chips.appendChild(b)
      })
      scroll()
    }
    function clearChips() {
      el.chips.innerHTML = ''
    }

    // --- Chat endpoint (server-side proxy) ---
    // Must match MAX_MESSAGES and MAX_CONTENT_CHARS in src/lib/nino/validate.ts.
    const MAX_HISTORY = 12
    const MAX_CONTENT_CHARS = 500

    // Last turns in the shape the endpoint accepts: at most MAX_HISTORY, starting with a user
    // turn, each content capped at MAX_CONTENT_CHARS.
    function historyForRequest() {
      const recent = state.conversation_history.slice(-MAX_HISTORY)
      while (recent.length && recent[0].role !== 'user') recent.shift()
      return recent.map(function (m) {
        return { role: m.role, content: String(m.content).slice(0, MAX_CONTENT_CHARS) }
      })
    }

    async function callClaude(userMessage) {
      state.conversation_history.push({ role: 'user', content: userMessage })

      if (!cfg.endpoint) return { type: 'no_api', text: null }

      try {
        const res = await fetch(cfg.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyForRequest(),
            state: {
              industria: state.industria,
              volumen: state.volumen,
              dolor: state.dolor,
              score: state.score,
              plan_sugerido: state.plan_sugerido,
              phase: state.phase,
              datos_capturados: state.datos_capturados,
            },
          }),
        })
        // 429 (rate limited) and 5xx fall back to the local classifier.
        if (!res.ok) return { type: 'no_api', text: null }
        const data = await res.json()
        const reply =
          (data && typeof data.text === 'string' && data.text) ||
          'Disculpa, tuve un problema técnico. ¿Podrías repetirme?'
        state.conversation_history.push({ role: 'assistant', content: reply })
        return { type: 'ai_response', text: reply }
      } catch (e) {
        console.error('Nino chat error:', e)
        return { type: 'no_api', text: null }
      }
    }

    // --- Local intent classification (fallback without API) ---
    function classifyIntent(text) {
      const l = text.toLowerCase()

      // Industry detection
      const industryMap = {
        telco: 'Telecomunicaciones',
        telecomunicacion: 'Telecomunicaciones',
        telecom: 'Telecomunicaciones',
        belleza: 'Belleza y Cosmética',
        cosmetic: 'Belleza y Cosmética',
        maquinaria: 'Maquinaria',
        mineria: 'Maquinaria',
        minera: 'Maquinaria',
        'servicio basico': 'Servicios Básicos',
        electricidad: 'Servicios Básicos',
        agua: 'Servicios Básicos',
        gas: 'Servicios Básicos',
        autopista: 'Autopistas',
        concesion: 'Autopistas',
        peaje: 'Autopistas',
        'family office': 'Family Office',
        holding: 'Family Office',
        saas: 'SaaS / Suscripciones',
        suscripcion: 'SaaS / Suscripciones',
        software: 'SaaS / Suscripciones',
        inmobiliaria: 'Inmobiliaria',
        inmueble: 'Inmobiliaria',
        construccion: 'Inmobiliaria',
      }
      for (const [k, v] of Object.entries(industryMap)) {
        if (l.includes(k)) {
          if (!state.industria) {
            state.industria = v
            state.score += 2
          }
          break
        }
      }

      // Volume detection
      const numMatch = l.match(/(\d+)\s*factura/)
      if (numMatch) {
        const n = parseInt(numMatch[1])
        if (n < 50) {
          state.volumen = 'menos_50'
          state.plan_sugerido = 'Starter'
        } else if (n <= 500) {
          state.volumen = '50_500'
          state.plan_sugerido = 'Growth'
          state.score += 1
        } else {
          state.volumen = 'mas_500'
          state.plan_sugerido = 'Enterprise'
          state.score += 3
        }
      }

      // Pain detection
      const painMap = {
        visibilidad: 'sin_visibilidad',
        'no se que factura': 'sin_visibilidad',
        'no sé qué factura': 'sin_visibilidad',
        seguimiento: 'olvido_seguimientos',
        'se me pasa': 'olvido_seguimientos',
        olvido: 'olvido_seguimientos',
        pierdo: 'olvido_seguimientos',
        mora: 'mucha_mora',
        'no paga': 'mucha_mora',
        atrasado: 'mucha_mora',
        deuda: 'mucha_mora',
        excel: 'todo_manual',
        manual: 'todo_manual',
        'a mano': 'todo_manual',
        automatiz: 'automatizar',
        recordatorio: 'automatizar',
        recupera: 'mejorar_recuperacion',
        'deuda antigua': 'mejorar_recuperacion',
      }
      for (const [k, v] of Object.entries(painMap)) {
        if (l.includes(k)) {
          if (!state.dolor) {
            state.dolor = v
            state.score += 1
          }
          break
        }
      }

      // Intent detection — order matters: specific first
      if (
        l.match(
          /qué es sena|que es sena|cómo funciona|como funciona|qué hacen|que hacen|ver cómo funciona|ver como funciona/
        )
      )
        return 'asks_what'
      if (l.match(/demo|agendar|reunión|reunion|hablar con ventas/)) return 'wants_demo'
      if (l.match(/whatsapp/)) return 'wants_whatsapp'
      if (l.match(/precio|costo|cuanto|cuánto|plan|planes|tarifa/)) return 'asks_price'
      if (l.match(/país|pais|donde|dónde|operan/)) return 'asks_countries'
      if (l.match(/integra|api|sistema|erp|conecta/)) return 'asks_integration'
      if (l.match(/^(gracias|chao|adios|adiós|bye|hasta luego|eso es todo|no nada|no gracias)$/i))
        return 'goodbye'

      return 'conversation'
    }

    // --- Conversational Flow ---
    async function startConversation() {
      state.phase = 'greeting'
      await botSay(
        `Hola, soy <strong>${cfg.agentName}</strong>. Ayudo a empresas B2B a cobrar mejor, sin perder clientes en el camino.`
      )
      await botSay('Cuéntame, ¿cómo manejas hoy tu cobranza?', 600)
      setChips([
        {
          label: 'No tengo visibilidad de mis facturas',
          action: () => handleFreeInput('No tengo visibilidad de mis facturas pendientes'),
        },
        {
          label: 'Pierdo el seguimiento de pagos',
          action: () => handleFreeInput('Pierdo el seguimiento de los pagos'),
        },
        {
          label: 'Cobro todo manual o en Excel',
          action: () => handleFreeInput('Cobro todo en Excel o de forma manual'),
        },
        { label: 'Quiero ver cómo funciona', action: () => handleFreeInput('Quiero ver cómo funciona Sena') },
      ])
      state.phase = 'discovery'
    }

    async function handleFreeInput(text) {
      if (state.is_processing) return
      state.is_processing = true
      clearChips()

      const intent = classifyIntent(text)

      // Handle direct intents first
      if (intent === 'goodbye') {
        await handleClose()
        state.is_processing = false
        return
      }
      if (intent === 'wants_demo') {
        state.score += 5
        state.is_processing = false
        await handleDemoFlow()
        return
      }
      if (intent === 'wants_whatsapp') {
        state.is_processing = false
        await handleWhatsAppFlow()
        return
      }

      // Use Claude if available
      if (cfg.endpoint) {
        const r = await callClaude(text)
        if (r.type === 'ai_response') {
          await botSay(formatReply(r.text))
          await showContextualChips()
          state.is_processing = false
          return
        }
      }

      // Local fallback responses
      if (intent === 'asks_price') {
        await botSay(FAQ_ANSWERS.precio)
        setChips([
          { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero ver una demo') },
          { label: 'Tengo otra pregunta', action: () => handleFreeInput('Tengo otra pregunta sobre Sena') },
        ])
      } else if (intent === 'asks_what') {
        await botSay(FAQ_ANSWERS.que_es)
        setChips([
          { label: '¿Cuánto cuesta?', action: () => handleFreeInput('¿Cuánto cuesta?') },
          { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero ver una demo') },
        ])
      } else if (intent === 'asks_countries') {
        await botSay(FAQ_ANSWERS.paises)
        await showContextualChips()
      } else if (intent === 'asks_integration') {
        await botSay(FAQ_ANSWERS.integracion)
        await showContextualChips()
      } else if (state.industria && !state.dolor) {
        // We detected industry, respond with industry insight
        await botSay(INDUSTRY_RESPONSES[state.industria])
        state.phase = 'qualifying'
        setChips([
          { label: '¿Cuánto cuesta?', action: () => handleFreeInput('¿Cuánto cuesta?') },
          { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero agendar una demo') },
          { label: 'Hablar por WhatsApp', action: () => handleFreeInput('Prefiero hablar por WhatsApp') },
        ])
      } else if (state.dolor) {
        // We detected pain, respond with relevant insight
        const painTexts = {
          sin_visibilidad:
            'Sena te da un dashboard en tiempo real con el estado de cada factura. Sabes exactamente qué se cobró y qué necesita atención.',
          olvido_seguimientos:
            'Con Sena los seguimientos se ejecutan solos. Configuras secuencias de recordatorios por WhatsApp, email y SMS, y el sistema se encarga.',
          mucha_mora:
            'Reducir la mora es nuestro foco. Sena combina automatización con equipo humano — los casos difíciles los gestiona el equipo humano especializado de Sena.',
          todo_manual:
            'Sena elimina el trabajo manual: importas facturas, configuras reglas y el sistema ejecuta todo automáticamente.',
          automatizar:
            'Con Sena creas flujos de cobranza multicanal que se disparan solos según tus reglas de negocio.',
          mejorar_recuperacion:
            'Nuestro modelo híbrido: la plataforma automatiza lo repetitivo y el equipo de Sena interviene en los casos complejos. Solo pagas por lo que recuperamos.',
        }
        await botSay(painTexts[state.dolor] || 'Entiendo tu situación. Sena puede ayudarte con eso.')
        state.phase = 'qualifying'
        if (state.score >= 4) {
          setChips([
            { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero ver una demo') },
            { label: 'Hablar por WhatsApp', action: () => handleFreeInput('Prefiero hablar por WhatsApp') },
          ])
        } else {
          setChips([
            { label: '¿Cuánto cuesta?', action: () => handleFreeInput('¿Cuánto cuesta?') },
            { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero agendar una demo') },
            { label: 'Tengo una duda', action: () => handleFreeInput('Tengo una pregunta') },
          ])
        }
      } else {
        // Generic — couldn't classify
        state.fallback_count++
        if (state.fallback_count >= 2) {
          await botSay(
            'Mira, para eso te conviene hablar directo con alguien del equipo. Te pueden dar una respuesta más precisa.'
          )
          setChips([
            { label: 'Agendar una reunión', action: () => handleFreeInput('Quiero agendar una demo') },
            { label: 'Escribir por WhatsApp', action: () => handleFreeInput('Prefiero WhatsApp') },
          ])
        } else {
          await botSay(
            'Cuéntame un poco más sobre tu empresa y cómo manejas la cobranza hoy. Así puedo orientarte mejor.'
          )
          setChips([
            {
              label: 'Cobro de forma manual',
              action: () => handleFreeInput('Cobro todo en Excel o de forma manual'),
            },
            {
              label: 'Tengo clientes que no pagan',
              action: () => handleFreeInput('Tengo clientes con mucha mora'),
            },
            { label: 'Solo quiero ver precios', action: () => handleFreeInput('¿Cuánto cuesta?') },
          ])
        }
      }

      state.is_processing = false
    }

    async function showContextualChips() {
      if (state.score >= 6) {
        setChips([
          { label: 'Ver una demo', action: () => handleFreeInput('Quiero ver una demo') },
          { label: 'Hablar por WhatsApp', action: () => handleFreeInput('Prefiero WhatsApp') },
        ])
      } else if (!state.industria) {
        setChips([
          { label: 'Soy de SaaS', action: () => handleFreeInput('Mi empresa es de SaaS') },
          {
            label: 'Soy de telecomunicaciones',
            action: () => handleFreeInput('Estoy en telecomunicaciones'),
          },
          { label: '¿Cuánto cuesta?', action: () => handleFreeInput('¿Cuánto cuesta?') },
        ])
      } else {
        setChips([
          { label: '¿Cuánto cuesta?', action: () => handleFreeInput('¿Cuánto cuesta?') },
          { label: 'Quiero ver una demo', action: () => handleFreeInput('Quiero agendar una demo') },
          { label: 'Tengo otra pregunta', action: () => handleFreeInput('Tengo otra pregunta') },
        ])
      }
    }

    // --- Demo / WhatsApp / Contact flows ---
    async function handleDemoFlow() {
      state.canal_preferido = 'demo'
      if (!state.datos_capturados) {
        await captureData('demo')
      } else {
        await botSay(
          `Agenda tu demo aquí: <a href="${cfg.hubspotMeetingLink}" target="_blank">Agendar demo</a>`
        )
        await handleClose()
      }
    }

    async function handleWhatsAppFlow() {
      state.canal_preferido = 'whatsapp'
      if (!state.datos_capturados) {
        await captureData('whatsapp')
      } else {
        await botSay(
          `Habla con nuestro equipo: <a href="${getWhatsAppLink()}" target="_blank">Abrir WhatsApp</a>`
        )
        await handleClose()
      }
    }

    async function captureData(destination) {
      if (document.getElementById('nino-data-form')) return
      state.pending_destination = destination
      await botSay('Para conectarte con el equipo, ¿me compartes tu nombre y empresa?')
      const d = document.createElement('div')
      d.className = 'nino-msg nino-msg-bot'
      d.innerHTML = `<div class="nino-form" id="nino-data-form"><input type="text" id="nino-fn" placeholder="Tu nombre"><input type="text" id="nino-co" placeholder="Tu empresa"><button id="nino-form-submit">Continuar</button></div>`
      el.messages.appendChild(d)
      scroll()
      d.querySelector('#nino-form-submit').addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        submitDataForm()
      })
    }

    async function submitDataForm() {
      const n = document.getElementById('nino-fn')?.value?.trim()
      const c = document.getElementById('nino-co')?.value?.trim()
      if (!n || !c) {
        await botSay('Necesito al menos tu nombre y empresa para continuar.')
        return
      }
      state.nombre = n
      state.empresa = c
      state.datos_capturados = true
      addUser(`${n} — ${c}`)
      const f = document.getElementById('nino-data-form')
      if (f) f.closest('.nino-msg').remove()
      sendWebhook()

      if (state.pending_destination === 'demo') {
        await botSay(
          `Listo, <strong>${escapeHtml(n)}</strong>. Agenda tu demo aquí: <a href="${cfg.hubspotMeetingLink}" target="_blank">Agendar demo</a>`
        )
      } else if (state.pending_destination === 'whatsapp') {
        await botSay(
          `Listo, <strong>${escapeHtml(n)}</strong>. Habla con nuestro equipo: <a href="${getWhatsAppLink()}" target="_blank">Abrir WhatsApp</a>`
        )
      }
      await handleClose()
    }

    async function handleClose() {
      state.phase = 'closed'
      state.is_processing = false
      if (state.datos_capturados) sendWebhook()
      await botSay('Si necesitas algo más, aquí estaré. Fue un gusto conversar contigo.')
      clearChips()
    }

    // --- Inactivity ---
    async function handleInactivity() {
      if (state.phase === 'closed') return
      inactivityCount++
      if (inactivityCount === 1) {
        const msgs = [
          'Oye, ¿todo bien? Si tienes alguna duda, aquí estoy.',
          'Sin prisa, pero si quieres seguir conversando, aquí ando.',
          'Hey, ¿te puedo ayudar con algo más?',
        ]
        await botSay(msgs[Math.floor(Math.random() * msgs.length)])
        setChips([
          { label: 'Sí, quiero ver una demo', action: () => handleFreeInput('Quiero ver una demo') },
          { label: 'Tengo una pregunta', action: () => handleFreeInput('Tengo una pregunta') },
        ])
      } else {
        await botSay('Parece que estás ocupado, lo entiendo. Cuando quieras retomar, solo escríbeme.')
        setChips([
          {
            label: 'Sigo aquí',
            action: () => {
              inactivityCount = 0
              resetTimer(true)
              botSay('¡Bien! Dime, ¿en qué te ayudo?')
            },
          },
        ])
      }
    }

    // --- Webhook ---
    function sendWebhook() {
      if (!cfg.hubspotWebhookUrl) {
        console.log('Nino webhook:', getLeadData())
        return
      }
      fetch(cfg.hubspotWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getLeadData()),
      }).catch((e) => console.error('Webhook error:', e))
    }

    function getLeadData() {
      let st = 'frio'
      if (state.score >= 8) st = 'caliente'
      else if (state.score >= 4) st = 'tibio'
      return {
        firstname: state.nombre,
        email: state.email,
        company: state.empresa,
        country: state.pais,
        industry: state.industria,
        invoice_volume: state.volumen,
        main_pain: state.dolor,
        lead_score: state.score,
        suggested_plan: state.plan_sugerido,
        lead_status: st,
        preferred_channel: state.canal_preferido,
        source: 'chatbot_landing',
        chatbot_platform: 'nino_chat',
      }
    }

    // --- USER INPUT ---
    async function handleUserInput() {
      const text = el.input.value.trim()
      if (!text || state.is_processing) return
      el.input.value = ''
      addUser(text)
      clearChips()
      await handleFreeInput(text)
    }

    // --- EVENTS ---
    const isMobile = () => window.innerWidth <= 480

    el.toggle.addEventListener('click', () => {
      const hidden = el.window.classList.contains('nino-hidden')
      el.window.classList.toggle('nino-hidden')
      el.iconOpen.classList.toggle('nino-hidden', hidden)
      el.iconClose.classList.toggle('nino-hidden', !hidden)
      if (isMobile() && hidden) el.toggle.classList.add('nino-hidden')
      if (hidden && !chatOpened) {
        chatOpened = true
        setTimeout(startConversation, 400)
      }
    })

    el.minimize.addEventListener('click', () => {
      el.window.classList.add('nino-hidden')
      el.iconOpen.classList.remove('nino-hidden')
      el.iconClose.classList.add('nino-hidden')
      el.toggle.classList.remove('nino-hidden')
    })

    el.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleUserInput()
      }
    })
    el.send.addEventListener('click', handleUserInput)

    // Auto-open
    if (cfg.greetingDelay > 0) {
      setTimeout(() => {
        if (!chatOpened) el.toggle.click()
      }, cfg.greetingDelay)
    }
  }

  // ============================================================
  // PUBLIC API
  // ============================================================
  window.NinoChat = {
    _initialized: false,
    init: function (userConfig) {
      if (this._initialized) return
      const cfg = Object.assign({}, DEFAULTS, userConfig)
      const themeName = cfg.theme || 'light'
      const themeColors = THEMES[themeName] || THEMES.light
      cfg.colors = Object.assign({}, themeColors, userConfig.colors || {})
      if (userConfig.whatsapp) cfg.whatsapp = Object.assign({}, DEFAULTS.whatsapp, userConfig.whatsapp)

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          injectStyles(cfg)
          injectHTML(cfg)
          createEngine(cfg)
        })
      } else {
        injectStyles(cfg)
        injectHTML(cfg)
        createEngine(cfg)
      }
      this._initialized = true
    },
  }
})()
