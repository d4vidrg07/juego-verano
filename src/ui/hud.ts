/** HUD retro minimalista y translúcido (DOM superpuesto al canvas). */
const CSS = `
.hud { position: fixed; pointer-events: none; color: #f4f8ff; text-shadow: 0 1px 0 rgba(4,14,48,.9), 0 0 4px rgba(4,14,48,.5); font-family: "Trebuchet MS", "Segoe UI", Verdana, sans-serif; letter-spacing: .6px; }
.hud-corner { background: linear-gradient(180deg, rgba(18,40,110,.62), rgba(8,20,64,.5)); border: 1px solid rgba(190,215,255,.38); box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 2px 8px rgba(0,10,40,.25); }
.hud-zone { top: 16px; right: 18px; text-align: right; font-size: 15px; padding: 7px 14px 7px 18px; border-radius: 3px 3px 3px 14px; }
.hud-zone small { display:block; opacity:.78; font-size: 11.5px; margin-top: 2px; letter-spacing: 1px; }
.hud-prompt { left: 50%; bottom: 74px; transform: translateX(-50%); font-size: 16px; background: rgba(10,20,60,.45); padding: 6px 14px; border-radius: 16px; border: 1px solid rgba(255,255,255,.35); display: none; }
.hud-prompt b { background:#f4f8ff; color:#0b1f5c; padding: 0 6px; border-radius: 4px; text-shadow:none; margin-right: 6px; }
.hud-bar { left: 50%; bottom: 14px; transform: translateX(-50%); max-width: 92%; font-size: 11px; text-align: center; padding: 5px 12px; border-radius: 3px; transition: opacity 1.2s; }
.hud-help { right: 18px; bottom: 14px; font-size: 10.5px; opacity: .55; }
.hud-bar span { margin: 0 7px; white-space: nowrap; }
.hud-bar b { color: #ffe28a; }
.hud-toast { left: 50%; top: 18%; transform: translateX(-50%); font-size: 18px; opacity: 0; transition: opacity .4s; background: rgba(6,43,181,.35); padding: 6px 16px; border-radius: 8px; }
.hud-flash { inset: 0; background: #fff; opacity: 0; transition: opacity .35s; }
.hud-fade { inset: 0; background: #4DA6FF; opacity: 0; transition: opacity .8s; display:flex; align-items:center; justify-content:center; font-size: 22px; }
.hud-panel { inset: 6% 8%; background: rgba(8,26,90,.82); border: 2px solid rgba(255,255,255,.5); border-radius: 12px; padding: 18px; pointer-events: auto; overflow: auto; display: none; }
.hud-panel h2 { margin: 0 0 10px; font-size: 20px; font-weight: normal; }
.album-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.album-card { background: #f7f4ea; color: #333; text-shadow: none; padding: 7px 7px 4px; border-radius: 3px; transform: rotate(-1deg); box-shadow: 2px 3px 0 rgba(0,0,0,.35); font-size: 12px; }
.album-card:nth-child(2n) { transform: rotate(1.2deg); }
.album-card img { width: 100%; image-rendering: pixelated; display:block; }
.album-card.empty { background: rgba(255,255,255,.1); color: #cfe0ff; height: 150px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap: 4px; }
.ferry-list div { font-size: 18px; padding: 8px 12px; margin: 6px 0; background: rgba(255,255,255,.1); border-radius: 6px; cursor: pointer; }
.ferry-list div:hover { background: rgba(255,255,255,.25); }
.ferry-list b { color:#ffe28a; margin-right: 10px; }
.hud-start { inset: 0; display:flex; flex-direction: column; align-items:center; justify-content:center; background: radial-gradient(ellipse at center, rgba(6,43,181,.35), rgba(6,20,80,.75)); pointer-events: auto; cursor: pointer; text-align:center; }
.hud-start h1 { font-size: 44px; margin: 0 0 6px; font-weight: normal; letter-spacing: 3px; }
.hud-start p { margin: 4px; font-size: 15px; opacity: .9; }
.hud-start .blink { margin-top: 24px; font-size: 18px; animation: blink 1.2s steps(2) infinite; }
@keyframes blink { 50% { opacity: .2; } }
.hud-cans { top: 16px; left: 18px; font-size: 13.5px; padding: 6px 16px 6px 12px; border-radius: 3px 3px 14px 3px; }
`;

export class HUD {
  zone: HTMLDivElement; prompt: HTMLDivElement; toastEl: HTMLDivElement; flashEl: HTMLDivElement; fadeEl: HTMLDivElement;
  album: HTMLDivElement; ferryPanel: HTMLDivElement; start: HTMLDivElement; stats: HTMLDivElement;
  private toastTimer = 0; bar!: HTMLDivElement; help!: HTMLDivElement; private barTimer = 0;

  constructor() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const mk = (cls: string, html = '') => { const d = document.createElement('div'); d.className = 'hud ' + cls; d.innerHTML = html; document.body.appendChild(d); return d; };
    this.zone = mk('hud-zone hud-corner');
    this.stats = mk('hud-cans hud-corner');
    this.prompt = mk('hud-prompt');
    this.bar = mk('hud-bar hud-corner', [
      '<b>WASD</b> andar', '<b>Shift</b> trotar', '<b>Espacio</b> saltar', '<b>Ratón/Q·E</b> cámara', '<b>V</b> 1.ª/3.ª persona',
      '<b>1–5</b> postales', '<b>E</b> interactuar', '<b>C</b> foto', '<b>Tab</b> álbum', '<b>T</b> hora', '<b>P</b> resolución', '<b>M</b> sonido', '<b>H</b> ocultar',
    ].map((s) => `<span>${s}</span>`).join(''));
    this.help = mk('hud-help', '<b>H</b> controles'); this.help.style.display = 'none';
    this.toastEl = mk('hud-toast');
    this.flashEl = mk('hud-flash');
    this.fadeEl = mk('hud-fade');
    this.album = mk('hud-panel');
    this.ferryPanel = mk('hud-panel');
    this.start = mk('hud-start', `<h1>VERANO COSTERO</h1><p>Exploración tranquila · estética PS2</p><p style="opacity:.7">Región 1 — Costa de Shonan</p><div class="blink">Haz clic para empezar</div>`);
  }

  /** Muestra la barra de controles un rato (o la alterna con H) para dejar limpio el borde inferior. */
  showControls(ms = 9000) {
    this.bar.style.opacity = '1'; this.help.style.display = 'none';
    clearTimeout(this.barTimer);
    if (ms > 0) this.barTimer = window.setTimeout(() => this.hideControls(), ms);
  }
  hideControls() { this.bar.style.opacity = '0'; this.help.style.display = 'block'; }
  toggleControls() { if (this.bar.style.opacity === '0') this.showControls(0); else this.hideControls(); }
  setZone(name: string, time: string, extra = '') { this.zone.innerHTML = `${name}<small>${time}${extra ? ' · ' + extra : ''}</small>`; }
  setStats(s: string) { this.stats.textContent = s; this.stats.style.display = s ? 'block' : 'none'; }
  showPrompt(label: string | null) {
    if (!label) { this.prompt.style.display = 'none'; return; }
    this.prompt.innerHTML = `<b>E</b>${label}`; this.prompt.style.display = 'block';
  }
  toast(msg: string, ms = 2200) {
    this.toastEl.textContent = msg; this.toastEl.style.opacity = '1';
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (this.toastEl.style.opacity = '0'), ms);
  }
  flash() { this.flashEl.style.transition = 'none'; this.flashEl.style.opacity = '0.85'; requestAnimationFrame(() => { this.flashEl.style.transition = 'opacity .5s'; this.flashEl.style.opacity = '0'; }); }
  fade(on: boolean, text = '') { this.fadeEl.textContent = text; this.fadeEl.style.opacity = on ? '1' : '0'; }

  get albumOpen() { return this.album.style.display === 'block'; }
  get ferryOpen() { return this.ferryPanel.style.display === 'block'; }

  renderAlbum(entries: { name: string; img?: string; region: string }[]) {
    this.album.innerHTML = `<h2>Álbum de postales <small style="opacity:.7">(Tab para cerrar)</small></h2><div class="album-grid">${entries.map((e) =>
      e.img ? `<div class="album-card"><img src="${e.img}"><div>${e.name}<br><small style="opacity:.6">${e.region}</small></div></div>`
        : `<div class="album-card empty"><span>? ${e.name}</span><small style="opacity:.7">${e.region}</small></div>`).join('')}</div>`;
  }
  toggleAlbum(v?: boolean) { this.album.style.display = (v ?? !this.albumOpen) ? 'block' : 'none'; }

  showFerry(regions: string[], current: number, pick: (i: number) => void) {
    this.ferryPanel.innerHTML = `<h2>⛴ Ferry verde y blanco — elige destino <small style="opacity:.7">(Esc para cancelar)</small></h2><div class="ferry-list">${regions
      .map((r, i) => `<div data-i="${i}"><b>[${i + 1}]</b>${r}${i === current ? ' <small style="opacity:.6">(estás aquí)</small>' : ''}</div>`).join('')}</div>`;
    this.ferryPanel.querySelectorAll('[data-i]').forEach((el) => el.addEventListener('click', () => pick(Number((el as HTMLElement).dataset.i))));
    this.ferryPanel.style.display = 'block';
  }
  hideFerry() { this.ferryPanel.style.display = 'none'; }
}
