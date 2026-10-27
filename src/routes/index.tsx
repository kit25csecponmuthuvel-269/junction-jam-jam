import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FlowGrid — Real-Time Traffic Management" },
      { name: "description", content: "Live city traffic monitoring: intersections, signals, congestion and incidents in real time." },
      { property: "og:title", content: "FlowGrid — Real-Time Traffic Management" },
      { property: "og:description", content: "Live city traffic monitoring dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Signal = "green" | "amber" | "red";
type Junction = { id: string; name: string; x: number; y: number; load: number; signal: Signal; timer: number };

const initial: Junction[] = [
  { id: "J1", name: "Anna Salai", x: 15, y: 20 },
  { id: "J2", name: "Central Sq", x: 50, y: 20 },
  { id: "J3", name: "Harbor Rd", x: 85, y: 20 },
  { id: "J4", name: "Mount Rd", x: 15, y: 55 },
  { id: "J5", name: "City Hub", x: 50, y: 55 },
  { id: "J6", name: "Tech Park", x: 85, y: 55 },
  { id: "J7", name: "Lake View", x: 32, y: 88 },
  { id: "J8", name: "Rail Stn", x: 68, y: 88 },
].map((j, i) => ({ ...j, load: 30 + i * 8, signal: (["green", "red", "amber"] as Signal[])[i % 3]!, timer: 10 + i * 3 }));

const roads: [number, number][] = [[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5],[3,6],[4,6],[4,7],[5,7],[6,7]];
const incidentPool = ["Minor collision", "Vehicle breakdown", "Road work", "Water logging", "VIP movement", "Signal fault"];

const loadColor = (l: number) => (l > 75 ? "var(--jam)" : l > 50 ? "var(--slow)" : "var(--flow)");
const sigColor: Record<Signal, string> = { green: "var(--flow)", amber: "var(--slow)", red: "var(--jam)" };

function Index() {
  const [js, setJs] = useState(initial);
  const [incidents, setIncidents] = useState<{ t: string; msg: string; at: string }[]>([]);
  const [history, setHistory] = useState<number[]>(Array(40).fill(45));
  const [auto, setAuto] = useState(true);
  const [now, setNow] = useState("");

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date().toLocaleTimeString());
      setJs((prev) => {
        const next = prev.map((j) => {
          let load = Math.max(5, Math.min(100, j.load + (Math.random() - 0.5) * 12));
          let timer = j.timer - 1;
          let signal = j.signal;
          if (timer <= 0) {
            signal = signal === "green" ? "amber" : signal === "amber" ? "red" : "green";
            const base = signal === "amber" ? 3 : signal === "green" ? (auto ? Math.round(10 + load / 4) : 20) : 15;
            timer = base;
          }
          if (signal === "green") load = Math.max(5, load - 2);
          return { ...j, load, signal, timer };
        });
        const avg = next.reduce((s, j) => s + j.load, 0) / next.length;
        setHistory((h) => [...h.slice(1), avg]);
        return next;
      });
      if (Math.random() < 0.08) {
        const j = initial[Math.floor(Math.random() * initial.length)]!;
        setIncidents((i) => [{ t: j.name, msg: incidentPool[Math.floor(Math.random() * incidentPool.length)]!, at: new Date().toLocaleTimeString() }, ...i].slice(0, 8));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [auto]);

  const avg = Math.round(js.reduce((s, j) => s + j.load, 0) / js.length);
  const jams = js.filter((j) => j.load > 75).length;
  const vehicles = Math.round(avg * 142);
  const speed = Math.round(60 - avg * 0.45);

  const forceGreen = (id: string) => setJs((p) => p.map((j) => (j.id === id ? { ...j, signal: "green", timer: 25 } : j)));

  return (
    <div className="min-h-screen bg-background text-foreground font-mono">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-flow" />
          <h1 className="font-display text-2xl tracking-tight">FLOWGRID<span className="text-primary">/</span>TMS</h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>LIVE · {now}</span>
          <button onClick={() => setAuto((a) => !a)} className={`rounded border px-3 py-1.5 transition ${auto ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
            Adaptive signals: {auto ? "ON" : "OFF"}
          </button>
        </div>
      </header>

      <main className="grid gap-4 p-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[["Avg congestion", `${avg}%`], ["Vehicles / hr", vehicles.toLocaleString()], ["Avg speed", `${speed} km/h`], ["Hotspots", jams]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border bg-card p-4">
                <div className="text-xs uppercase text-muted-foreground">{k}</div>
                <div className="mt-1 font-display text-3xl">{v}</div>
              </div>
            ))}
          </div>

          <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border bg-card grid-bg">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              {roads.map(([a, b], i) => {
                const l = (js[a]!.load + js[b]!.load) / 2;
                return (
                  <g key={i}>
                    <line x1={js[a]!.x} y1={js[a]!.y} x2={js[b]!.x} y2={js[b]!.y} stroke="var(--road)" strokeWidth={2.4} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 14 }} />
                    <line x1={js[a]!.x} y1={js[a]!.y} x2={js[b]!.x} y2={js[b]!.y} stroke={loadColor(l)} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 4, transition: "stroke 1s" }} strokeDasharray="6 6" className="flow-dash" />
                  </g>
                );
              })}
            </svg>
            {js.map((j) => (
              <button key={j.id} onClick={() => forceGreen(j.id)} title="Force green" style={{ left: `${j.x}%`, top: `${j.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-background/90 px-2 py-1 text-left text-[10px] backdrop-blur hover:border-primary">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: sigColor[j.signal], boxShadow: `0 0 8px ${sigColor[j.signal]}` }} />
                  <span className="font-semibold">{j.id}</span>
                  <span className="text-muted-foreground">{j.timer}s</span>
                </div>
                <div className="text-muted-foreground">{j.name}</div>
              </button>
            ))}
            <div className="absolute bottom-3 left-3 flex gap-3 rounded bg-background/80 px-3 py-1.5 text-[11px]">
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-flow" />Free</span>
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-slow" />Slow</span>
              <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-jam" />Jam</span>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-2 text-xs uppercase text-muted-foreground">City congestion · last 40s</div>
            <div className="flex h-24 items-end gap-1">
              {history.map((h, i) => (
                <div key={i} className="flex-1 rounded-t" style={{ height: `${h}%`, background: loadColor(h), transition: "height .5s" }} />
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-3 text-xs uppercase text-muted-foreground">Junctions</div>
            <ul className="space-y-2.5">
              {js.map((j) => (
                <li key={j.id} className="text-sm">
                  <div className="flex justify-between"><span>{j.id} · {j.name}</span><span>{Math.round(j.load)}%</span></div>
                  <div className="mt-1 h-1.5 rounded bg-muted"><div className="h-full rounded" style={{ width: `${j.load}%`, background: loadColor(j.load), transition: "width 1s" }} /></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-3 text-xs uppercase text-muted-foreground">Incident feed</div>
            {incidents.length === 0 && <p className="text-sm text-muted-foreground">No incidents reported.</p>}
            <ul className="space-y-2">
              {incidents.map((i, k) => (
                <li key={k} className="border-l-2 border-jam pl-3 text-sm">
                  <div>{i.msg}</div>
                  <div className="text-xs text-muted-foreground">{i.t} · {i.at}</div>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted-foreground">Tip: click a junction on the map to force its signal green.</p>
        </aside>
      </main>
    </div>
  );
}
