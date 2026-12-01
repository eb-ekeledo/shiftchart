/** Styles are injected once per page, so there is nothing extra to import. */
export const CSS = `
.bd{position:relative;box-sizing:border-box;width:100%;border-radius:16px;background:var(--bd-surface);color:var(--bd-ink);
 box-shadow:0 0 0 1px var(--bd-border),0 1px 2px rgba(30,26,22,.03);font-family:inherit;-webkit-font-smoothing:antialiased;
 overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.bd *{box-sizing:border-box}
.bd-mono{font-family:var(--bd-mono,"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace)}
.bd-hd{position:absolute;left:28px;right:22px;top:22px;height:38px;display:flex;align-items:center;justify-content:space-between;gap:12px;z-index:3}
.bd-title{font-size:16px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-period{color:var(--bd-muted);font-weight:400;margin-left:6px}
.bd-lbl{position:absolute;left:28px;right:28px;top:78px;height:20px;font-size:13.5px;color:var(--bd-muted)}
.bd-lbl span{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform,opacity,filter}
.bd-lbl .bd-mono{font-size:13px;color:var(--bd-label)}
.bd-row{position:absolute;left:26px;top:100px;height:56px;display:flex;align-items:flex-end;gap:10px}
.bd-num{font-size:46px;font-weight:600;letter-spacing:-.035em;font-variant-numeric:tabular-nums;height:56px;line-height:56px;white-space:nowrap}
.bd-num [data-bd=numUnit]{color:var(--bd-unit)}
.bd-suf{font-size:15px;color:var(--bd-muted);margin-bottom:12px;margin-left:2px;white-space:nowrap}
.bd-pill{position:relative;height:24px;margin-bottom:8px;border-radius:999px;overflow:hidden;flex:none}
.bd-pill span,.bd-measure{position:absolute;left:0;top:0;height:24px;line-height:24px;padding:0 9px;font-size:12.5px;font-weight:500;white-space:nowrap;border-radius:999px;font-variant-numeric:tabular-nums}
.bd-measure{visibility:hidden;pointer-events:none}
.bd-pill [data-tone=up]{background:var(--bd-up-bg);color:var(--bd-up-fg)}
.bd-pill [data-tone=down]{background:var(--bd-down-bg);color:var(--bd-down-fg)}
.bd-pill [data-tone=neutral]{background:var(--bd-neutral-bg);color:var(--bd-neutral-fg)}
.bd-svg{position:absolute;left:0;top:0;display:block;outline:none;touch-action:pan-y}
.bd-svg text:not(.bd-mono){font-family:inherit}
.bd:has(.bd-svg:focus-visible){box-shadow:0 0 0 1px var(--bd-border),0 0 0 3px color-mix(in srgb,var(--bd-accent) 25%,transparent)}
.bd-icons{position:absolute;inset:0;pointer-events:none}
.bd-icon{position:absolute;left:0;top:0;width:20px;height:20px;will-change:transform}
.bd-icon>svg{display:block;width:100%;height:100%}
.bd-rail{position:relative;flex:none;height:38px;padding:3px;display:flex;gap:2px;border-radius:19px;background:var(--bd-rail);box-shadow:inset 0 0 0 1px rgba(30,26,22,.03)}
.bd-tab{all:unset;position:relative;width:40px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:16px;cursor:pointer;z-index:2;color:var(--bd-rail-icon);transition:color .25s}
.bd-tab svg{width:18px;height:18px;display:block}
.bd-tab:hover{color:color-mix(in srgb,var(--bd-rail-icon) 40%,var(--bd-ink))}
.bd-tab[aria-selected=true]{color:var(--bd-ink)}
.bd-tab:focus-visible{box-shadow:0 0 0 2px var(--bd-accent)}
.bd-thumb{position:absolute;left:3px;top:3px;width:40px;height:32px;border-radius:16px;background:var(--bd-rail-thumb);z-index:1;
 box-shadow:0 1px 2px rgba(30,26,22,.08),0 2px 8px -2px rgba(30,26,22,.10);
 transform:translateX(var(--bd-x,0)) scale(var(--bd-s,1));transition:transform .42s cubic-bezier(.34,1.32,.64,1)}
.bd-hover{position:absolute;left:3px;top:3px;width:40px;height:32px;border-radius:16px;background:var(--bd-rail-thumb);opacity:0;z-index:0;
 transform:translateX(var(--bd-hx,0));transition:opacity .2s}
.bd-rail[data-hover]:not([data-hover=active]) .bd-hover{opacity:.55}
.bd-tip{position:absolute;top:44px;left:0;height:28px;line-height:28px;padding:0 10px;border-radius:8px;background:var(--bd-accent);color:var(--bd-on-accent);
 font-size:12.5px;font-weight:500;white-space:nowrap;pointer-events:none;opacity:0;transform-origin:50% 0;
 transform:translate(calc(var(--bd-tx,0px) - 50%),3px) scale(.94);transition:opacity .16s,transform .2s cubic-bezier(.2,0,0,1);z-index:6}
.bd-rail[data-hover] .bd-tip{opacity:1;transform:translate(calc(var(--bd-tx,0px) - 50%),0) scale(1)}
.bd-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (prefers-reduced-motion:reduce){.bd-thumb,.bd-tip,.bd-tab{transition:none}}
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
