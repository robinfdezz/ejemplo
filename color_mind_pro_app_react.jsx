import React, { useState, useEffect, useRef } from "react";
import chroma from "chroma-js";
import { motion } from "framer-motion";

// ColorMind Pro - Single-file React component (TailwindCSS + chroma-js + framer-motion)
// Default export a React component. Designed to be dropped into a React + Tailwind project.

const AREAS = [
  { key: "tech", label: "Tecnología", hints: ["azul", "gris", "neón"] },
  { key: "veterinaria", label: "Veterinaria", hints: ["verde", "marrón", "pastel"] },
  { key: "ingenieria", label: "Ingeniería Industrial", hints: ["gris", "amarillo industrial", "azul profundo"] },
  { key: "marketing", label: "Marketing", hints: ["naranja", "rosa brillante", "negro"] },
  { key: "gastronomia", label: "Gastronomía", hints: ["rojo", "crema", "madera"] },
  { key: "medicina", label: "Medicina", hints: ["azul clínico", "blanco", "verde suave"] },
  { key: "moda", label: "Moda", hints: ["negro", "oro", "crema"] },
  { key: "arquitectura", label: "Arquitectura", hints: ["gris concreto", "verde musgo", "óxido"] },
  { key: "videojuegos", label: "Videojuegos", hints: ["neón", "púrpura", "negro"] },
];

const HARMONIES = ["complementary", "analogous", "monochrome", "triad", "tetrad", "random"];

function toCMYK(hex) {
  // Convert HEX to CMYK (0-100)
  const rgb = chroma(hex).rgb();
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const k = 1 - Math.max(r, g, b);
  if (k === 1) return [0, 0, 0, 100];
  const c = Math.round(((1 - r - k) / (1 - k)) * 100);
  const m = Math.round(((1 - g - k) / (1 - k)) * 100);
  const y = Math.round(((1 - b - k) / (1 - k)) * 100);
  return [c, m, y, Math.round(k * 100)];
}

function formatColor(hex, format) {
  const h = chroma(hex);
  switch (format) {
    case "HEX":
      return h.hex();
    case "RGB":
      return h.css();
    case "HSL":
      return h.css("hsl");
    case "HSV":
      const [hue, sat, val] = h.hsv();
      return `hsv(${Math.round(hue)}, ${Math.round(sat * 100)}%, ${Math.round(val * 100)}%)`;
    case "CMYK":
      return `cmyk(${toCMYK(h.hex()).join("%, ")}% )`;
    default:
      return h.hex();
  }
}

export default function ColorMindPro() {
  const [area, setArea] = useState(AREAS[0].key);
  const [count, setCount] = useState(5);
  const [format, setFormat] = useState("HEX");
  const [harmony, setHarmony] = useState("analogous");
  const [palette, setPalette] = useState([]);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("colormind_history")) || [];
    } catch {
      return [];
    }
  });
  const previewRef = useRef();

  useEffect(() => {
    generatePalette();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem("colormind_history", JSON.stringify(history.slice(0, 50)));
  }, [history]);

  function pickBaseColorForArea(arKey) {
    // heuristic mapping - you can expand this mapping to be data-driven
    const map = {
      tech: ["#0ea5e9", "#0f172a", "#06b6d4"],
      veterinaria: ["#10b981", "#6ee7b7", "#6b7280"],
      ingenieria: ["#374151", "#f59e0b", "#0ea5e9"],
      marketing: ["#fb7185", "#f97316", "#111827"],
      gastronomia: ["#ef4444", "#f97316", "#fef3c7"],
      medicina: ["#2563eb", "#93c5fd", "#f8fafc"],
      moda: ["#111827", "#f59e0b", "#fde68a"],
      arquitectura: ["#94a3b8", "#334155", "#b45309"],
      videojuegos: ["#7c3aed", "#0f172a", "#06b6d4"],
    };
    const pool = map[arKey] || ["#6b7280"];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generatePalette(opts = {}) {
    const areaKey = opts.area || area;
    const n = opts.count || count;
    const mode = opts.harmony || harmony;

    let base = opts.base || pickBaseColorForArea(areaKey);

    let cols = [];
    if (mode === "random") {
      cols = Array.from({ length: n }, () => chroma.random().hex());
    } else if (mode === "monochrome") {
      cols = chroma.scale([chroma(base).darken(2), chroma(base).brighten(2)]).mode("lab").colors(n);
    } else if (mode === "complementary") {
      const comp = chroma(base).set("hsl.h", "+=180").hex();
      cols = chroma.scale([base, comp]).mode("lab").colors(n);
    } else if (mode === "analogous") {
      const h = chroma(base).hsl()[0] || 200;
      const degrees = [-30, -15, 0, 15, 30];
      cols = Array.from({ length: n }, (_, i) => chroma.hsl((h + degrees[i % degrees.length] + 360) % 360, 0.6, 0.5).hex());
    } else if (mode === "triad") {
      const h = chroma(base).hsl()[0] || 200;
      cols = Array.from({ length: n }, (_, i) => chroma.hsl((h + i * 120) % 360, 0.6, 0.5).hex());
    } else if (mode === "tetrad") {
      const h = chroma(base).hsl()[0] || 200;
      cols = Array.from({ length: n }, (_, i) => chroma.hsl((h + i * 90) % 360, 0.6, 0.5).hex());
    } else {
      cols = chroma.scale([chroma(base).darken(1.5), chroma(base).brighten(1.2)]).mode("lab").colors(n);
    }

    setPalette(cols);
    setHistory((histo) => [{ id: Date.now(), area: areaKey, colors: cols, harmony: mode }, ...histo]);
  }

  function handleRegenerate() {
    // keep same settings but get a new palette (new base pick)
    generatePalette({ area, count, harmony });
  }

  function downloadJSON() {
    const data = { area, format, harmony, count, palette };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `palette_${area}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyColor(code) {
    navigator.clipboard.writeText(code);
  }

  function exportPNG() {
    // simple PNG export by drawing a horizontal swatch canvas
    const w = 1200;
    const h = 200;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const sw = w / Math.max(palette.length, 1);
    palette.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(i * sw, 0, sw, h);
    });
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `palette_${area}_${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function applyToMockup(type) {
    // simple mockup examples: returns JSX preview
    if (type === "app") {
      return (
        <div className="w-full flex gap-2 items-start">
          <div className="rounded-xl p-4 w-1/2 shadow-2xl" style={{ background: palette[0] || "#0f172a" }}>
            <div className="text-white font-semibold">App Header</div>
            <div className="mt-4 bg-white/20 rounded p-3">Botón principal</div>
          </div>
          <div className="rounded-xl p-4 w-1/2" style={{ background: palette[1] || "#111827" }}>
            <div className="text-white font-semibold">Card Title</div>
            <div className="mt-4 bg-white/10 rounded p-3">Contenido</div>
          </div>
        </div>
      );
    }
    if (type === "business") {
      return (
        <div className="flex gap-4 items-center">
          <div className="p-4 rounded shadow" style={{ background: palette[0] || "#fff" }}>
            <div className="font-bold">Logo</div>
          </div>
          <div className="p-3">
            <div className="font-bold text-lg">Nombre Empresa</div>
            <div className="text-sm text-gray-500">Tagline</div>
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-[#061224] to-[#081229] text-gray-100">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">ColorMind Pro</h1>
            <p className="text-sm text-gray-400">Generador inteligente de paletas por industria — estilo tech</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { setPalette([]); setHistory([]); localStorage.removeItem("colormind_history"); }} className="px-3 py-2 rounded bg-gray-800/60 hover:bg-gray-800/80">Limpiar historial</button>
            <button onClick={() => { setArea(AREAS[Math.floor(Math.random()*AREAS.length)].key); handleRegenerate(); }} className="px-3 py-2 rounded bg-gradient-to-r from-purple-500 to-indigo-500 shadow-lg">Aleatorio área</button>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="col-span-1 md:col-span-1 bg-white/5 p-4 rounded-2xl">
            <h2 className="font-semibold mb-3">Configuración</h2>

            <label className="block text-xs text-gray-300">Área</label>
            <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full mt-2 p-2 rounded bg-white/5">
              {AREAS.map((a) => (
                <option value={a.key} key={a.key}>{a.label}</option>
              ))}
            </select>

            <label className="block text-xs text-gray-300 mt-3">Cantidad de colores: {count}</label>
            <input type="range" min={2} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full mt-2" />

            <label className="block text-xs text-gray-300 mt-3">Formato</label>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="w-full mt-2 p-2 rounded bg-white/5">
              {["HEX", "RGB", "HSL", "HSV", "CMYK"].map((f) => (<option value={f} key={f}>{f}</option>))}
            </select>

            <label className="block text-xs text-gray-300 mt-3">Armonía</label>
            <select value={harmony} onChange={(e) => setHarmony(e.target.value)} className="w-full mt-2 p-2 rounded bg-white/5">
              {HARMONIES.map((h) => (<option value={h} key={h}>{h}</option>))}
            </select>

            <div className="flex gap-2 mt-4">
              <button onClick={() => generatePalette({ area, count, harmony })} className="flex-1 py-2 rounded bg-gradient-to-r from-cyan-400 to-blue-500 font-semibold">Generar</button>
              <button onClick={handleRegenerate} className="py-2 px-3 rounded bg-gray-800/60">Regenerar</button>
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={downloadJSON} className="flex-1 py-2 rounded border border-white/10">Descargar JSON</button>
              <button onClick={exportPNG} className="py-2 px-3 rounded border border-white/10">Exportar PNG</button>
            </div>

            <div className="mt-4 text-sm text-gray-400">
              <strong>Opciones extra:</strong>
              <ul className="list-disc list-inside mt-2">
                <li>Generación por palabra clave (usa armonía "random" + keyword heuristics)</li>
                <li>Copiar paleta a portapapeles en múltiples formatos</li>
                <li>Compatibilidad futura: exportar a Figma/Sketch/AI</li>
              </ul>
            </div>
          </section>

          <section className="col-span-1 md:col-span-2 bg-white/3 p-4 rounded-2xl">
            <div className="flex items-start justify-between">
              <h2 className="font-semibold">Paleta</h2>
              <div className="text-sm text-gray-300">Área: {AREAS.find(a=>a.key===area)?.label}</div>
            </div>

            <div className="mt-4 rounded overflow-hidden shadow-lg">
              <div className="flex">
                {palette.length === 0 && (
                  <div className="p-8 text-gray-400">Aún no hay paleta — haz click en Generar</div>
                )}
                {palette.map((c, i) => (
                  <motion.div key={c+i} layout whileHover={{ scale: 1.03 }} className="flex-1 p-6 flex flex-col items-center justify-between" style={{ background: c }}>
                    <div className={`w-full text-xs text-${chroma(c).luminance() < 0.5 ? "white" : "black"} font-medium`}> </div>
                    <div className="mt-6 w-full text-center bg-white/10 rounded py-2">
                      <div className="font-semibold">{formatColor(c, format)}</div>
                      <div className="text-[10px] mt-1 opacity-80">{c.toUpperCase()}</div>
                      <div className="mt-2 flex gap-2 justify-center">
                        <button onClick={() => copyColor(formatColor(c, format))} className="text-xs px-2 py-1 rounded bg-black/30">Copiar</button>
                        <button onClick={() => navigator.clipboard.writeText(c)} className="text-xs px-2 py-1 rounded bg-white/20">Copiar HEX</button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-medium mb-3">Previsualizaciones</h3>
              <div className="space-y-4">
                <div className="p-4 rounded bg-white/5">{applyToMockup("app")}</div>
                <div className="p-4 rounded bg-white/5">{applyToMockup("business")}</div>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-medium mb-3">Historial (local)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {history.map((h) => (
                  <div key={h.id} className="p-2 rounded bg-white/5 cursor-pointer" onClick={() => { setPalette(h.colors); setArea(h.area); setHarmony(h.harmony); setCount(h.colors.length); }}>
                    <div className="flex h-10 overflow-hidden rounded">
                      {h.colors.map((c) => (<div key={c} style={{ background: c }} className="flex-1" />))}
                    </div>
                    <div className="text-xs mt-1 text-gray-300">{AREAS.find(a=>a.key===h.area)?.label} · {h.harmony}</div>
                  </div>
                ))}
              </div>
            </div>

          </section>
        </main>

        <footer className="mt-8 text-center text-sm text-gray-500">ColorMind Pro — generador de paletas • Diseño tech futurista</footer>
      </div>
    </div>
  );
}
