/* Token warna per palet dan tema, plus kelas dasar (tile, pane, tombol ...).
   Gaya visual diadaptasi dari dashboard "Corbel" (Code and Chill, gratis). */
export const STYLE = `
.dw{
  --dw-bg:#e6ecef;--dw-mesh-a:#bcd9f2;--dw-mesh-b:#bfe6d6;--dw-mesh-c:#f6cfc7;
  --dw-glass:rgba(255,255,255,.5);--dw-glass-2:rgba(255,255,255,.66);--dw-glass-3:rgba(255,255,255,.86);--dw-rim:rgba(255,255,255,.82);
  --dw-float:#fbfcfd;--dw-surface:#fbfcfd;--dw-surface-2:rgba(255,255,255,.55);
  --dw-well:rgba(20,32,42,.06);--dw-line:rgba(20,32,42,.09);--dw-line-2:rgba(20,32,42,.16);
  --dw-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 48px -30px rgba(28,60,82,.3);
  --dw-shadow-pop:0 24px 60px -18px rgba(20,40,56,.34),0 2px 6px rgba(20,40,56,.08);
  --dw-text:#14202a;--dw-muted:#4c5a65;--dw-faint:#5f6d78;
  --dw-primary:#2a6f9a;--dw-primary-2:#8ec3ea;--dw-primary-ink:#1d5578;--dw-primary-soft:#d6e8f5;
  --dw-pill:#14202a;--dw-on-pill:#f3f7f8;--dw-dock:#14202a;--dw-on-dock:#f3f7f8;
  --dw-sky:#a9d2f1;--dw-mint:#a7e1ca;--dw-coral:#f6b4a3;--dw-lemon:#f1e08f;
  --dw-ocean:#1f4d6a;--dw-oc-1:#a9d2f1;--dw-oc-2:#a7e1ca;--dw-oc-3:#f1e08f;--dw-sat:1;
  --dw-c1:#2a6f9a;--dw-c2:#8ec3ea;--dw-c3:#2f9a7e;--dw-c4:#df7659;--dw-c5:#cf9426;
  --dw-hatch:rgba(42,111,154,.22);--dw-hatch-bg:rgba(42,111,154,.05);
  --dw-heat-0:#e3ebef;--dw-heat-1:#cbe1f0;--dw-heat-2:#98c5e5;--dw-heat-3:#5a9bc8;--dw-heat-4:#2a6f9a;--dw-heat-ink:#fff;
  --dw-up:#22735c;--dw-up-soft:#d5eee4;--dw-down:#b1412a;--dw-down-soft:#f8e1da;
  --dw-warn:#85580a;--dw-warn-soft:#f5ead2;--dw-sea:#1b6e78;--dw-sea-soft:#d3ecee;
  color-scheme:light;color:var(--dw-text);background:var(--dw-bg);
  font-family:'Urbanist','Avenir Next','Avenir','Segoe UI Variable Display','Segoe UI','Helvetica Neue',ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:14px;font-weight:500;line-height:1.45;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
.dw[data-theme="dark"]{
  --dw-bg:#0c1216;--dw-mesh-a:rgba(70,140,200,.32);--dw-mesh-b:rgba(46,160,128,.24);--dw-mesh-c:rgba(230,120,95,.15);
  --dw-glass:rgba(255,255,255,.05);--dw-glass-2:rgba(255,255,255,.085);--dw-glass-3:#1d272e;--dw-rim:rgba(255,255,255,.075);
  --dw-float:#1a242b;--dw-surface:#172129;--dw-surface-2:rgba(255,255,255,.06);
  --dw-well:rgba(255,255,255,.065);--dw-line:rgba(255,255,255,.085);--dw-line-2:rgba(255,255,255,.16);
  --dw-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --dw-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --dw-text:#e8eef1;--dw-muted:#a7b3bb;--dw-faint:#8d9aa3;
  --dw-primary:#79b6e3;--dw-primary-2:#a9d2f1;--dw-primary-ink:#a9d2f1;--dw-primary-soft:rgba(121,182,227,.15);
  --dw-pill:#e8eef1;--dw-on-pill:#0f171c;--dw-dock:rgba(255,255,255,.08);--dw-on-dock:#e8eef1;--dw-ocean:#24597a;
  --dw-c1:#79b6e3;--dw-c2:#b8daf3;--dw-c3:#5fcaa8;--dw-c4:#f09a82;--dw-c5:#e7b552;
  --dw-hatch:rgba(140,195,235,.26);--dw-hatch-bg:rgba(140,195,235,.06);
  --dw-heat-0:#172128;--dw-heat-1:#1d3a50;--dw-heat-2:#27597b;--dw-heat-3:#3e83b4;--dw-heat-4:#8ec3ea;--dw-heat-ink:#0c1216;
  --dw-up:#6fd3b0;--dw-up-soft:rgba(111,211,176,.13);--dw-down:#f2937c;--dw-down-soft:rgba(242,147,124,.13);
  --dw-warn:#e8bd62;--dw-warn-soft:rgba(232,189,98,.13);--dw-sea:#6ccbd3;--dw-sea-soft:rgba(108,203,211,.13);
  color-scheme:dark;
}
.dw[data-palette="mono"]{
  --dw-bg:#efefed;--dw-mesh-a:#e1e1de;--dw-mesh-b:#f9f9f7;--dw-mesh-c:#e6e6e3;
  --dw-glass:rgba(255,255,255,.64);--dw-glass-2:rgba(255,255,255,.78);--dw-glass-3:rgba(255,255,255,.94);--dw-rim:rgba(255,255,255,.92);
  --dw-float:#fcfcfb;--dw-surface:#fcfcfb;
  --dw-well:rgba(17,17,17,.06);--dw-line:rgba(17,17,17,.09);--dw-line-2:rgba(17,17,17,.17);
  --dw-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 22px 44px -30px rgba(0,0,0,.22);
  --dw-text:#121212;--dw-muted:#4f4f4c;--dw-faint:#636360;
  --dw-primary:#121212;--dw-primary-2:#a3a39e;--dw-primary-ink:#121212;--dw-primary-soft:#e4e4e1;
  --dw-pill:#121212;--dw-on-pill:#f6f6f4;--dw-dock:#121212;--dw-on-dock:#f6f6f4;
  --dw-sky:#121212;--dw-mint:#ffffff;--dw-lemon:#e2e2de;--dw-coral:#d2d2cd;
  --dw-ocean:#121212;--dw-oc-1:#ffffff;--dw-oc-2:#8e8e89;--dw-oc-3:#cfcfca;
  --dw-c1:#121212;--dw-c2:#b4b4af;--dw-c3:#6a6a66;--dw-c4:#8e8e89;--dw-c5:#c8c8c3;
  --dw-hatch:rgba(0,0,0,.16);--dw-hatch-bg:rgba(0,0,0,.035);
  --dw-heat-0:#e8e8e5;--dw-heat-1:#d0d0cc;--dw-heat-2:#a6a6a1;--dw-heat-3:#696965;--dw-heat-4:#121212;
  --dw-sea:#3f3f3c;--dw-sea-soft:#e4e4e1;--dw-sat:0;
}
.dw[data-palette="mono"][data-theme="dark"]{
  --dw-bg:#0b0b0b;--dw-mesh-a:rgba(255,255,255,.05);--dw-mesh-b:rgba(255,255,255,.025);--dw-mesh-c:rgba(255,255,255,.035);
  --dw-glass:rgba(255,255,255,.045);--dw-glass-2:rgba(255,255,255,.08);--dw-glass-3:#202020;--dw-rim:rgba(255,255,255,.075);
  --dw-float:#1a1a1a;--dw-surface:#161616;
  --dw-well:rgba(255,255,255,.065);--dw-line:rgba(255,255,255,.085);--dw-line-2:rgba(255,255,255,.16);
  --dw-text:#ededeb;--dw-muted:#a9a9a5;--dw-faint:#8e8e8a;
  --dw-primary:#ededeb;--dw-primary-2:#6c6c68;--dw-primary-ink:#ffffff;--dw-primary-soft:rgba(255,255,255,.1);
  --dw-pill:#ededeb;--dw-on-pill:#111111;--dw-dock:rgba(255,255,255,.08);--dw-on-dock:#ededeb;
  --dw-sky:#f0f0ee;--dw-mint:#d6d6d2;--dw-lemon:#c2c2bd;--dw-coral:#ababa6;--dw-ocean:#222222;
  --dw-c1:#ededeb;--dw-c2:#6c6c68;--dw-c3:#a9a9a5;--dw-c4:#8e8e8a;--dw-c5:#c4c4bf;
  --dw-hatch:rgba(255,255,255,.2);--dw-hatch-bg:rgba(255,255,255,.04);
  --dw-heat-0:#1a1a1a;--dw-heat-1:#2e2e2e;--dw-heat-2:#4c4c4a;--dw-heat-3:#8a8a86;--dw-heat-4:#ededeb;
  --dw-sea:#c4c4bf;--dw-sea-soft:rgba(255,255,255,.1);
}
.dw[data-palette="ocean"]{
  --dw-bg:#e4ebf0;--dw-mesh-a:#b4d3ef;--dw-mesh-b:#b6e2e6;--dw-mesh-c:#cfe0f3;
  --dw-sky:#9fcbef;--dw-mint:#9fdce0;--dw-lemon:#cfe3f5;--dw-coral:#8fc6d6;
  --dw-ocean:#173f5f;--dw-oc-1:#9fcbef;--dw-oc-2:#9fdce0;--dw-oc-3:#ffffff;
}
.dw[data-palette="ocean"][data-theme="dark"]{
  --dw-bg:#0a1118;--dw-mesh-a:rgba(60,130,200,.34);--dw-mesh-b:rgba(40,160,170,.24);--dw-mesh-c:rgba(90,140,210,.16);
  --dw-ocean:#1e4c70;
}
.dw[data-palette="sage"]{
  --dw-bg:#e9ebe4;--dw-mesh-a:#cfe3c8;--dw-mesh-b:#e6e2c6;--dw-mesh-c:#c9e2d6;
  --dw-primary:#2f6b4f;--dw-primary-2:#9ccdb2;--dw-primary-ink:#245640;--dw-primary-soft:#dcede3;
  --dw-sky:#bfe0c4;--dw-mint:#a9dcc6;--dw-lemon:#ece2a8;--dw-coral:#e9c9a7;
  --dw-ocean:#234a3a;--dw-oc-1:#bfe0c4;--dw-oc-2:#ece2a8;--dw-oc-3:#ffffff;
  --dw-c1:#2f6b4f;--dw-c2:#9ccdb2;--dw-c3:#5c9a3e;--dw-c4:#d0864f;--dw-c5:#c79a2a;
  --dw-hatch:rgba(47,107,79,.22);--dw-hatch-bg:rgba(47,107,79,.05);
  --dw-heat-0:#e5ebe3;--dw-heat-1:#cfe5d6;--dw-heat-2:#9fcbb0;--dw-heat-3:#5f9e7c;--dw-heat-4:#2f6b4f;
}
.dw[data-palette="sage"][data-theme="dark"]{
  --dw-bg:#0c120f;--dw-mesh-a:rgba(80,160,110,.28);--dw-mesh-b:rgba(200,180,90,.14);--dw-mesh-c:rgba(60,150,130,.2);
  --dw-primary:#8fd1ad;--dw-primary-2:#b9e3c8;--dw-primary-ink:#b9e3c8;--dw-primary-soft:rgba(143,209,173,.15);--dw-ocean:#2a5845;
  --dw-c1:#8fd1ad;--dw-c2:#c9e8d3;--dw-c3:#a6d36f;--dw-c4:#f0a576;--dw-c5:#e7c159;
  --dw-hatch:rgba(150,215,175,.26);--dw-hatch-bg:rgba(150,215,175,.06);
  --dw-heat-0:#151d18;--dw-heat-1:#1d3a2b;--dw-heat-2:#295c43;--dw-heat-3:#3f8d64;--dw-heat-4:#8fd1ad;
}
@layer components{
.dw *,.dw *::before,.dw *::after{box-sizing:border-box}
.dw button{cursor:pointer}
.dw button:disabled{cursor:not-allowed}
.dw :focus-visible{outline:2px solid var(--dw-text);outline-offset:2px}
.dw ::selection{background:var(--dw-sky);color:#14202a}
.dw-muted{color:var(--dw-muted)}.dw-faint{color:var(--dw-faint)}
.dw-pane{position:relative;min-width:0;border-radius:22px;background:var(--dw-glass);box-shadow:inset 0 0 0 1px var(--dw-rim),var(--dw-shadow)}
.dw-float{background:var(--dw-float);box-shadow:var(--dw-shadow-pop),inset 0 0 0 1px var(--dw-line)}
.dw-well{background:var(--dw-well)}
.dw-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 16px;border-radius:999px;background:var(--dw-glass-2);box-shadow:inset 0 0 0 1px var(--dw-line-2);font-weight:600;font-size:13.5px;white-space:nowrap;transition:background-color .2s,color .2s,opacity .2s}
.dw-btn:hover:not(:disabled){background:var(--dw-glass-3)}
.dw-btn:disabled{opacity:.45}
.dw-btn-ink{background:var(--dw-pill);color:var(--dw-on-pill);box-shadow:none}
.dw-btn-ink:hover:not(:disabled){background:color-mix(in srgb,var(--dw-pill) 84%,var(--dw-primary))}
.dw-btn-ghost{background:transparent;box-shadow:none;color:var(--dw-muted)}
.dw-btn-ghost:hover:not(:disabled){background:var(--dw-well);color:var(--dw-text)}
.dw-btn-danger,.dw-btn-danger:hover:not(:disabled){background:var(--dw-down);color:#fff;box-shadow:none}
.dw-btn-sm{min-height:34px;padding:0 13px;font-size:12.5px}
.dw-icon-btn{display:inline-grid;place-items:center;width:36px;height:36px;border-radius:999px;color:var(--dw-muted);transition:background-color .2s,color .2s}
.dw-icon-btn:hover:not(:disabled){background:var(--dw-well);color:var(--dw-text)}
.dw-icon-btn:disabled{opacity:.35}
.dw-input{width:100%;height:42px;padding:0 14px;border:0;border-radius:14px;background:var(--dw-glass-2);box-shadow:inset 0 0 0 1px var(--dw-line-2);color:var(--dw-text);font:inherit;font-size:15px;transition:box-shadow .2s}
.dw-input::placeholder{color:var(--dw-faint)}
.dw-input:focus{outline:none;box-shadow:inset 0 0 0 1.5px var(--dw-text)}
.dw-input[aria-invalid="true"]{box-shadow:inset 0 0 0 1.5px var(--dw-down)}
.dw select.dw-input option{background:var(--dw-float);color:var(--dw-text)}
.dw-thumb{display:inline-grid;place-items:center;flex:none;font-weight:700;letter-spacing:.02em;
  background:hsl(var(--h) calc(52% * var(--dw-sat)) 85%);color:hsl(var(--h) calc(42% * var(--dw-sat)) 24%)}
.dw[data-theme="dark"] .dw-thumb{background:hsl(var(--h) calc(30% * var(--dw-sat)) 28%);color:hsl(var(--h) calc(75% * var(--dw-sat)) 88%)}
.dw-delta{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 7px 0 5px;border-radius:999px;background:var(--dw-up-soft);color:var(--dw-up);font-size:11px;font-weight:700}
.dw-delta.is-bad{background:var(--dw-down-soft);color:var(--dw-down)}
.dw-delta.is-flat{background:var(--dw-well);color:var(--dw-muted)}
.dw-delta.is-dn svg{transform:rotate(180deg)}
.dw-badge{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap}
.dw-badge[data-s="aman"]{background:var(--dw-up-soft);color:var(--dw-up)}
.dw-badge[data-s="menipis"],.dw-badge[data-s="waspada"]{background:var(--dw-warn-soft);color:var(--dw-warn)}
.dw-badge[data-s="habis"],.dw-badge[data-s="lewat"]{background:var(--dw-down-soft);color:var(--dw-down)}
.dw-banner{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:16px;font-size:13.5px}
.dw-banner[data-s="waspada"]{background:var(--dw-warn-soft);color:var(--dw-warn)}
.dw-banner[data-s="lewat"]{background:var(--dw-down-soft);color:var(--dw-down)}
.dw-banner[data-s="aman"]{background:var(--dw-up-soft);color:var(--dw-up)}
.dw-banner[data-s="info"]{background:var(--dw-primary-soft);color:var(--dw-primary-ink)}
.dw-mono{font-family:ui-monospace,SFMono-Regular,Consolas,'Liberation Mono',monospace;font-size:12px}
/* tile pastel: tile mengarahkan ulang token yang dibaca isinya */
.dw-tile{
  --dw-text:#14202a;--dw-muted:rgba(20,32,42,.76);--dw-faint:rgba(20,32,42,.7);
  --dw-well:rgba(20,32,42,.08);--dw-line:rgba(20,32,42,.12);--dw-line-2:rgba(20,32,42,.2);
  --dw-surface:rgba(255,255,255,.7);--dw-up:#1b5e4a;--dw-up-soft:rgba(255,255,255,.55);--dw-down:#8f3220;--dw-down-soft:rgba(255,255,255,.55);
  --dw-warn:#6b4708;--dw-warn-soft:rgba(255,255,255,.55);
  --dw-primary:#14202a;--dw-primary-ink:#14202a;--dw-c1:#14202a;--dw-c2:rgba(20,32,42,.32);--dw-c3:#14202a;--dw-rim:rgba(255,255,255,.4);
  color:var(--dw-text);border-radius:22px;
}
.dw-sky{background:var(--dw-sky)}.dw-mint{background:var(--dw-mint)}.dw-lemon{background:var(--dw-lemon)}.dw-coral{background:var(--dw-coral)}
.dw-ocean,.dw[data-palette="mono"]:not([data-theme="dark"]) .dw-sky{
  --dw-text:#f3f7f8;--dw-muted:rgba(243,247,248,.78);--dw-faint:rgba(243,247,248,.7);
  --dw-well:rgba(255,255,255,.12);--dw-line:rgba(255,255,255,.14);--dw-line-2:rgba(255,255,255,.24);
  --dw-surface:var(--dw-ocean);--dw-up:#8fe3c4;--dw-up-soft:rgba(143,227,196,.16);--dw-down:#ffb3a1;--dw-down-soft:rgba(255,179,161,.16);
  --dw-warn:#f6d27f;--dw-warn-soft:rgba(246,210,127,.16);
  --dw-primary:#f3f7f8;--dw-primary-ink:#f3f7f8;--dw-c1:var(--dw-oc-1);--dw-c2:var(--dw-oc-2);--dw-c4:var(--dw-oc-3);--dw-rim:rgba(255,255,255,.1);
  color:var(--dw-text);
}
.dw-ocean{background:var(--dw-ocean);border-radius:22px}
.dw-hatch{background:repeating-linear-gradient(-45deg,var(--dw-hatch) 0 2px,transparent 2px 7px),var(--dw-hatch-bg)}
.dw-hatch-over{background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--dw-c4) 50%,transparent) 0 2px,transparent 2px 7px),color-mix(in srgb,var(--dw-c4) 12%,transparent)}
.dw-lens{background:linear-gradient(180deg,var(--dw-primary-2),var(--dw-primary) 40%,var(--dw-primary-ink));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.dw-lens.is-over{background:linear-gradient(180deg,color-mix(in srgb,var(--dw-c4) 55%,#fff),var(--dw-c4))}
.dw-tip{background:var(--dw-pill);color:var(--dw-on-pill);box-shadow:var(--dw-shadow-pop)}
.dw-tip .is-good{color:#5ee6b4}.dw-tip .is-bad{color:#ff9ea2}
.dw[data-theme="dark"] .dw-tip .is-good{color:#08775a}.dw[data-theme="dark"] .dw-tip .is-bad{color:#c22d34}
.dw-mesh i{position:absolute;border-radius:50%;filter:blur(60px);opacity:.95}
.dw-mesh i:nth-child(1){width:62vmax;height:62vmax;left:-18vmax;top:-24vmax;background:radial-gradient(closest-side,var(--dw-mesh-a),transparent);animation:dw-drift-a 26s ease-in-out infinite alternate}
.dw-mesh i:nth-child(2){width:70vmax;height:70vmax;right:-24vmax;bottom:-30vmax;background:radial-gradient(closest-side,var(--dw-mesh-b),transparent);animation:dw-drift-b 32s ease-in-out infinite alternate}
.dw-mesh i:nth-child(3){width:46vmax;height:46vmax;right:8vmax;top:-16vmax;background:radial-gradient(closest-side,var(--dw-mesh-c),transparent);animation:dw-drift-c 22s ease-in-out infinite alternate}
@keyframes dw-drift-a{to{transform:translate3d(8vmax,6vmax,0) scale(1.08)}}
@keyframes dw-drift-b{to{transform:translate3d(-7vmax,-5vmax,0) scale(1.1)}}
@keyframes dw-drift-c{to{transform:translate3d(-6vmax,7vmax,0) scale(.92)}}
.dw-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:dw-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes dw-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
.dw-dock-btn{position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;opacity:.74;transition:opacity .2s,background-color .2s}
.dw-dock-btn:hover,.dw-dock-btn:focus-visible,.dw-dock-btn[aria-current="page"],.dw-dock-btn[aria-expanded="true"]{opacity:1;background:rgba(255,255,255,.13)}
.dw-dock-btn:focus-visible{outline-color:var(--dw-on-dock)}
.dw-dock-btn[aria-current="page"]::after{content:'';position:absolute;left:50%;bottom:3px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--dw-mint)}
.dw[data-palette="mono"]:not([data-theme="dark"]) .dw-dock-btn[aria-current="page"]::after{background:#fff}
.dw-tipr{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;padding:6px 10px;border-radius:10px;background:var(--dw-float);color:var(--dw-text);box-shadow:var(--dw-shadow-pop);font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s}
.dw-dock-btn:hover .dw-tipr,.dw-dock-btn:focus-visible .dw-tipr{opacity:1}
@media (max-width:1023.98px){.dw-tipr{display:none}}
.dw-scroll{scrollbar-width:thin;scrollbar-color:var(--dw-line-2) transparent}
.dw-noscroll{scrollbar-width:none}.dw-noscroll::-webkit-scrollbar{display:none}
.dw-row{transition:background-color .15s}
.dw-row:hover{background:var(--dw-surface-2)}
@media (prefers-reduced-motion:reduce){.dw-mesh i,.dw-ping::after{animation:none}}

/* ── Liquid Glass ─────────────────────────────────────────────────────────
   Lapisan cahaya di atas permukaan kaca yang sudah ada. Tidak mengubah
   layout maupun warna: hanya pseudo-element yang tidak menerima klik.
   --lx/--ly = posisi sumber cahaya (diisi oleh pointer, default dari atas). */
:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn:not(.dw-btn-ghost),.dw-lg){position:relative;--lx:50%;--ly:-30%}
:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn:not(.dw-btn-ghost),.dw-lg)::before{
  content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:
    radial-gradient(160px circle at var(--lx) var(--ly),rgba(255,255,255,.42),rgba(255,255,255,0) 70%),
    linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 42%);
  mix-blend-mode:soft-light;opacity:.5;transition:opacity .6s cubic-bezier(.22,1,.36,1)
}
:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn:not(.dw-btn-ghost),.dw-lg)::after{
  content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;
  background:radial-gradient(240px circle at var(--lx) var(--ly),rgba(255,255,255,.7),rgba(255,255,255,.1) 55%,rgba(255,255,255,0) 100%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);
  opacity:.3;transition:opacity .6s cubic-bezier(.22,1,.36,1)
}
.dw[data-theme="dark"] :is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn:not(.dw-btn-ghost),.dw-lg)::after{opacity:.16}
:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn,.dw-lg)[data-lit]::before{opacity:1}
:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn,.dw-lg)[data-lit]::after{opacity:.85}
.dw[data-theme="dark"] :is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn,.dw-lg)[data-lit]::after{opacity:.45}
@media (hover:none){:is(.dw-pane,.dw-tile,.dw-ocean)::before{opacity:.35}}

/* refraksi: kaca membiaskan isi di belakangnya. url() hanya di Chromium;
   browser lain memakai blur yang sama ringannya. */
.dw-refract{-webkit-backdrop-filter:blur(10px) saturate(1.35);backdrop-filter:blur(10px) saturate(1.35)}
.dw[data-refract] .dw-refract{-webkit-backdrop-filter:url(#dw-lensa) blur(5px) saturate(1.35);backdrop-filter:url(#dw-lensa) blur(5px) saturate(1.35)}
.dw[data-theme="dark"] .dw-dock-glass{-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3)}
.dw[data-theme="dark"][data-refract] .dw-dock-glass{backdrop-filter:url(#dw-lensa) blur(14px) saturate(1.3)}

/* tetesan kaca: pil aktif yang meluncur cair */
.dw-drop{box-shadow:inset 0 1px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(20,40,56,.04),0 2px 8px rgba(20,40,56,.1)}
.dw[data-theme="dark"] .dw-drop{box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 2px 8px rgba(0,0,0,.25)}
.dw-dock-drop{background:rgba(255,255,255,.13);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 -1px 0 rgba(0,0,0,.12)}
.dw-dock[data-drop] .dw-dock-btn[aria-current="page"]:not(:hover):not(:focus-visible){background:transparent}

/* tekan elastis: menyusut cepat, memantul pelan saat dilepas */
.dw-btn,.dw-icon-btn,.dw-dock-btn{transition:background-color .2s,color .2s,opacity .2s,transform .6s cubic-bezier(.34,1.56,.64,1)}
.dw-btn:active:not(:disabled),.dw-icon-btn:active:not(:disabled),.dw-dock-btn:active{transform:scale(.95);transition-duration:.2s,.2s,.2s,.12s}
/* polymorph: satu objek hiasan, bernapas pelan saat diam */
.dw-poly{cursor:grab;-webkit-tap-highlight-color:transparent}
.dw-poly[data-drag]{cursor:grabbing}
.dw-poly-napas{animation:dw-napas 6s ease-in-out infinite}
.dw-poly[data-drag] .dw-poly-napas{animation-play-state:paused}
/* kaca bening: memburamkan + membiaskan latar, tint sangat tipis */
.dw-poly-glass{background:rgba(255,255,255,.06);-webkit-backdrop-filter:blur(1.2px) saturate(1.35) brightness(1.08);backdrop-filter:blur(1.2px) saturate(1.35) brightness(1.08)}
.dw[data-refract] .dw-poly-glass{-webkit-backdrop-filter:url(#dw-lensa) blur(.6px) saturate(1.35) brightness(1.08);backdrop-filter:url(#dw-lensa) blur(.6px) saturate(1.35) brightness(1.08)}
.dw[data-theme="dark"] .dw-poly-glass{background:rgba(255,255,255,.04)}
.dw-poly-shadow{fill:rgba(14,30,42,.34);transform-origin:50% 50%}
.dw[data-theme="dark"] .dw-poly-shadow{fill:rgba(0,0,0,.55)}
/* tetes air kecil: kaca bening mini dengan kilau kiri atas, tepi gelap kanan bawah, bayangan ke kanan bawah */
.dw-tetes{border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 12%,rgba(255,255,255,.28) 30%,rgba(255,255,255,.05) 62%,rgba(255,255,255,.22) 100%);box-shadow:inset -1px -1.4px 1.6px rgba(11,26,36,.3),inset .8px .8px 1.2px rgba(255,255,255,.85),1.5px 3px 3px -1px rgba(14,30,42,.28);-webkit-backdrop-filter:blur(1px) saturate(1.5);backdrop-filter:blur(1px) saturate(1.5)}
.dw[data-theme="dark"] .dw-tetes{box-shadow:inset -1px -1.4px 1.6px rgba(0,0,0,.5),inset .8px .8px 1.2px rgba(255,255,255,.7),1.5px 3px 3px -1px rgba(0,0,0,.5)}
.dw-poly-gelap{fill:#0b1a24;opacity:.5}
.dw[data-theme="dark"] .dw-poly-gelap{fill:#000;opacity:.45}
.dw-poly-pelangi{opacity:.75}
.dw[data-theme="dark"] .dw-poly-pelangi{opacity:.9}
.dw[data-theme="dark"] .dw-poly-kaustik{opacity:.55}
@keyframes dw-napas{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}
@media (prefers-reduced-motion:reduce){
  .dw-poly-napas{animation:none}
  .dw-btn:active:not(:disabled),.dw-icon-btn:active:not(:disabled),.dw-dock-btn:active{transform:none}
  :is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn,.dw-lg)::before,:is(.dw-pane,.dw-tile,.dw-ocean,.dw-btn,.dw-lg)::after{transition:none}
}
}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
`;
