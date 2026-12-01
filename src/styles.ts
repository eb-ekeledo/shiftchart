/** Styles are injected once per page, so there is nothing extra to import. */
export const CSS = `
.sc{position:relative;box-sizing:border-box;width:100%;border-radius:16px;background:var(--sc-surface);color:var(--sc-ink);
 box-shadow:0 0 0 1px var(--sc-border),0 1px 2px rgba(30,26,22,.03);font-family:inherit;-webkit-font-smoothing:antialiased;
 overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.sc *{box-sizing:border-box}
.sc-mono{font-family:var(--shiftchart-mono,"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace)}
.sc-hd{position:absolute;left:28px;right:22px;top:22px;height:38px;display:flex;align-items:center;justify-content:space-between;gap:12px;z-index:3}
.sc-title{font-size:16px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-period{color:var(--sc-muted);font-weight:400;margin-left:6px}
.sc-lbl{position:absolute;left:28px;right:28px;top:78px;height:20px;font-size:13.5px;color:var(--sc-muted)}
.sc-lbl span{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform,opacity,filter}
.sc-lbl .sc-mono{font-size:13px;color:var(--sc-label)}
.sc-row{position:absolute;left:26px;top:100px;height:56px;display:flex;align-items:flex-end;gap:10px}
.sc-num{font-size:46px;font-weight:600;letter-spacing:-.035em;font-variant-numeric:tabular-nums;height:56px;line-height:56px;white-space:nowrap}
.sc-num [data-sc=numUnit]{color:var(--sc-unit)}
.sc-suf{font-size:15px;color:var(--sc-muted);margin-bottom:12px;margin-left:2px;white-space:nowrap}
.sc-pill{position:relative;height:24px;margin-bottom:8px;border-radius:999px;overflow:hidden;flex:none}
.sc-pill span,.sc-measure{position:absolute;left:0;top:0;height:24px;line-height:24px;padding:0 9px;font-size:12.5px;font-weight:500;white-space:nowrap;border-radius:999px;font-variant-numeric:tabular-nums}
.sc-measure{visibility:hidden;pointer-events:none}
.sc-pill [data-tone=up]{background:var(--sc-up-bg);color:var(--sc-up-fg)}
.sc-pill [data-tone=down]{background:var(--sc-down-bg);color:var(--sc-down-fg)}
.sc-pill [data-tone=neutral]{background:var(--sc-neutral-bg);color:var(--sc-neutral-fg)}
.sc-svg{position:absolute;left:0;top:0;display:block;outline:none;touch-action:pan-y}
.sc-svg text:not(.sc-mono){font-family:inherit}
.sc:has(.sc-svg:focus-visible){box-shadow:0 0 0 1px var(--sc-border),0 0 0 3px color-mix(in srgb,var(--sc-accent) 25%,transparent)}
.sc-icons{position:absolute;inset:0;pointer-events:none}
.sc-icon{position:absolute;left:0;top:0;width:20px;height:20px;will-change:transform}
.sc-icon>svg{display:block;width:100%;height:100%}
.sc-rail{position:relative;flex:none;height:38px;padding:3px;display:flex;gap:2px;border-radius:19px;background:var(--sc-rail);box-shadow:inset 0 0 0 1px rgba(30,26,22,.03)}
.sc-tab{all:unset;position:relative;width:40px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:16px;cursor:pointer;z-index:2;color:var(--sc-rail-icon);transition:color .25s}
.sc-tab svg{width:18px;height:18px;display:block}
.sc-tab:hover{color:color-mix(in srgb,var(--sc-rail-icon) 40%,var(--sc-ink))}
.sc-tab[aria-selected=true]{color:var(--sc-ink)}
.sc-tab:focus-visible{box-shadow:0 0 0 2px var(--sc-accent)}
.sc-thumb{position:absolute;left:3px;top:3px;width:40px;height:32px;border-radius:16px;background:var(--sc-rail-thumb);z-index:1;
 box-shadow:0 1px 2px rgba(30,26,22,.08),0 2px 8px -2px rgba(30,26,22,.10);
 transform:translateX(var(--sc-x,0)) scale(var(--sc-s,1));transition:transform .42s cubic-bezier(.34,1.32,.64,1)}
.sc-hover{position:absolute;left:3px;top:3px;width:40px;height:32px;border-radius:16px;background:var(--sc-rail-thumb);opacity:0;z-index:0;
 transform:translateX(var(--sc-hx,0));transition:opacity .2s}
.sc-rail[data-hover]:not([data-hover=active]) .sc-hover{opacity:.55}
.sc-tip{position:absolute;top:44px;left:0;height:28px;line-height:28px;padding:0 10px;border-radius:8px;background:var(--sc-accent);color:var(--sc-on-accent);
 font-size:12.5px;font-weight:500;white-space:nowrap;pointer-events:none;opacity:0;transform-origin:50% 0;
 transform:translate(calc(var(--sc-tx,0px) - 50%),3px) scale(.94);transition:opacity .16s,transform .2s cubic-bezier(.2,0,0,1);z-index:6}
.sc-rail[data-hover] .sc-tip{opacity:1;transform:translate(calc(var(--sc-tx,0px) - 50%),0) scale(1)}
.sc-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (prefers-reduced-motion:reduce){.sc-thumb,.sc-tip,.sc-tab{transition:none}}
`;

let injected = false;
export function injectStyles() {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const el = document.createElement("style");
  el.setAttribute("data-shiftchart", "");
  el.textContent = CSS;
  document.head.appendChild(el);
}
