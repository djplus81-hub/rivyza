"use client";
// The active LIVE must remain overflow-hidden. Only the creator body scrolls,
// and its Start action is a sibling, always visible inside the viewport.
export default function LiveCreatorShell({children,busy,onStart,startLabel}){
  return <section className="rivyza-live-lobby rivyza-live-creator-shell">
    <div className="rivyza-live-creator-scroll">{children}</div>
    <footer className="rivyza-live-creator-footer">
      <button type="button" className="rivyza-live-start" disabled={busy} onClick={onStart}>{startLabel}</button>
    </footer>
  </section>;
}
