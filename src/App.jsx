import React, { useState, useEffect, useRef } from 'react'

/* ---------- helpers ---------- */
const fmtL = n => isFinite(n) ? (n / 1e5).toFixed(2) + ' lakh' : 'Not reachable'
const rs = n => '₹' + (Math.round(n * 10) / 10).toLocaleString('en-IN')

function useCount(t, d = 800) {
  const [v, setV] = useState(t); const prev = useRef(t)
  useEffect(() => {
    const s = prev.current, st = performance.now(); let raf
    const step = now => { const p = Math.min(1, (now - st) / d), e = 1 - Math.pow(1 - p, 3); setV(s + (t - s) * e); if (p < 1) raf = requestAnimationFrame(step); else prev.current = t }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [t]); return v
}
const Count = ({ v, f }) => { const x = useCount(v); return <span>{f(x)}</span> }
const Tag = ({ k }) => { const m = { case: ['t-case', 'CASE DATA'], mod: ['t-mod', 'MODELLED'], ass: ['t-ass', 'ASSUMPTION'], stat: ['t-stat', 'TARGET'] }[k]; return <span className={'tag ' + m[0]}>{m[1]}</span> }

function Mascot({ size = 88 }) {
  return (
    <svg className="mascot" width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Delivery rider mascot on a scooter">
      <ellipse cx="60" cy="108" rx="40" ry="5" fill="currentColor" opacity=".15" />
      <circle cx="34" cy="94" r="11" fill="#0E1A16" /><circle cx="34" cy="94" r="4" fill="#9AA39E" />
      <circle cx="88" cy="94" r="11" fill="#0E1A16" /><circle cx="88" cy="94" r="4" fill="#9AA39E" />
      <path d="M26 86h52l12-18h8l-4 26H28z" fill="#0B7A55" />
      <rect x="14" y="58" width="28" height="26" rx="5" fill="#F2B544" /><path d="M14 66h28" stroke="#C98C14" strokeWidth="2" />
      <path d="M58 60c6 0 12 4 14 12l-14 8-8-6z" fill="#4FD1A5" />
      <path d="M62 72l22-4" stroke="#0E1A16" strokeWidth="5" strokeLinecap="round" />
      <circle cx="62" cy="44" r="13" fill="#E8B896" />
      <path d="M48 42a14 14 0 0 1 28 0v3H48z" fill="#0B7A55" /><rect x="47" y="42" width="30" height="5" rx="2.5" fill="#F2B544" />
      <circle cx="66" cy="50" r="1.8" fill="#0E1A16" /><path d="M63 55q4 3 8 0" stroke="#0E1A16" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M74 58l14-12" stroke="#E8B896" strokeWidth="5" strokeLinecap="round" />
    </svg>)
}

/* ---------- model (team estimates, Jan 2022 prices) ---------- */
const BASE = { b2b: 50, groc: 30, price: 60, disc: 12, over: 10 }
function calc(s) {
  const pnd = Math.max(0, 100 - s.b2b - s.groc)
  const st = [
    { k: 'B2B delivery', rev: s.price, rider: 36, disc: 0, tech: 7, mix: s.b2b, acc: 'var(--teal)' },
    { k: 'Partner grocery', rev: 74, rider: 38, disc: s.disc, tech: 8, mix: s.groc, acc: 'var(--cyan)' },
    { k: 'Pick-up-drop', rev: 60, rider: 40, disc: 0, tech: 6, mix: pnd, acc: 'var(--violet)' }]
  st.forEach(x => x.cm = x.rev - x.rider - x.disc - x.tech)
  const tot = st.reduce((a, x) => a + x.mix, 0) || 1
  const rev = st.reduce((a, x) => a + x.rev * x.mix, 0) / tot, cm = st.reduce((a, x) => a + x.cm * x.mix, 0) / tot
  const be = cm > 0 ? s.over * 1e7 / cm / 30 : Infinity
  return { st, pnd, rev, cm, be, run: isFinite(be) ? be * rev * 365 / 1e7 : 0 }
}

/* ---------- glide-path chart ---------- */
function Glide() {
  const ref = useRef(null); const [w, setW] = useState(700)
  useEffect(() => { const ro = new ResizeObserver(e => setW(e[0].contentRect.width)); ro.observe(ref.current); return () => ro.disconnect() }, [])
  const H = 270, pl = 40, pr = 14, pt = 18, pb = 28
  const months = Array.from({ length: 25 }, (_, i) => i)
  const orders = m => m <= 6 ? 0.8 + m / 6 * 0.2 : m <= 12 ? 1 + (m - 6) / 6 * 0.4 : 1.4 + (m - 12) / 12 * 0.7
  const burn = m => Math.max(0, 6.1 * (1 - m / 24))
  const X = m => pl + (w - pl - pr) * m / 24, Y = (v, max) => H - pb - (v / max) * (H - pb - pt)
  const oPath = months.map((m, i) => (i ? 'L' : 'M') + X(m) + ' ' + Y(orders(m), 2.4)).join(' ')
  const bPath = months.map((m, i) => (i ? 'L' : 'M') + X(m) + ' ' + Y(burn(m), 7)).join(' ')
  const area = oPath + ` L${X(24)} ${H - pb} L${X(0)} ${H - pb} Z`
  return (
    <div className="fig" ref={ref}>
      <svg viewBox={`0 0 ${w} ${H}`} role="img" aria-label="Orders per day rise to 2.1 lakh while monthly burn falls to zero">
        <defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--teal)" stopOpacity=".35" /><stop offset="1" stopColor="var(--teal)" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.6, 1.2, 1.8, 2.4].map(v => <g key={v}><line x1={pl} x2={w - pr} y1={Y(v, 2.4)} y2={Y(v, 2.4)} stroke="var(--line)" /><text x={pl - 8} y={Y(v, 2.4) + 4} fontSize="11" textAnchor="end" fill="var(--mute)">{v.toFixed(1)}</text></g>)}
        {[0, 6, 12, 18, 24].map(m => <text key={m} x={X(m)} y={H - 8} fontSize="11" textAnchor="middle" fill="var(--mute)">M{m}</text>)}
        {[6, 12, 24].map((m, i) => <g key={m}><line x1={X(m)} x2={X(m)} y1={pt} y2={H - pb} stroke="var(--amber)" strokeDasharray="3 4" opacity=".7" /><text x={X(m) - 4} y={pt + 2} fontSize="10.5" textAnchor="end" fill="var(--amber)">Gate {i + 1}</text></g>)}
        <path d={area} fill="url(#ga)" />
        <path d={oPath} fill="none" stroke="var(--teal)" strokeWidth="2.5" strokeDasharray="1400" strokeDashoffset="1400"><animate attributeName="stroke-dashoffset" from="1400" to="0" dur="1.4s" fill="freeze" /></path>
        <path d={bPath} fill="none" stroke="var(--red)" strokeWidth="2.5" strokeDasharray="6 5" />
      </svg>
    </div>)
}

/* ---------- views ---------- */
function Command({ go, filter }) {
  const c = calc(BASE)
  const streams = c.st.filter(s => filter === 'all' || (filter === 'b2b' ? s.k.startsWith('B2B') : !s.k.startsWith('B2B')))
  const K = [
    ['Blended contribution / order', c.cm, rs, 'vs −₹82 per dark-store order', 'mod', 'var(--violet)', '◈', 100],
    ['Break-even volume', c.be, v => fmtL(v), 'orders/day · Month 24 target', 'mod', 'var(--cyan)', '⌁', 70],
    ['B2B share of orders', 50, v => Math.round(v) + '%', 'from ~20% · Oct 2022 actual: ~5%', 'stat', 'var(--amber)', '⧗', 50],
    ['24-month cash need', 195, v => '₹' + Math.round(v) + ' Cr', 'vs ₹1,748 Cr lost in FY23 alone', 'case', 'var(--red)', '⛨', 11]]
  const M = [
    ['Merchants on D4B', '20,000+', 'FY22 · YourStory', 'case'], ['B2B profit per order', '+50%', 'FY22 vs FY21', 'case'],
    ['Orders per rider-hour', '1.5 → 2.5', 'target by M24', 'ass'], ['New dark stores', '0', 'after Jan 2022', 'stat']]
  return (<div className="view">
    <div className="head"><div className="hicon">◎</div><div style={{ flex: 1 }}>
      <div className="eyebrow">LEADERSHIP · COMMAND</div>
      <h1>Command Center <span>· Jan 2022 decision view</span></h1>
      <p className="lede">Every order tracked from booking to contribution. One network, three revenue streams, and no city grows until it earns its margin.</p></div>
      <span className="pnote">Prototype on modelled data reconciled to the case</span></div>
    <div className="grid g4" id="kpis">{K.map(([l, v, f, n, t, acc, ic, p]) =>
      <div key={l} className="card kpi" style={{ '--acc': acc }}><span className="ic">{ic}</span>
        <div className="lab">{l}<Tag k={t} /></div><div className="num"><Count v={v} f={f} /></div><div className="note">{n}</div>
        <div className="bar"><span style={{ width: p + '%' }} /></div></div>)}</div>
    <div className="grid g4" style={{ marginTop: 14 }}>{M.map(([l, v, n, t]) =>
      <div key={l} className="card kpi mini" style={{ '--acc': 'transparent' }}><div className="lab" style={{ fontSize: 12.5, color: 'var(--mute)' }}>{l}</div>
        <div className="num" style={{ color: 'var(--teal)' }}>{v}</div><div className="ch"><span className="note">{n}</span><Tag k={t} /></div></div>)}</div>
    <div className="grid g2" style={{ marginTop: 14 }}>
      <div className="card"><div className="ch"><div><h3><i>⤳</i>Volume & burn glide path</h3><p className="sub">Orders/day (lakh, solid) rise as monthly burn (dashed) falls to zero · gates marked</p></div><Tag k="mod" /></div>
        <Glide /><div className="legend"><span><i style={{ background: 'var(--teal)' }} />Orders/day · 0.8 → 2.1 lakh</span><span><i style={{ background: 'var(--red)' }} />Burn · ₹6.1 Cr → 0</span><span><i style={{ background: 'var(--amber)' }} />KPI gates</span></div></div>
      <div className="card"><div className="ch"><div><h3><i>≋</i>Contribution by stream</h3><p className="sub">₹ per order · click to open the simulator</p></div><Tag k="ass" /></div>
        {streams.map(s => <div key={s.k} style={{ cursor: 'pointer' }} onClick={() => go('sim')}><div className="row"><span>{s.k} · {s.mix}% of orders</span><b className="pos">+₹{s.cm}</b></div><div className="bar" style={{ '--acc': s.acc }}><span style={{ width: s.cm / 20 * 100 + '%' }} /></div></div>)}
        <div className="row"><span>Dark store (as run)</span><b className="neg">−₹82</b></div><div className="bar" style={{ '--acc': 'var(--red)' }}><span style={{ width: '100%' }} /></div>
        <div className="pillrow"><span className="ins c">Every asset-light order earns ₹14–17</span><span className="ins a">Dark stores lose ₹82/order</span></div></div>
    </div></div>)
}

function Sim({ s, setS }) {
  const c = calc(s)
  const set = (k, v) => setS(p => { const n = { ...p, [k]: +v }; if (n.b2b + n.groc > 100) { if (k === 'b2b') n.groc = 100 - n.b2b; else n.b2b = 100 - n.groc } return n })
  const sl = [['b2b', 'B2B share of orders', 0, 80, 1, '%'], ['groc', 'Partner-grocery share', 0, 60, 1, '%'], ['price', 'B2B price per delivery', 40, 80, 1, '₹'], ['disc', 'Discount per grocery order', 0, 40, 1, '₹'], ['over', 'Fixed overhead per month', 5, 15, 0.5, 'Cr']]
  const lab = (k, u) => u === '₹' ? '₹' + s[k] : u === 'Cr' ? '₹' + s[k] + ' Cr' : s[k] + u
  return (<div className="view">
    <div className="head"><div className="hicon">⚖</div><div style={{ flex: 1 }}><div className="eyebrow">STRATEGY · IMPACT SIMULATOR</div>
      <h1>Move the mix, <span>watch break-even move</span></h1>
      <p className="lede">Every slider is a lever in the revival plan. Rider, tech and payment costs are team estimates at Jan 2022 prices.</p></div></div>
    <div className="grid g2">
      <div className="card" id="sliders"><div className="ch"><div><h3><i>☰</i>Levers</h3><p className="sub">Pick-up-drop fills the rest: <b>{c.pnd}%</b></p></div><Tag k="ass" /></div>
        {sl.map(([k, l, mn, mx, stp, u]) => <div className="slider" key={k}><label htmlFor={k}>{l}<b>{lab(k, u)}</b></label><input id={k} type="range" min={mn} max={mx} step={stp} value={s[k]} onChange={e => set(k, e.target.value)} /></div>)}
        <button className="btn" onClick={() => setS(BASE)}>↺ Reset to base case</button></div>
      <div className="card"><div className="ch"><div><h3><i>◎</i>Break-even orders per day</h3><p className="sub">Fixed overhead ÷ contribution per order ÷ 30</p></div><Tag k="mod" /></div>
        <div className={'big' + (isFinite(c.be) ? '' : ' bad')}>{isFinite(c.be) ? <Count v={c.be} f={v => (v / 1e5).toFixed(2)} /> : '—'}<small>{isFinite(c.be) ? ' lakh' : ' not reachable'}</small></div>
        <div className="grid g11" style={{ margin: '16px 0' }}>
          {[['Blended revenue / order', <Count v={c.rev} f={rs} />], ['Blended contribution', <span className={c.cm > 0 ? 'pos' : 'neg'}><Count v={c.cm} f={rs} /></span>], ['Revenue at break-even', isFinite(c.be) ? '₹' + Math.round(c.run) + ' Cr/yr' : '—'], ['FY23 actual revenue', '₹206.5 Cr']].map(([l, v]) =>
            <div key={l} className="card mini" style={{ boxShadow: 'none' }}><div className="note" style={{ color: 'var(--mute)', fontSize: 12 }}>{l}</div><b className="mono" style={{ fontSize: 20 }}>{v}</b></div>)}</div>
        <table><thead><tr><th>Stream</th><th className="n">Mix</th><th className="n">Revenue</th><th className="n">Cost</th><th className="n">Contribution</th></tr></thead>
          <tbody>{c.st.map(x => <tr key={x.k}><td>{x.k}</td><td className="n">{x.mix}%</td><td className="n">₹{x.rev}</td><td className="n">₹{x.rider + x.disc + x.tech}</td><td className={'n ' + (x.cm > 0 ? 'pos' : 'neg')}>{x.cm > 0 ? '+' : ''}₹{x.cm}</td></tr>)}
            <tr><td>Dark store (as run)</td><td className="n">0%</td><td className="n">₹68</td><td className="n">₹150</td><td className="n neg">−₹82</td></tr></tbody></table>
        <div className="formula">{isFinite(c.be) ? `₹${s.over} Cr ÷ ${rs(c.cm)} ÷ 30 = ${fmtL(c.be)} orders/day` : 'Contribution ≤ 0: no volume reaches break-even'}</div></div>
    </div></div>)
}

const CITIES = [
  { c: 'Bengaluru', o: 62000, cm: 17.4, b2b: 52, g: 'Gate 1 passed', st: 'ok', n: 'Anchor contract live; partner stores in 6 clusters' },
  { c: 'Delhi NCR', o: 41000, cm: 12.1, b2b: 44, g: 'Gate 2 pending', st: 'wait', n: 'Margin rising; partner density below target' },
  { c: 'Mumbai', o: 38000, cm: 13.6, b2b: 47, g: 'Gate 2 pending', st: 'wait', n: 'Strong SMB demand; rider utilisation 2.0/hr' },
  { c: 'Hyderabad', o: 24000, cm: 15.2, b2b: 49, g: 'Gate 1 passed', st: 'ok', n: 'Reliance anchor + pharmacy cluster' },
  { c: 'Chennai', o: 17000, cm: 6.8, b2b: 35, g: 'Hold expansion', st: 'no', n: 'Below 70% of milestone: fixed cost cut' },
  { c: 'Pune', o: 14000, cm: 9.5, b2b: 38, g: 'Hold expansion', st: 'no', n: 'Partner onboarding behind plan' }]
function Cities() {
  const [f, setF] = useState('all'); const [sel, setSel] = useState(CITIES[0])
  const list = CITIES.filter(x => f === 'all' || x.st === f), tot = CITIES.reduce((a, x) => a + x.o, 0)
  return (<div className="view">
    <div className="head"><div className="hicon">⌂</div><div style={{ flex: 1 }}><div className="eyebrow">OPERATIONS · CITY GATES</div>
      <h1>No city grows <span>until it earns its margin</span></h1>
      <p className="lede">Each city runs its own P&amp;L. A city passes its gate only when contribution per order holds above ₹12 for two straight months. Illustrative month-12 snapshot.</p></div></div>
    <div className="seg" style={{ maxWidth: 460, marginBottom: 14 }}>{[['all', 'All cities'], ['ok', 'Gate passed'], ['wait', 'Pending'], ['no', 'On hold']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}</div>
    <div className="grid g2">
      <div className="card" id="citytable"><div className="ch"><div><h3><i>▤</i>City scorecard</h3><p className="sub">{tot.toLocaleString('en-IN')} orders/day across 6 metros · click a row</p></div><Tag k="mod" /></div>
        <table><thead><tr><th>City</th><th className="n">Orders/day</th><th className="n">₹ / order</th><th className="n">B2B</th><th>Gate</th></tr></thead>
          <tbody>{list.map(x => <tr key={x.c} className={'click' + (sel.c === x.c ? ' sel' : '')} onClick={() => setSel(x)}><td><b>{x.c}</b></td><td className="n">{x.o.toLocaleString('en-IN')}</td><td className={'n ' + (x.cm >= 12 ? 'pos' : '')}>₹{x.cm}</td><td className="n">{x.b2b}%</td><td><span className={'st ' + x.st}>{x.g}</span></td></tr>)}</tbody></table></div>
      <div className="card view" key={sel.c}><div className="ch"><div><h3><i>⌖</i>{sel.c}</h3><p className="sub">{sel.n}</p></div><span className={'st ' + sel.st}>{sel.g}</span></div>
        {[['Contribution per order', '₹' + sel.cm, sel.cm / 20, 'var(--teal)'], ['B2B share of orders', sel.b2b + '%', sel.b2b / 60, 'var(--cyan)'], ['Progress to city break-even', Math.round(sel.cm / 16.1 * 100) + '%', Math.min(1, sel.cm / 16.1), 'var(--amber)']].map(([l, v, p, a]) =>
          <div key={l}><div className="row"><span>{l}</span><b>{v}</b></div><div className="bar" style={{ '--acc': a }}><span style={{ width: Math.min(100, p * 100) + '%' }} /></div></div>)}
        <div className="formula" style={{ fontFamily: 'inherit' }}><b>Gate rule:</b> contribution ≥ ₹12/order for 2 straight months + anchor contract live. Otherwise hold expansion and cut fixed cost.</div></div>
    </div></div>)
}

function Book({ toast }) {
  const [f, setF] = useState({ type: 'Pharmacy', drops: 8, slot: 'batch', area: 'Indiranagar' }); const [log, setLog] = useState([])
  const per = 60 * (f.slot === 'batch' ? 0.9 : 1), total = per * f.drops, eta = f.slot === 'batch' ? '2:00–5:00 pm batch' : 'within 45 min'
  const submit = e => { e.preventDefault(); setLog(l => [{ ...f, total, id: Date.now() }, ...l].slice(0, 5)); toast('Booked ' + f.drops + ' deliveries for ' + f.type + ' · ₹' + Math.round(total)) }
  return (<div className="view">
    <div className="head"><div className="hicon">✚</div><div style={{ flex: 1 }}><div className="eyebrow">MERCHANTS · BOOK A DELIVERY</div>
      <h1>Same-day delivery in one click, <span>pay as you use</span></h1>
      <p className="lede">The merchant product behind the B2B engine: no fleet, no minimum volume, cheaper afternoon batches that fill riders' idle hours.</p></div></div>
    <div className="grid g11">
      <form className="card" id="bookform" onSubmit={submit}><div className="ch"><div><h3><i>✎</i>New booking</h3><p className="sub">Sample merchant · prices are team estimates</p></div><Tag k="ass" /></div>
        <div className="field"><label htmlFor="mt">Merchant type</label><select id="mt" value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{['Pharmacy', 'Restaurant', 'D2C brand', 'Reliance Retail store', 'Local store'].map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="field"><label htmlFor="ar">Pick-up area</label><input id="ar" value={f.area} onChange={e => setF({ ...f, area: e.target.value })} /></div>
        <div className="slider"><label htmlFor="dr">Number of drops<b>{f.drops}</b></label><input id="dr" type="range" min="1" max="40" value={f.drops} onChange={e => setF({ ...f, drops: +e.target.value })} /></div>
        <div className="segw" style={{ marginBottom: 14 }}><button type="button" className={'btn' + (f.slot === 'batch' ? ' on' : '')} onClick={() => setF({ ...f, slot: 'batch' })}>Afternoon batch −10%</button><button type="button" className={'btn' + (f.slot === 'now' ? ' on' : '')} onClick={() => setF({ ...f, slot: 'now' })}>Express now</button></div>
        <button className="btn pri" type="submit">Book {f.drops} deliveries</button></form>
      <div className="card"><div className="ch"><div><h3><i>₹</i>Live quote</h3><p className="sub">{f.type} · {f.area}</p></div><Tag k="mod" /></div>
        <div className="big"><Count v={total} f={v => '₹' + Math.round(v).toLocaleString('en-IN')} /></div>
        <div className="row"><span>Per delivery</span><b>₹{per.toFixed(0)}</b></div>
        <div className="row"><span>Arrival</span><b>{eta}</b></div>
        <div className="row"><span>Dunzo contribution on this booking</span><b className="pos">₹{Math.round((per - 43) * f.drops)}</b></div>
        <h3 style={{ marginTop: 18 }}><i>☰</i>Recent bookings</h3>
        {log.length ? log.map(b => <div className="row view" key={b.id}><span>{b.type} · {b.drops} drops</span><b>₹{Math.round(b.total)}</b></div>) : <p className="sub">No bookings yet. Book one to see it here.</p>}</div>
    </div></div>)
}

function Road({ m, setM }) {
  const ph = [['Stop the bleed', 'M0–6', 'Freeze dark stores · sign Reliance & JioMart volume · hire B2B sales · end blanket discounts', 0, 6, 'Gate 1: Bengaluru margin-positive + anchor signed'],
    ['Build the network', 'M6–12', '3,000 partner stores · merchant API live · batching engine', 6, 12, 'Gate 2: 3 cities margin-positive · burn < ₹3 Cr'],
    ['Scale what works', 'M12–24', 'Expand only past the gate · close remaining dark stores · EV rider partners', 12, 24, 'Gate 3: company EBITDA break-even']]
  const orders = m <= 6 ? 0.8 + m / 6 * 0.2 : m <= 12 ? 1 + (m - 6) / 6 * 0.4 : 1.4 + (m - 12) / 12 * 0.7, burn = Math.max(0, 6.1 * (1 - m / 24)), b2b = 20 + 30 * m / 24
  return (<div className="view">
    <div className="head"><div className="hicon">➜</div><div style={{ flex: 1 }}><div className="eyebrow">STRATEGY · 24-MONTH ROADMAP</div>
      <h1>24 months, 3 gates: <span>from ₹6.1 Cr burn to break-even</span></h1>
      <p className="lede">Drag the month to see where the revival stands. Every phase must earn the next.</p></div></div>
    <div className="card" id="roadcard"><div className="slider"><label htmlFor="mo">Month<b>M{m}</b></label><input id="mo" type="range" min="0" max="24" value={m} onChange={e => setM(+e.target.value)} /></div>
      <div className="road"><span style={{ width: m / 24 * 100 + '%' }} /></div>
      <div className="grid g3">{ph.map(([t, w, d, a, b, g]) => <div key={t} className={'phase' + (m >= b ? ' done' : m >= a ? ' on' : '')}><b>{t}</b> <span className="tag t-case">{w}</span><p className="sub" style={{ margin: '6px 0 0', color: 'var(--mute)', fontSize: 13 }}>{d}</p><div className={'gate' + (m >= b ? ' pass' : '')}><i />{g}</div></div>)}</div></div>
    <div className="grid g3" style={{ marginTop: 14 }}>
      {[['Orders per day', orders, v => v.toFixed(2) + ' lakh', 'var(--teal)'], ['Monthly burn', burn, v => '₹' + v.toFixed(1) + ' Cr', 'var(--red)'], ['B2B share of orders', b2b, v => Math.round(v) + '%', 'var(--amber)']].map(([l, v, f, a]) =>
        <div className="card kpi" key={l} style={{ '--acc': a }}><div className="lab">{l}<Tag k="mod" /></div><div className="num"><Count v={v} f={f} /></div></div>)}</div>
  </div>)
}


/* ---------- ambient background ---------- */
function BgFx() {
  const sparks = Array.from({ length: 18 }, (_, i) => ({ l: (i * 53) % 100, t: 40 + (i * 37) % 60, d: (i % 6) * 1.3 }))
  return (<div className="fx" aria-hidden="true">
    <div className="orb a" /><div className="orb b" /><div className="orb c" />
    <svg className="routes" viewBox="0 0 1440 900" preserveAspectRatio="none">
      <path d="M-20 720 C 240 600, 420 820, 700 640 S 1180 420, 1460 520" />
      <path d="M-20 260 C 300 180, 520 380, 820 260 S 1220 120, 1460 220" />
      <path d="M200 920 C 380 700, 640 760, 900 560 S 1300 380, 1460 300" />
      <circle r="4"><animateMotion dur="14s" repeatCount="indefinite" path="M-20 720 C 240 600, 420 820, 700 640 S 1180 420, 1460 520" /></circle>
      <circle r="3.5"><animateMotion dur="18s" repeatCount="indefinite" path="M-20 260 C 300 180, 520 380, 820 260 S 1220 120, 1460 220" /></circle>
      <circle r="3"><animateMotion dur="22s" repeatCount="indefinite" path="M200 920 C 380 700, 640 760, 900 560 S 1300 380, 1460 300" /></circle>
    </svg>
    {sparks.map((x, i) => <span key={i} className="spark" style={{ left: x.l + '%', top: x.t + '%', animationDelay: x.d + 's' }} />)}
  </div>)
}

/* ---------- footer + policies ---------- */
const POLICIES = {
  privacy: ['Privacy Policy', [
    ['What this prototype is', 'An independent student case-competition prototype (IIM Guwahati "Second Serving", Team NorthStar). It is not a live service and does not process real orders, payments or personal data.'],
    ['Data we collect', 'None. There are no accounts, forms that submit to a server, analytics, advertising or tracking cookies. Bookings you create in the demo stay in your browser tab and disappear when you close it.'],
    ['Data stored on your device', 'Your theme choice (light or dark) is saved in your browser\'s local storage so the page remembers it. You can clear it at any time from your browser settings.'],
    ['Third-party services', 'Fonts load from Google Fonts, which receives your IP address as part of a normal web request. If hosted on Vercel, standard server logs may be kept by the host under its own policy.'],
    ['Contact', 'Questions about this prototype can be raised with Team NorthStar through the competition organisers.']]],
  terms: ['Terms of Use', [
    ['Purpose', 'This dashboard is provided for evaluation in a case competition only. It is not investment, legal or business advice.'],
    ['No affiliation', 'Not affiliated with, endorsed by or connected to Dunzo, Reliance Retail, JioMart or any other company named. All names are used only to describe the case.'],
    ['Accuracy', 'Figures marked CASE DATA come from public reporting; everything else is a team estimate at January 2022 prices. Use at your own discretion.']]],
  data: ['Data Sources & Methodology', [
    ['Case data', 'FY22 and FY23 revenue and loss, Reliance\'s $200M investment for 25.8%, Dunzo for Business growth (57%) and profit per order (+50%), 20,000+ merchants: as reported by Inc42, YourStory, Outlook Business and others (see deck appendix).'],
    ['Modelled values', 'Contribution per order = revenue − (rider + discounts + rent/staff/wastage + tech/payment/support). Break-even orders/day = fixed overhead ÷ contribution per order ÷ 30. Burn falls linearly from ₹6.1 Cr (M0) to ₹0 (M24).'],
    ['Assumptions', 'Prices, rider cost, order mix, fixed overhead (₹10 Cr/month) and city snapshots are team estimates and are labelled ASSUMPTION or MODELLED in the interface.']]],
  access: ['Accessibility', [
    ['Commitment', 'The dashboard supports keyboard navigation, visible focus states, light and dark themes and text labels alongside every colour signal.'],
    ['Motion', 'Animations switch off automatically if your device has "reduce motion" enabled.']]],
  disc: ['Disclaimer', [
    ['Prototype only', 'This is a decision-support concept, not a production system. City figures and bookings are illustrative and do not represent real operations.']]]
}
function Footer({ open }) {
  return (<footer className="foot">
    <div className="fgrid">
      <div><div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--ink)' }}><div className="logo" style={{ width: 34, height: 34 }}>◎</div><b>Revival CT</b></div>
        <p style={{ maxWidth: 320 }}>A control-tower prototype for Dunzo's revival as the city's delivery layer for merchants. Built by Team NorthStar for Second Serving, IIM Guwahati.</p></div>
      <div><h4>Product</h4>{[['cmd', 'Command Center'], ['sim', 'Impact Simulator'], ['city', 'City Gates'], ['book', 'Merchant Booking'], ['road', 'Roadmap']].map(([k, l]) => <button key={k} className="lnk" onClick={() => open('nav:' + k)}>{l}</button>)}</div>
      <div><h4>Resources</h4>{[['data', 'Data sources & methodology'], ['access', 'Accessibility'], ['disc', 'Disclaimer']].map(([k, l]) => <button key={k} className="lnk" onClick={() => open(k)}>{l}</button>)}</div>
      <div><h4>Legal</h4>{[['privacy', 'Privacy Policy'], ['terms', 'Terms of Use']].map(([k, l]) => <button key={k} className="lnk" onClick={() => open(k)}>{l}</button>)}</div>
    </div>
    <div className="fbase"><span>© 2026 Team NorthStar · Case-competition prototype · Not affiliated with Dunzo or Reliance</span><span className="mono">v1.0 · Jan 2022 decision view</span></div>
  </footer>)
}
function Policy({ k, close }) {
  useEffect(() => { const e = ev => ev.key === 'Escape' && close(); window.addEventListener('keydown', e); return () => window.removeEventListener('keydown', e) }, [])
  const [title, items] = POLICIES[k]
  return (<div className="modal" onClick={close} role="dialog" aria-modal="true" aria-label={title}>
    <div className="mbox" onClick={e => e.stopPropagation()}>
      <div className="ch"><div><div className="eyebrow">LEGAL · INFO</div><h2>{title}</h2><p style={{ margin: 0 }}>Last updated 9 Dec 2026</p></div><button className="x" onClick={close} aria-label="Close">✕</button></div>
      {items.map(([h, t]) => <div key={h}><h3>{h}</h3><p>{t}</p></div>)}
    </div></div>)
}

/* ---------- shell + auto-presenter ---------- */
const NAV = [['Command', [['cmd', 'Command Center', '◎']]], ['Strategy', [['sim', 'Impact Simulator', '⚖'], ['road', '24-Month Roadmap', '➜']]], ['Operations', [['city', 'City Gates', '⌂'], ['book', 'Merchant Booking', '✚']]]]
const TITLES = { cmd: 'Command Center', sim: 'Impact Simulator', road: '24-Month Roadmap', city: 'City Gates', book: 'Merchant Booking' }
const STEPS = [
  { v: 'cmd', t: 'Welcome to the Dunzo Revival Control Tower: one view of the delivery-layer strategy.', spot: 'kpis' },
  { v: 'cmd', t: 'Every asset-light order earns ₹14–17. The dark-store order lost ₹82.' },
  { v: 'sim', t: 'Watch the B2B share rise from 30% to 50%: break-even falls to 2.07 lakh orders a day.', spot: 'sliders', anim: true },
  { v: 'city', t: 'Each city runs its own P&L. No city grows until it passes its margin gate.', spot: 'citytable' },
  { v: 'book', t: 'Merchants book same-day delivery in one click: pay as you use, cheaper afternoon batches.', spot: 'bookform' },
  { v: 'road', t: '24 months, 3 gates: from ₹6.1 Cr monthly burn to break-even.', spot: 'roadcard', month: true },
  { v: 'cmd', t: 'Same Dunzo. Same war. Different decision.' }]
const DUR = 7000

export default function App() {
  const [view, setView] = useState('cmd')
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('dz-theme') || 'dark' } catch (e) { return 'dark' } })
  const [s, setS] = useState(BASE); const [m, setM] = useState(12); const [t, setT] = useState(null)
  const [pres, setPres] = useState(false); const [step, setStep] = useState(0); const [p, setP] = useState(0)
  const [pol, setPol] = useState(null)
  useEffect(() => { const mv = e => { const c = e.target.closest && e.target.closest('.card'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px') }; window.addEventListener('pointermove', mv); return () => window.removeEventListener('pointermove', mv) }, [])
  const openPol = k => { if (k.startsWith('nav:')) { setView(k.slice(4)); window.scrollTo({ top: 0, behavior: 'smooth' }) } else setPol(k) }
  const [filter, setFilter] = useState('all'); const [banner, setBanner] = useState(true); const [lens, setLens] = useState('Leadership')
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('dz-theme', theme) } catch (e) { } }, [theme])
  const toast = msg => { setT(msg); setTimeout(() => setT(null), 2600) }
  useEffect(() => {
    if (!pres) return; const st = STEPS[step]; setView(st.v); let anim
    if (st.anim) { setS({ ...BASE, b2b: 30, groc: 30 }); let b = 30; anim = setInterval(() => { b += 2; setS(x => ({ ...x, b2b: Math.min(50, b) })); if (b >= 50) clearInterval(anim) }, 180) }
    if (st.month) { setM(0); let mm = 0; anim = setInterval(() => { mm += 1; setM(Math.min(24, mm)); if (mm >= 24) clearInterval(anim) }, 220) }
    const start = performance.now(); let raf
    const tick = now => { const q = (now - start) / DUR; setP(Math.min(1, q)); if (q < 1) raf = requestAnimationFrame(tick); else { if (step + 1 < STEPS.length) setStep(step + 1); else { setPres(false); setStep(0) } } }
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearInterval(anim) }
  }, [pres, step])
  useEffect(() => {
    const k = e => { if (!pres) return; if (e.key === 'Escape') setPres(false); if (e.key === 'ArrowRight') setStep(x => Math.min(STEPS.length - 1, x + 1)); if (e.key === 'ArrowLeft') setStep(x => Math.max(0, x - 1)) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [pres])
  useEffect(() => {
    document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot'))
    if (pres && STEPS[step].spot) { const id = setTimeout(() => { const el = document.getElementById(STEPS[step].spot); if (el) { el.classList.add('spot'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }) } }, 500); return () => clearTimeout(id) }
  }, [pres, step, view])
  const V = { cmd: <Command go={setView} filter={filter} />, sim: <Sim s={s} setS={setS} />, city: <Cities />, book: <Book toast={toast} />, road: <Road m={m} setM={setM} /> }[view]
  return (<><BgFx /><div className="app">
    <aside className="side">
      <div className="brand"><div className="logo">◎</div><div><b>Revival <span>CT</span></b><small>Dunzo delivery-layer control tower</small></div></div>
      <div className="tabs3">{['Leadership', 'Operations', 'Risk'].map(x => <button key={x} className={lens === x ? 'on' : ''} onClick={() => { setLens(x); setView(x === 'Operations' ? 'city' : x === 'Risk' ? 'road' : 'cmd') }}>{x}</button>)}</div>
      {NAV.map(([g, items]) => <div key={g}><div className="grp">{g}</div>{items.map(([k, l, i]) => <button key={k} className={'nav' + (view === k ? ' on' : '')} onClick={() => { setPres(false); setView(k) }}><i aria-hidden="true">{i}</i>{l}</button>)}</div>)}
      <div className="sidecard"><div style={{ color: 'var(--ink)', display: 'flex', justifyContent: 'center' }}><Mascot size={92} /></div>
        <b>Prototype data</b><p style={{ margin: '6px 0' }}>Jan 2022 decision view. Case figures as reported; everything else modelled and reconciled to them. Not a live system.</p>
        <Tag k="case" /><Tag k="mod" /><Tag k="ass" />
        <div className="feed"><div><b className="mono">06:30</b><br />Merchant API</div><div><b className="mono">06:45</b><br />Rider app</div><div><b className="mono">07:00</b><br />City P&amp;L</div><div><b className="mono">Live</b><br />Partner stock</div></div></div>
    </aside>
    <div>
      <div className="top">
        <span className="crumb">{lens} / <b>{TITLES[view]}</b></span><span className="proto">⚗ Prototype · Jan 2022 view</span><span className="sp" />
        <div className="seg">{[['all', 'All streams'], ['b2b', 'B2B'], ['con', 'Consumer']].map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => { setFilter(k); setView('cmd') }}>{l}</button>)}</div>
        <div className="chip"><b>Jan 2022</b><small className="mono">decision · M0 → M24</small></div>
        <button className="btn pri" onClick={() => { setStep(0); setPres(x => !x) }}>{pres ? '■ Stop demo' : '▶ Guided demo'}</button>
        <button className="btn" onClick={() => setTheme(x => x === 'light' ? 'dark' : 'light')} aria-label="Switch light or dark theme">{theme === 'light' ? '☾' : '☀'}</button>
      </div>
      <main>
        {banner && <div className="banner"><span style={{ color: 'var(--amber)' }}>ⓘ</span><div><b>Prototype · Jan 2022 decision view.</b><p>Built on reported Dunzo figures (FY22–FY23, D4B results); every other number is a team estimate reconciled to them. Not a live system.</p><Tag k="case" /><Tag k="stat" /><Tag k="mod" /><Tag k="ass" /></div><button className="x" aria-label="Dismiss" onClick={() => setBanner(false)}>✕</button></div>}
        <div key={view}>{V}</div>
        <Footer open={openPol} />
      </main>
    </div>
    {pres && <div className="pres" role="status"><div style={{ color: 'var(--ink)' }}><Mascot size={70} /></div>
      <div style={{ flex: 1 }}><small>Guided demo · step {step + 1} of {STEPS.length} · ← → to skip · Esc to stop</small><p key={step} className="view">{STEPS[step].t}</p><div className="prog"><span style={{ width: p * 100 + '%' }} /></div></div>
      <button className="btn" onClick={() => setPres(false)}>Stop</button></div>}
    {t && <div className="toast">{t}</div>}
    {pol && <Policy k={pol} close={() => setPol(null)} />}
  </div></>)
}
