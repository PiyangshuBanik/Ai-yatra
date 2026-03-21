/**
 * YatraAI v4.3 - Clean & Dynamic Edition
 * FIXED: Replaced "robotic" font with clean, minimal 'Inter'.
 * FIXED: Simpler, elegant Dark Mode (monochromatic slate/indigo).
 * FIXED: Multicolored, varied Light Mode (teal, amber, rose, sky blue).
 * FIXED: Added extra 3D floating shapes + mouse parallax via Three.js.
 * FIXED: Added scroll reveal effects across all views.
 */

import React, {
  useState, useEffect, useRef, useCallback, useContext, createContext,
} from 'react';
import {
  Home, Map, Wallet, Settings, Globe, Send, Zap, MapPin,
  Sun, Moon, Plus, Trash2, X, Bot, Clock, DollarSign, Hotel,
  Utensils, Camera, Navigation, Users, Sparkles, AlertCircle,
  CheckCircle, Loader2, RefreshCw, Crosshair, LogOut, UserPlus,
  Copy, Shield, ChevronLeft, Key, Check, MessageCircle,
  MinusCircle, ArrowRight, Bookmark, Image as ImgIcon,
} from 'lucide-react';

// ─── ENV & LOCAL STORAGE ──────────────────────────────────────────────────────
const getGroqKey = () => { try { return localStorage.getItem('GROQ_KEY') || ''; } catch { return ''; } };
const getUnsplashKey = () => { try { return localStorage.getItem('UNSPLASH_KEY') || ''; } catch { return ''; } };

const ls = {
  get: (k, def = null) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
};

// ─── THEME CONTEXT ─────────────────────────────────────────────────────────────
const ThemeCtx = createContext({ dark: true, toggle: () => { } });
const useTheme = () => useContext(ThemeCtx);

// ─── GROQ & UNSPLASH ───────────────────────────────────────────────────────────
const callGroq = async (system, userMsg, json = false, history = []) => {
  const key = getGroqKey();
  if (!key) throw new Error('Groq API Key missing. Please add it in Settings.');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile', max_tokens: 4096, temperature: 0.7,
      messages: [{ role: 'system', content: system }, ...history, { role: 'user', content: userMsg }],
      response_format: json ? { type: 'json_object' } : { type: 'text' },
    }),
  });
  const d = await res.json();
  if (d.error) throw new Error(d.error.message);
  return d.choices[0].message.content;
};

const fetchPhotos = async (query, n = 5) => {
  const key = getUnsplashKey();
  if (!key) return [];
  try {
    const r = await fetch(
      `https://api.unsplash.com/photos/search?query=${encodeURIComponent(query)}&per_page=${n}&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${key}` } }
    );
    const d = await r.json();
    return (d.results || []).map(p => ({ url: p.urls.regular, credit: p.user.name }));
  } catch { return []; }
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 10);
const genCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dateNow = () => new Date().toLocaleString();
const AVATARS = ['🧑‍💻', '👩‍🎤', '🧑‍🚀', '👨‍🎨', '👩‍🔬', '🧑‍✈️', '👨‍🍳', '👩‍💼', '🧙', '🦸', '🧝', '🥷'];
const GRAD_OPTS = ['#14b8a6,#3b82f6', '#f59e0b,#f43f5e', '#8b5cf6,#06b6d4', '#10b981,#3b82f6'];
const toINR = (v) => Number(String(v).replace(/[^0-9.]/g, '') || 0).toLocaleString('en-IN');

// ─── THEME TOKENS ─────────────────────────────────────────────────────────────
// Simple Dark vs Multicolored Light
const tk = (dark) => ({
  page: dark ? 'bg-transparent text-gray-100' : 'bg-transparent text-gray-900',
  card: dark ? 'bg-[#181a20]/90 border-white/5 shadow-xl backdrop-blur-xl' : 'bg-white/90 border-gray-100 shadow-xl backdrop-blur-xl',
  cardHov: dark ? 'hover:bg-[#1f222a]' : 'hover:bg-white hover:shadow-2xl',
  text: dark ? 'text-white' : 'text-gray-900',
  sub: dark ? 'text-gray-300' : 'text-gray-600',
  muted: dark ? 'text-gray-500' : 'text-gray-500',
  input: dark ? 'bg-[#0f1115] border-white/10 text-white placeholder-gray-600 focus:border-indigo-500'
    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-teal-500 focus:bg-white',
  row: dark ? 'bg-white/[0.02]' : 'bg-gray-50',
  navBg: dark ? 'rgba(15,17,21,0.85)' : 'rgba(255,255,255,0.9)',
  navBorder: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
  tabBar: dark ? 'bg-[#0f1115]' : 'bg-gray-100',
  divider: dark ? 'border-white/5' : 'border-gray-100',
  selBg: dark ? 'bg-[#0f1115] border-white/10 text-white' : 'bg-white border-gray-200 text-gray-900',
});

// ─── SCROLL REVEAL HOOK ───────────────────────────────────────────────────────
const Reveal = ({ children, delay = 0, y = 20, className = '' }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { threshold: 0.1 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${className}`}
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : `translateY(${y}px)`, transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
};

// ─── THREE.JS SCENE ───────────────────────────────────────────────────────────
const ThreeGlobe = () => {
  const { dark } = useTheme();
  const mountRef = useRef(null);
  const threeRef = useRef(null);

  useEffect(() => {
    let raf;
    const tryBuild = () => {
      if (!window.THREE || !mountRef.current || threeRef.current) return;
      const THREE = window.THREE;
      const W = window.innerWidth, H = window.innerHeight;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 1000);
      camera.position.z = 28;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(W, H);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      mountRef.current.innerHTML = '';
      mountRef.current.appendChild(renderer.domElement);

      // Main Globe
      const gMat = new THREE.MeshPhongMaterial({ wireframe: true, transparent: true, opacity: 0.15 });
      const globe = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 48), gMat);
      scene.add(globe);

      // Inner Core
      const igMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.05 });
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(9.5, 32, 32), igMat));

      // 3D Floating Shapes
      const shapes = [];
      const addShape = (geo, pos, speed, floatOffset) => {
        const mat = new THREE.MeshPhongMaterial({ wireframe: true, transparent: true, opacity: 0.2 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(...pos);
        scene.add(mesh);
        shapes.push({ mesh, mat, speed, floatOffset });
      };

      addShape(new THREE.IcosahedronGeometry(2, 0), [-14, 8, -5], 0.01, 0);
      addShape(new THREE.TorusKnotGeometry(1.5, 0.4, 64, 8), [15, -6, -10], -0.008, 2);
      addShape(new THREE.TetrahedronGeometry(2.5, 0), [-12, -9, -8], 0.012, 4);

      // Particles
      const pts = [];
      for (let i = 0; i < 200; i++) {
        const phi = Math.acos(1 - 2 * i / 200);
        const theta = Math.sqrt(200 * Math.PI) * phi;
        const r = 10 + Math.random() * 8;
        pts.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const pMat = new THREE.PointsMaterial({ size: 0.08, transparent: true, opacity: 0.5 });
      scene.add(new THREE.Points(pGeo, pMat));

      const ambL = new THREE.AmbientLight(0xffffff, 0.6);
      const dirL = new THREE.DirectionalLight(0xffffff, 1.2);
      dirL.position.set(15, 10, 8);
      scene.add(ambL, dirL);

      threeRef.current = { renderer, scene, camera, globe, gMat, igMat, shapes, pMat, dirL };

      // Mouse Parallax Logic
      let targetX = 0, targetY = 0;
      const onMouseMove = (e) => {
        targetX = (e.clientX / window.innerWidth) * 2 - 1;
        targetY = -(e.clientY / window.innerHeight) * 2 + 1;
      };
      window.addEventListener('mousemove', onMouseMove);

      let t = 0;
      const animate = () => {
        raf = requestAnimationFrame(animate);
        t += 0.01;

        // Rotate globe
        globe.rotation.y += 0.001;
        globe.rotation.x = Math.sin(t * 0.2) * 0.02;

        // Animate floating shapes
        shapes.forEach(s => {
          s.mesh.rotation.x += s.speed;
          s.mesh.rotation.y += s.speed;
          s.mesh.position.y += Math.sin(t + s.floatOffset) * 0.015;
        });

        // Parallax Camera
        camera.position.x += (targetX * 3 - camera.position.x) * 0.02;
        camera.position.y += (targetY * 3 - camera.position.y) * 0.02;
        camera.lookAt(scene.position);

        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', onResize);

      threeRef.current._cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('mousemove', onMouseMove);
        renderer.dispose();
      };
    };

    if (window.THREE) tryBuild();
    else { const t = setInterval(() => { if (window.THREE) { clearInterval(t); tryBuild(); } }, 120); return () => clearInterval(t); }
    return () => { threeRef.current?._cleanup?.(); };
  }, []);

  useEffect(() => {
    if (!threeRef.current) return;
    const { gMat, igMat, shapes, pMat, dirL } = threeRef.current;

    // Simple Dark vs Multicolored Light
    gMat.color.set(dark ? 0x6366f1 : 0x14b8a6); // Indigo vs Teal
    gMat.opacity = dark ? 0.1 : 0.15;

    igMat.color.set(dark ? 0x1e1b4b : 0xe0f2fe);
    igMat.opacity = dark ? 0.05 : 0.3;

    pMat.color.set(dark ? 0x4f46e5 : 0x0ea5e9);
    dirL.color.set(dark ? 0x818cf8 : 0x14b8a6);

    const shapeColors = dark
      ? [0x475569, 0x64748b, 0x4f46e5] // Slate & Indigo
      : [0xf43f5e, 0xf59e0b, 0x3b82f6]; // Rose, Amber, Blue

    shapes.forEach((s, i) => {
      s.mat.color.set(shapeColors[i % shapeColors.length]);
      s.mat.opacity = dark ? 0.15 : 0.25;
    });
  }, [dark]);

  return (
    <div ref={mountRef}
      className="fixed inset-0 -z-10 pointer-events-none transition-all duration-700"
      style={{
        background: dark
          ? 'radial-gradient(circle at top right, #1f2937 0%, #111827 40%, #030712 100%)' // Simple dark
          : 'radial-gradient(circle at top left, #f0fdfa 0%, #e0f2fe 50%, #fdf4ff 100%)' // Multi-pastel light
      }} />
  );
};

// ─── GLASS CARD ───────────────────────────────────────────────────────────────
const G = ({ children, className = '', onClick, style }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  return (
    <div onClick={onClick} style={style}
      className={`relative rounded-2xl border transition-all duration-300
        ${t.card} ${onClick ? `cursor-pointer ${t.cardHov}` : ''} ${className}`}>
      {children}
    </div>
  );
};

// ─── BUTTON ───────────────────────────────────────────────────────────────────
const Btn = ({ children, icon: I, primary, sm, danger, className = '', onClick, disabled, loading }) => {
  const { dark } = useTheme();
  return (
    <button onClick={onClick} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 select-none disabled:opacity-50 disabled:cursor-not-allowed
        ${sm ? 'px-3 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'}
        ${primary ? (dark
          ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'
          : 'bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-400 hover:to-blue-400 text-white shadow-lg')
          : danger ? (dark ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30' : 'bg-rose-100 text-rose-600 hover:bg-rose-200')
            : dark ? 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
              : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 shadow-sm'}
        ${className}`}>
      {loading ? <Loader2 size={sm ? 12 : 15} className="animate-spin" /> : I ? <I size={sm ? 12 : 15} /> : null}
      {children}
    </button>
  );
};

// ─── INPUT & SELECT ───────────────────────────────────────────────────────────
const Input = ({ className = '', ...p }) => {
  const { dark } = useTheme();
  return <input {...p} className={`w-full rounded-xl px-3 py-2.5 text-sm border outline-none transition-colors ${tk(dark).input} ${className}`} />;
};

const Sel = ({ className = '', children, ...p }) => {
  const { dark } = useTheme();
  return <select {...p} className={`w-full rounded-xl px-3 py-2.5 text-sm border outline-none transition-colors ${tk(dark).selBg} ${className}`}>{children}</select>;
};

// ─── BADGE ────────────────────────────────────────────────────────────────────
const Badge = ({ children, color = 'indigo' }) => {
  const { dark } = useTheme();
  const map = {
    indigo: dark ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-blue-100 text-blue-700 border-blue-200',
    green: dark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-teal-100 text-teal-700 border-teal-200',
    amber: dark ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-amber-100 text-amber-700 border-amber-200',
    rose: dark ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-rose-100 text-rose-700 border-rose-200',
    violet: dark ? 'bg-violet-500/20 text-violet-300 border-violet-500/30' : 'bg-purple-100 text-purple-700 border-purple-200',
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${map[color] || map.indigo}`}>{children}</span>;
};

// ─── LEAFLET MAP ─────────────────────────────────────────────────────────────
const LeafletMap = ({ groupMembers, dark }) => {
  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const tileLayerRef = useRef(null);

  const members = (groupMembers?.length ? groupMembers : [
    { name: 'You', color: dark ? '#818cf8' : '#3b82f6', pulse: true, offset: [0, 0] },
    { name: 'Amit', color: dark ? '#10b981' : '#14b8a6', pulse: false, offset: [0.003, 0.004] },
    { name: 'Priya', color: dark ? '#f59e0b' : '#f59e0b', pulse: false, offset: [-0.002, 0.005] },
  ]);

  const placeMarkers = useCallback((lat, lng) => {
    const L = window.L;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
    members.forEach(m => {
      const pulseHTML = m.pulse
        ? `<div style="position:absolute;top:-6px;left:-6px;width:28px;height:28px;border-radius:50%;background:${m.color}66;animation:leafletPing 1.8s ease-out infinite;pointer-events:none"></div>`
        : '';
      const iconHTML = `<div style="position:relative;width:16px;height:16px">
        ${pulseHTML}
        <div style="position:relative;z-index:2;width:16px;height:16px;border-radius:50%;background:${m.color};border:2.5px solid #fff;box-shadow:0 0 12px ${m.color}bb"></div>
      </div>`;
      const icon = L.divIcon({ html: iconHTML, iconSize: [16, 16], iconAnchor: [8, 8], className: '' });
      const mk = L.marker([lat + m.offset[0], lng + m.offset[1]], { icon }).addTo(mapRef.current);
      mk.bindPopup(`<b style="font-family:sans-serif">${m.pulse ? '📍 You' : '🚶 ' + m.name}</b>`);
      markersRef.current.push(mk);
    });
  }, [members]);

  const buildMap = useCallback((lat, lng) => {
    if (!window.L || !mapDivRef.current || mapRef.current) return;
    const L = window.L;

    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const map = L.map(mapDivRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([lat, lng], 14);

    mapRef.current = map;

    const tileUrl = dark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    const layer = L.tileLayer(tileUrl, { subdomains: 'abcd', maxZoom: 20 }).addTo(map);
    tileLayerRef.current = layer;

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    placeMarkers(lat, lng);
  }, [placeMarkers, dark]);

  useEffect(() => {
    let cancelled = false;
    const tryInit = () => {
      if (cancelled || mapRef.current) return;
      const start = (lat = 28.6139, lng = 77.209) => { if (!cancelled) buildMap(lat, lng); };
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          p => start(p.coords.latitude, p.coords.longitude),
          () => start()
        );
      } else start();
    };

    if (window.L) tryInit();
    else {
      const poll = setInterval(() => { if (window.L) { clearInterval(poll); tryInit(); } }, 150);
      return () => { clearInterval(poll); cancelled = true; };
    }

    return () => {
      cancelled = true;
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, [buildMap]);

  useEffect(() => {
    if (tileLayerRef.current) {
      const newUrl = dark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
      tileLayerRef.current.setUrl(newUrl);
    }
  }, [dark]);

  const locate = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(p => {
      mapRef.current.setView([p.coords.latitude, p.coords.longitude], 15);
      placeMarkers(p.coords.latitude, p.coords.longitude);
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '16px' }}>
      <style>{`
        @keyframes leafletPing {
          0%   { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(3); opacity: 0; }
        }
        .leaflet-control-zoom { border: none !important; box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important; }
        .leaflet-control-zoom a {
          background: ${dark ? '#1f222a' : '#ffffff'} !important;
          color: ${dark ? '#94a3b8' : '#4b5563'} !important;
          border-color: ${dark ? '#334155' : '#e5e7eb'} !important;
        }
        .leaflet-popup-content-wrapper {
          background: ${dark ? '#1f222a' : '#ffffff'} !important;
          color: ${dark ? '#f1f5f9' : '#1f2937'} !important;
          border-radius: 12px !important;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15) !important;
        }
        .leaflet-popup-tip { background: ${dark ? '#1f222a' : '#ffffff'} !important; }
      `}</style>

      <div ref={mapDivRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: '16px', zIndex: 1 }} />

      <button onClick={locate}
        style={{
          position: 'absolute', bottom: 60, right: 12, zIndex: 1000,
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 12,
          background: dark ? '#4f46e5' : '#0ea5e9', color: '#fff',
          border: 'none', fontWeight: 600, fontSize: 13, cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
        }}>
        <Crosshair size={14} /> Locate Me
      </button>
    </div>
  );
};

// ─── RADAR VIEW ───────────────────────────────────────────────────────────────
const RadarView = ({ user, group }) => {
  const { dark } = useTheme();
  const t = tk(dark);

  const members = group?.members?.map((m, i) => ({
    name: m.displayName || m.username,
    color: dark
      ? ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'][i % 5]
      : ['#0ea5e9', '#14b8a6', '#f59e0b', '#f43f5e', '#a855f7'][i % 5],
    pulse: m.username === user.username,
    offset: i === 0 ? [0, 0] : [(Math.random() - 0.5) * 0.008, (Math.random() - 0.5) * 0.008],
  })) || null;

  return (
    <Reveal className="max-w-5xl mx-auto pb-24 space-y-5">
      <div>
        <h2 className={`text-2xl font-bold ${t.text}`}>Live Group Radar</h2>
        <p className={`text-sm mt-1 ${t.muted}`}>{group?.name || 'Personal'} · Real-time tracking</p>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
        {(members || [
          { name: 'You', pulse: true, color: '#0ea5e9' },
          { name: 'Amit', pulse: false, color: '#14b8a6' },
        ]).map((m, i) => (
          <G key={i} className="px-4 py-2.5 flex items-center gap-3 flex-none">
            <div className={`w-3 h-3 rounded-full ${m.pulse ? 'animate-pulse' : ''}`}
              style={{ background: m.color || '#0ea5e9', boxShadow: `0 0 8px ${m.color || '#0ea5e9'}` }} />
            <div>
              <p className={`text-sm font-semibold leading-none ${t.text}`}>{m.name}</p>
              <div className="flex items-center gap-1.5 mt-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className={`text-[10px] font-medium ${t.muted}`}>online</span>
              </div>
            </div>
          </G>
        ))}
      </div>

      <div style={{
        height: '65vh',
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        border: dark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)',
        boxShadow: dark ? '0 10px 40px rgba(0,0,0,0.3)' : '0 10px 40px rgba(0,0,0,0.05)',
      }}>
        <LeafletMap groupMembers={members} dark={dark} />
      </div>
    </Reveal>
  );
};

// ─── AUTH SCREEN ──────────────────────────────────────────────────────────────
const AuthScreen = ({ onLogin }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '', displayName: '', avatar: '🧑‍💻' });
  const [err, setErr] = useState('');

  const submit = () => {
    setErr('');
    if (!form.username.trim() || !form.password.trim()) { setErr('All fields required'); return; }
    const users = ls.get('yatra_users', {});
    if (mode === 'register') {
      if (!form.displayName.trim()) { setErr('Display name required'); return; }
      if (users[form.username]) { setErr('Username already taken'); return; }
      const nu = {
        username: form.username, password: form.password,
        displayName: form.displayName, avatar: form.avatar,
        color: `linear-gradient(135deg,${GRAD_OPTS[Math.floor(Math.random() * GRAD_OPTS.length)]})`,
        joinedAt: dateNow(),
      };
      users[form.username] = nu;
      ls.set('yatra_users', users);
      onLogin(nu);
    } else {
      const u = users[form.username];
      if (!u || u.password !== form.password) { setErr('Wrong username or password'); return; }
      onLogin(u);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <Reveal className="w-full max-w-sm relative z-10">
        <div className="text-center mb-8">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg ${dark ? 'bg-indigo-600' : 'bg-gradient-to-br from-teal-400 to-blue-500'}`}>
            <Globe size={32} className="text-white" />
          </div>
          <h1 className={`text-3xl font-bold tracking-tight ${t.text}`}>YatraAI</h1>
          <p className={`text-sm mt-1 font-medium ${t.muted}`}>Intelligent Travel Ecosystem</p>
        </div>

        <G className="p-6">
          <div className={`flex gap-1 p-1 rounded-xl mb-6 ${t.tabBar}`}>
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setErr(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition-all
                  ${mode === m ? (dark ? 'bg-[#2a2d36] text-white shadow' : 'bg-white text-gray-800 shadow') : `${t.muted} hover:${t.text}`}`}>
                {m}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {mode === 'register' && (
              <Reveal delay={100} y={10}>
                <div className="mb-4">
                  <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Display Name</label>
                  <Input value={form.displayName} onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} placeholder="Piyangshu" />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Avatar</label>
                  <div className="flex flex-wrap gap-2">
                    {AVATARS.map(a => (
                      <button key={a} onClick={() => setForm(f => ({ ...f, avatar: a }))}
                        className={`w-9 h-9 rounded-xl text-xl flex items-center justify-center transition-all
                          ${form.avatar === a ? (dark ? 'bg-indigo-600 scale-110 shadow-md' : 'bg-teal-500 text-white scale-110 shadow-md') : dark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-100 hover:bg-gray-200'}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Username</label>
              <Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="your_username" />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Password</label>
              <Input type="password" value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && submit()} />
            </div>
            {err && (
              <Reveal y={5}>
                <div className="flex items-center gap-2 text-rose-500 text-sm p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 font-medium">
                  <AlertCircle size={14} />{err}
                </div>
              </Reveal>
            )}
            <Btn primary className="w-full mt-2" onClick={submit}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Btn>
          </div>
        </G>
        <p className={`text-center text-xs mt-6 font-medium ${t.muted}`}>All data securely stored locally</p>
      </Reveal>
    </div>
  );
};

// ─── GROUPS VIEW ──────────────────────────────────────────────────────────────
const GroupsView = ({ user, onOpenGroup }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const [groups, setGroups] = useState(() => ls.get('yatra_groups', {}));
  const [tab, setTab] = useState('my');
  const [cForm, setCForm] = useState({ name: '', destination: '' });
  const [jCode, setJCode] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');

  const mine = Object.values(groups).filter(g => g.members?.some(m => m.username === user.username));

  const create = () => {
    setErr('');
    if (!cForm.name.trim()) { setErr('Group name required'); return; }
    if (mine.length >= 20) { setErr('Max 20 groups per user'); return; }
    const id = uid();
    const g = {
      id, name: cForm.name, destination: cForm.destination,
      code: genCode(), ownerId: user.username,
      members: [{ username: user.username, displayName: user.displayName, avatar: user.avatar, color: user.color, role: 'owner', joinedAt: dateNow() }],
      createdAt: dateNow(), messages: [],
    };
    const up = { ...groups, [id]: g };
    ls.set('yatra_groups', up); setGroups(up);
    setCForm({ name: '', destination: '' }); setTab('my');
  };

  const join = () => {
    setErr('');
    const g = Object.values(groups).find(g => g.code === jCode.toUpperCase().trim());
    if (!g) { setErr('Invalid group code'); return; }
    if (g.members.length >= 50) { setErr('Group is full (max 50)'); return; }
    if (g.members.some(m => m.username === user.username)) { setErr('Already a member'); return; }
    const up = { ...groups, [g.id]: { ...g, members: [...g.members, { username: user.username, displayName: user.displayName, avatar: user.avatar, color: user.color, role: 'member', joinedAt: dateNow() }] } };
    ls.set('yatra_groups', up); setGroups(up);
    setJCode(''); setTab('my');
  };

  const leave = (gid) => {
    const g = groups[gid]; if (!g) return;
    const nm = g.members.filter(m => m.username !== user.username);
    const up = { ...groups };
    if (nm.length === 0 || g.ownerId === user.username) delete up[gid];
    else up[gid] = { ...g, members: nm };
    ls.set('yatra_groups', up); setGroups(up);
  };

  const copyCode = (code) => { navigator.clipboard.writeText(code); setCopied(code); setTimeout(() => setCopied(''), 2000); };

  return (
    <div className="max-w-3xl mx-auto pb-24 space-y-6">
      <Reveal>
        <h2 className={`text-2xl font-bold ${t.text}`}>Travel Groups</h2>
        <p className={`text-sm mt-1 font-medium ${t.muted}`}>Collaborate and track trips with friends</p>
      </Reveal>

      <Reveal delay={100}>
        <div className={`flex gap-1 p-1 rounded-xl ${t.tabBar}`}>
          {[['my', `My Groups (${mine.length})`], ['join', 'Join Group'], ['create', 'Create Group']].map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); setErr(''); }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all
                ${tab === id ? (dark ? 'bg-[#2a2d36] text-white shadow' : 'bg-white text-gray-800 shadow-sm') : `${t.muted} hover:${t.text}`}`}>
              {label}
            </button>
          ))}
        </div>
      </Reveal>

      {tab === 'my' && (
        <div className="space-y-4">
          {mine.length === 0 ? (
            <Reveal delay={200}>
              <G className="p-12 text-center"><Users size={32} className={`${t.muted} mx-auto mb-3`} /><p className={`font-medium ${t.muted}`}>No groups yet — create or join one!</p></G>
            </Reveal>
          ) : mine.map((g, idx) => (
            <Reveal key={g.id} delay={200 + (idx * 50)}>
              <G className="p-5 border-l-4" style={{ borderLeftColor: dark ? '#6366f1' : '#14b8a6' }}>
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-none ${dark ? 'bg-white/5' : 'bg-teal-50'}`}>
                    {g.destination ? '✈️' : '🌏'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`font-bold text-lg ${t.text}`}>{g.name}</h3>
                      {g.ownerId === user.username && <Badge color="amber"><Shield size={9} />Owner</Badge>}
                    </div>
                    {g.destination && <p className={`text-sm font-medium mt-0.5 ${dark ? 'text-indigo-400' : 'text-teal-600'}`}>📍 {g.destination}</p>}
                    <p className={`text-xs mt-1.5 font-medium ${t.muted}`}>{g.members.length}/50 members · Created {g.createdAt?.split(',')[0]}</p>
                    <div className="flex -space-x-2 mt-3">
                      {g.members.slice(0, 6).map((m, i) => (
                        <div key={i} title={m.displayName}
                          className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm ${dark ? 'border-[#181a20]' : 'border-white'}`}
                          style={{ background: m.color }}>{m.avatar}</div>
                      ))}
                      {g.members.length > 6 && <div className={`w-8 h-8 rounded-full border-2 bg-gray-700 flex items-center justify-center text-xs text-white/80 font-medium ${dark ? 'border-[#181a20]' : 'border-white'}`}>+{g.members.length - 6}</div>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 items-end flex-none">
                    <button onClick={() => copyCode(g.code)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors border ${dark ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}>
                      <span className={`font-mono text-xs font-semibold ${dark ? 'text-indigo-400' : 'text-teal-600'}`}>{g.code}</span>
                      {copied === g.code ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} className={t.muted} />}
                    </button>
                    <div className="flex gap-2">
                      <Btn primary sm onClick={() => onOpenGroup(g)}>Open</Btn>
                      <Btn sm danger onClick={() => leave(g.id)}><LogOut size={10} /></Btn>
                    </div>
                  </div>
                </div>
              </G>
            </Reveal>
          ))}
        </div>
      )}

      {tab === 'join' && (
        <Reveal delay={200}>
          <G className="p-7 max-w-md mx-auto mt-4">
            <div className="text-center mb-6">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${dark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-blue-50 text-blue-500'}`}>
                <Key size={24} />
              </div>
              <h3 className={`font-bold text-lg ${t.text}`}>Enter Group Code</h3>
              <p className={`text-sm mt-1 ${t.muted}`}>Paste the 6-character code here</p>
            </div>
            <input value={jCode} onChange={e => setJCode(e.target.value.toUpperCase())} maxLength={6}
              placeholder="ABC123" onKeyDown={e => e.key === 'Enter' && join()}
              className={`w-full rounded-xl px-4 py-4 text-center text-3xl font-bold tracking-[0.5em] border outline-none transition-colors font-mono mb-4
                ${dark ? 'bg-black/20 border-white/10 text-white placeholder-white/10 focus:border-indigo-500/60' : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-300 focus:border-blue-400'}`} />
            {err && <div className="flex items-center gap-2 text-rose-500 text-sm p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 mb-3 font-medium"><AlertCircle size={14} />{err}</div>}
            <Btn primary className="w-full" onClick={join} icon={UserPlus}>Join Group</Btn>
          </G>
        </Reveal>
      )}

      {tab === 'create' && (
        <Reveal delay={200}>
          <G className="p-7 max-w-md mx-auto mt-4">
            <h3 className={`font-bold text-lg mb-5 ${t.text}`}>New Group</h3>
            <div className="space-y-4">
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Group Name *</label>
                <Input value={cForm.name} onChange={e => setCForm(f => ({ ...f, name: e.target.value }))} placeholder="Weekend Getaway 🏖️" />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Destination (optional)</label>
                <Input value={cForm.destination} onChange={e => setCForm(f => ({ ...f, destination: e.target.value }))} placeholder="Goa, Manali…" />
              </div>
              {err && <div className="flex items-center gap-2 text-rose-500 text-sm p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 font-medium"><AlertCircle size={14} />{err}</div>}
              <Btn primary className="w-full mt-2" onClick={create} icon={Plus}>Create Group</Btn>
            </div>
          </G>
        </Reveal>
      )}
    </div>
  );
};

// ─── GROUP CHAT + DM ──────────────────────────────────────────────────────────
const GroupChatView = ({ user, group, onBack }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const [mode, setMode] = useState('group');
  const [dmTarget, setDmTarget] = useState(null);
  const [input, setInput] = useState('');
  const [aiLoad, setAiLoad] = useState(false);
  const endRef = useRef(null);

  const gKey = `yatra_chat_${group.id}`;
  const dmKey = useCallback(u2 => `yatra_dm_${[user.username, u2].sort().join('__')}`, [user.username]);

  const [gMsgs, setGMsgs] = useState(() => ls.get(gKey, null) ?? [{
    id: uid(), sender: 'YatraBot', username: 'bot', avatar: '🤖', role: 'bot',
    text: `Welcome to ${group.name}! 🎉 Mention @AI for instant travel help.`, time: timeNow(),
  }]);
  const [dMsgs, setDMsgs] = useState([]);

  useEffect(() => { if (dmTarget) setDMsgs(ls.get(dmKey(dmTarget.username), [])); }, [dmTarget, dmKey]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [gMsgs, dMsgs, mode]);

  const saveG = (msgs) => {
    ls.set(gKey, msgs);
    const gs = ls.get('yatra_groups', {});
    if (gs[group.id]) { gs[group.id].messages = msgs; ls.set('yatra_groups', gs); }
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input.trim(); setInput('');
    const msg = { id: uid(), sender: user.displayName, username: user.username, avatar: user.avatar, role: 'user', text, time: timeNow(), color: user.color };

    if (mode === 'group') {
      const nm = [...gMsgs, msg]; setGMsgs(nm); saveG(nm);
      if (text.includes('@AI')) {
        setAiLoad(true);
        try {
          const ctx = group.destination ? `Group is planning a trip to ${group.destination}.` : '';
          const reply = await callGroq(
            `You are YatraBot in a group travel chat. ${ctx} Be concise, helpful, use emojis.`,
            text.replace('@AI', '').trim(), false,
            gMsgs.slice(-4).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }))
          );
          const bm = { id: uid(), sender: 'YatraBot', username: 'bot', avatar: '🤖', role: 'bot', text: reply, time: timeNow() };
          const fm = [...nm, bm]; setGMsgs(fm); saveG(fm);
        } catch (e) {
          const em = { id: uid(), sender: 'YatraBot', username: 'bot', avatar: '🤖', role: 'bot', text: '⚠️ ' + e.message, time: timeNow() };
          const fm = [...nm, em]; setGMsgs(fm); saveG(fm);
        }
        setAiLoad(false);
      }
    } else if (mode === 'dm' && dmTarget) {
      const k = dmKey(dmTarget.username);
      const nm = [...dMsgs, msg]; setDMsgs(nm); ls.set(k, nm);
    }
  };

  const msgs = mode === 'dm' ? dMsgs : gMsgs;

  return (
    <Reveal className="flex flex-col max-w-4xl mx-auto" style={{ height: 'calc(100vh - 112px)' }}>
      <G className="p-3 mb-4 flex-none">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className={`p-2 rounded-lg transition-colors ${dark ? 'hover:bg-white/10 text-white/60 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'}`}><ChevronLeft size={18} /></button>
          {mode !== 'group' && <button onClick={() => { setMode('group'); setDmTarget(null); }} className={`p-2 rounded-lg transition-colors ${dark ? 'hover:bg-white/10 text-white/60' : 'hover:bg-gray-100 text-gray-500'}`}><MessageCircle size={16} /></button>}
          <div className="flex-1 flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-none ${dark ? 'bg-indigo-600' : 'bg-teal-500 text-white'}`}>{mode === 'dm' && dmTarget ? dmTarget.avatar : '🌏'}</div>
            <div className="min-w-0">
              <p className={`font-bold text-sm truncate ${t.text}`}>{mode === 'dm' ? `DM · ${dmTarget?.displayName}` : group.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className={`text-[10px] font-medium ${t.muted}`}>{mode === 'dm' ? 'Private message' : `${group.members?.length || 0} members`}</span>
              </div>
            </div>
          </div>
          <button onClick={() => setMode(m => m === 'members' ? 'group' : 'members')}
            className={`p-2.5 rounded-xl transition-all ${mode === 'members' ? (dark ? 'bg-[#2a2d36] text-white' : 'bg-gray-100 text-gray-800') : (dark ? 'hover:bg-white/5 text-white/50 hover:text-white' : 'hover:bg-gray-50 text-gray-500')}`}>
            <Users size={16} />
          </button>
        </div>
      </G>

      {mode === 'members' && (
        <G className="p-5 flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
          <div className="flex items-center justify-between mb-5">
            <h3 className={`font-bold text-lg ${t.text}`}>Members ({group.members?.length}/50)</h3>
            <button onClick={() => navigator.clipboard.writeText(group.code)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${dark ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}>
              <Key size={12} className={dark ? "text-indigo-400" : "text-teal-600"} />
              <span className={`font-mono text-xs font-semibold ${dark ? 'text-indigo-400' : 'text-teal-600'}`}>{group.code}</span>
              <Copy size={11} className={t.muted} />
            </button>
          </div>
          <div className="space-y-2">
            {(group.members || []).map((m, i) => (
              <div key={i} className={`flex items-center gap-4 p-3 rounded-xl group transition-colors ${t.row} ${t.cardHov}`}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-none" style={{ background: m.color || 'rgba(100,100,100,0.3)' }}>{m.avatar}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold text-sm ${t.text}`}>{m.displayName}</span>
                    {m.role === 'owner' && <Badge color="amber"><Shield size={9} />Owner</Badge>}
                  </div>
                  <p className={`text-xs font-medium mt-0.5 ${t.muted}`}>@{m.username} · {m.joinedAt?.split(',')[0]}</p>
                </div>
                {m.username !== user.username && (
                  <button onClick={() => { setDmTarget(m); setMode('dm'); setDMsgs(ls.get(dmKey(m.username), [])); }}
                    className={`opacity-0 group-hover:opacity-100 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${dark ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}>
                    <MessageCircle size={12} /> DM
                  </button>
                )}
              </div>
            ))}
          </div>
        </G>
      )}

      {mode !== 'members' && (
        <G className="flex-1 overflow-hidden flex flex-col p-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-5" style={{ scrollbarWidth: 'none' }}>
            {msgs.map((msg, i) => {
              const isMe = msg.username === user.username;
              const isBot = msg.role === 'bot';
              return (
                <div key={msg.id || i} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-9 h-9 rounded-xl flex-none flex items-center justify-center text-base ${isBot && dark ? 'bg-[#2a2d36]' : isBot && !dark ? 'bg-teal-50' : ''}`}
                    style={!isBot ? { background: msg.color } : {}}>
                    {msg.avatar || '?'}
                  </div>
                  <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                    {!isMe && <span className={`text-[10px] font-semibold px-1 ${isBot ? (dark ? 'text-indigo-400' : 'text-teal-600') : t.muted}`}>{msg.sender}</span>}
                    <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words
                      ${isMe ? (dark ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-blue-500 text-white rounded-tr-sm')
                        : isBot ? (dark ? 'bg-[#2a2d36] text-white rounded-tl-sm' : 'bg-teal-50 text-gray-900 border border-teal-100 rounded-tl-sm')
                          : dark ? 'bg-white/5 border border-white/5 text-gray-100 rounded-tl-sm'
                            : 'bg-gray-100 text-gray-800 rounded-tl-sm'}`}>
                      {msg.text}
                    </div>
                    <div className={`flex items-center gap-1.5 px-1 mt-0.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                      <span className={`text-[10px] font-medium ${t.muted}`}>{msg.time}</span>
                      {isMe && <CheckCircle size={10} className={dark ? "text-indigo-400/60" : "text-blue-400/60"} />}
                    </div>
                  </div>
                </div>
              );
            })}
            {aiLoad && (
              <div className="flex gap-3">
                <div className={`w-9 h-9 rounded-xl flex-none flex items-center justify-center text-base ${dark ? 'bg-[#2a2d36]' : 'bg-teal-50'}`}>🤖</div>
                <div className={`px-5 py-4 rounded-2xl rounded-tl-sm ${dark ? 'bg-[#2a2d36]' : 'bg-teal-50 border border-teal-100'}`}>
                  <div className="flex gap-1.5">{[0, 1, 2].map(i => <div key={i} className={`w-1.5 h-1.5 rounded-full animate-bounce ${dark ? 'bg-indigo-400' : 'bg-teal-400'}`} style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {mode === 'group' && (
            <div className={`px-4 py-3 flex gap-2 overflow-x-auto border-t ${t.divider}`} style={{ scrollbarWidth: 'none' }}>
              {[`@AI Best time to visit ${group.destination || 'Goa'}`, '@AI Budget travel tips', '@AI Cheap flights from Delhi'].map((q, i) => (
                <button key={i} onClick={() => setInput(q)}
                  className={`flex-none px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border
                    ${dark ? 'bg-white/[0.02] border-white/10 text-gray-400 hover:text-white hover:bg-white/[0.05]' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={e => { e.preventDefault(); send(); }} className={`p-3 flex gap-2 border-t ${t.divider}`}>
            <input value={input} onChange={e => setInput(e.target.value)}
              placeholder={mode === 'dm' ? `Message ${dmTarget?.displayName}…` : 'Message or @AI for help…'}
              className={`flex-1 rounded-xl px-4 py-3 text-sm outline-none transition-colors ${tk(dark).input}`} />
            <button type="submit"
              className={`w-12 h-12 rounded-xl flex items-center justify-center text-white flex-none transition-all disabled:opacity-50 ${dark ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-blue-500 hover:bg-blue-600 shadow-md'}`}>
              <Send size={16} />
            </button>
          </form>
        </G>
      )}
    </Reveal>
  );
};

// ─── TRIP PLANNER ─────────────────────────────────────────────────────────────
const TripPlanner = ({ user, onSave }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const [form, setForm] = useState({ destination: '', days: 4, mood: 'Adventure', budget: 25000, groupSize: 2, month: 'December' });
  const [plan, setPlan] = useState(null);
  const [load, setLoad] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [day, setDay] = useState(0);
  const [err, setErr] = useState('');
  const moods = ['Adventure', 'Relaxation', 'Cultural', 'Romantic', 'Budget', 'Luxury', 'Family', 'Solo'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const sanitiseNum = v => {
    if (typeof v === 'number' && !isNaN(v)) return v;
    return parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0;
  };

  const generate = async () => {
    if (!form.destination.trim()) { setErr('Please enter a destination'); return; }
    setErr(''); setLoad(true); setPlan(null); setPhotos([]);
    const sys = `You are an expert Indian travel planner. Return ONLY valid JSON — no markdown, no explanation, no code fences.
All numeric fields (pricePerNight, avgCostForTwo, entryFee, estimatedCost, budget, accommodation, food, transport, activities, misc) MUST be plain JSON numbers. Never use strings with ₹ or commas for numbers.
Schema: {"destination":string,"days":number,"mood":string,"budget":number,"bestTimeToVisit":string,"weatherInMonth":string,"totalBudgetBreakdown":{"accommodation":number,"food":number,"transport":number,"activities":number,"misc":number},"hotels":[{"name":string,"pricePerNight":number,"rating":number,"location":string,"highlights":string,"bookingTip":string}],"restaurants":[{"name":string,"cuisine":string,"avgCostForTwo":number,"mustTry":string,"timing":string,"locality":string}],"touristPlaces":[{"name":string,"type":string,"entryFee":number,"bestTime":string,"duration":string,"tip":string}],"localTransport":[{"mode":string,"avgCost":string,"tip":string}],"itinerary":[{"day":number,"title":string,"theme":string,"morningActivity":string,"afternoonActivity":string,"eveningActivity":string,"meals":{"breakfast":string,"lunch":string,"dinner":string},"estimatedCost":number,"tips":string}],"packingList":[string],"budgetHacks":[string],"safetyTips":[string],"emergencyNumbers":{"police":string,"ambulance":string,"touristHelpline":string}}`;
    try {
      const raw = await callGroq(sys, `Plan a ${form.days}-day ${form.mood} trip to ${form.destination} for ${form.groupSize} people in ${form.month}, total budget ₹${form.budget}. Include budget hotels under ₹2000/night. Be very detailed and practical.`, true);
      const data = JSON.parse(raw);
      if (data.hotels) data.hotels = data.hotels.map(h => ({ ...h, pricePerNight: sanitiseNum(h.pricePerNight), rating: sanitiseNum(h.rating) }));
      if (data.restaurants) data.restaurants = data.restaurants.map(r => ({ ...r, avgCostForTwo: sanitiseNum(r.avgCostForTwo) }));
      if (data.touristPlaces) data.touristPlaces = data.touristPlaces.map(p => ({ ...p, entryFee: sanitiseNum(p.entryFee) }));
      if (data.itinerary) data.itinerary = data.itinerary.map(d => ({ ...d, estimatedCost: sanitiseNum(d.estimatedCost) }));
      if (data.totalBudgetBreakdown) Object.keys(data.totalBudgetBreakdown).forEach(k => { data.totalBudgetBreakdown[k] = sanitiseNum(data.totalBudgetBreakdown[k]); });
      setPlan(data); setDay(0);
      onSave({ ...data, savedAt: dateNow(), userId: user.username });
      fetchPhotos(`${form.destination} India travel`, 6).then(setPhotos);
    } catch (e) { setErr('AI Error: ' + e.message); }
    setLoad(false);
  };

  return (
    <div className="max-w-4xl mx-auto pb-24 space-y-6">
      <Reveal>
        <h2 className={`text-2xl font-bold ${t.text}`}>AI Trip Architect</h2>
        <p className={`text-sm mt-1 font-medium ${t.muted}`}>Powered by Groq LLaMA 3.3 70B</p>
      </Reveal>

      {!plan && (
        <Reveal delay={100}>
          <G className="p-6 md:p-8 border-t-4" style={{ borderTopColor: dark ? '#6366f1' : '#f59e0b' }}>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mb-6">
              {[['Destination', 'destination', 'text', 'Goa, Manali…'],
              ['Days', 'days', 'number', '4'],
              ['Budget (₹)', 'budget', 'number', '25000'],
              ['Group Size', 'groupSize', 'number', '2']].map(([label, key, type, ph]) => (
                <div key={key}>
                  <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>{label}</label>
                  <Input type={type} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={ph} />
                </div>
              ))}
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Travel Month</label>
                <Sel value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))}>
                  {months.map(m => <option key={m} value={m} className={dark ? "bg-gray-900" : "bg-white"}>{m}</option>)}
                </Sel>
              </div>
            </div>
            <div className="mb-8">
              <label className={`text-xs font-semibold block mb-3 ${t.muted}`}>Trip Mood</label>
              <div className="flex flex-wrap gap-2.5">
                {moods.map(m => (
                  <button key={m} onClick={() => setForm(f => ({ ...f, mood: m }))}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
                      ${form.mood === m
                        ? (dark ? 'bg-indigo-600 text-white' : 'bg-amber-500 text-white shadow-md')
                        : dark ? 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white' : 'bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            {err && <div className="mb-5 flex items-center gap-2 text-rose-500 text-sm p-3 rounded-xl bg-rose-500/10 border border-rose-500/20"><AlertCircle size={14} />{err}</div>}
            <button onClick={generate} disabled={load}
              className={`w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all
                ${dark ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-lg'} 
                disabled:opacity-60 disabled:scale-100 hover:scale-[1.01]`}>
              {load ? <><Loader2 size={18} className="animate-spin" />Crafting itinerary…</> : <><Zap size={18} />Generate Itinerary</>}
            </button>
          </G>
        </Reveal>
      )}

      {plan && (
        <div className="space-y-6">
          <Reveal>
            <div className="flex items-start justify-between">
              <div>
                <h3 className={`text-3xl font-bold ${t.text}`}>{plan.destination} <span className="text-gray-400 font-normal">· {plan.days} Days</span></h3>
                <p className={`text-sm mt-2 font-medium ${t.muted}`}>{plan.weatherInMonth} · {plan.bestTimeToVisit}</p>
              </div>
              <Btn primary onClick={() => { setPlan(null); setPhotos([]); }} icon={RefreshCw}>Replan</Btn>
            </div>
          </Reveal>

          {photos.length > 0 && (
            <Reveal delay={100}>
              <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                {photos.map((p, i) => (
                  <div key={i} className="flex-none rounded-2xl overflow-hidden relative shadow-sm border border-gray-200/20" style={{ width: 240, height: 140 }}>
                    <img src={p.url} alt="travel" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3">
                      <span className="text-white text-[10px] font-medium opacity-80">📸 {p.credit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          )}

          <Reveal delay={200}>
            <G className="p-6">
              <h4 className={`font-bold text-lg mb-5 flex items-center gap-2 ${t.text}`}><DollarSign size={18} className="text-emerald-500" /> Budget Breakdown (Total: ₹{toINR(plan.budget)})</h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {plan.totalBudgetBreakdown && Object.entries(plan.totalBudgetBreakdown).map(([k, v]) => (
                  <div key={k} className={`p-4 rounded-xl text-center ${dark ? 'bg-white/5' : 'bg-gray-50'}`}>
                    <div className={`text-lg font-bold ${t.text}`}>₹{toINR(v)}</div>
                    <div className={`text-xs mt-1 font-medium capitalize ${t.muted}`}>{k}</div>
                  </div>
                ))}
              </div>
            </G>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Reveal delay={300}>
              <G className="p-6 h-full">
                <h4 className={`font-bold text-lg mb-5 flex items-center gap-2 ${t.text}`}><Hotel size={18} className="text-indigo-400" /> Stays</h4>
                <div className="space-y-4">
                  {(plan.hotels || []).map((h, i) => (
                    <div key={i} className={`p-4 rounded-xl border ${dark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200 shadow-sm'}`}>
                      <div className="flex items-start justify-between mb-2 gap-2">
                        <span className={`font-semibold text-base ${t.text}`}>{h.name}</span>
                        <span className="text-emerald-500 font-bold text-sm shrink-0">₹{toINR(h.pricePerNight)}/n</span>
                      </div>
                      <p className={`text-xs font-medium mb-2 ${t.muted}`}>{h.location} · {'⭐'.repeat(Math.max(1, Math.min(5, Math.round(sanitiseNum(h.rating)))))}</p>
                      <p className={`text-sm ${t.sub}`}>{h.highlights}</p>
                    </div>
                  ))}
                </div>
              </G>
            </Reveal>

            <Reveal delay={400}>
              <G className="p-6 h-full">
                <h4 className={`font-bold text-lg mb-5 flex items-center gap-2 ${t.text}`}><Utensils size={18} className={dark ? "text-rose-400" : "text-amber-500"} /> Dining</h4>
                <div className="space-y-4">
                  {(plan.restaurants || []).map((r, i) => (
                    <div key={i} className={`p-4 rounded-xl border ${dark ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200 shadow-sm'}`}>
                      <p className={`font-semibold text-base ${t.text}`}>{r.name}</p>
                      <p className={`text-xs font-medium mt-1 mb-2 ${t.muted}`}>{r.cuisine} · {r.locality}</p>
                      <p className={`text-sm ${t.sub}`}>Must try: {r.mustTry}</p>
                      <p className={`text-xs font-semibold mt-3 ${dark ? 'text-indigo-400' : 'text-amber-600'}`}>₹{toINR(r.avgCostForTwo)} for two · {r.timing}</p>
                    </div>
                  ))}
                </div>
              </G>
            </Reveal>
          </div>

          <Reveal delay={500}>
            <G className="p-6">
              <h4 className={`font-bold text-lg mb-5 flex items-center gap-2 ${t.text}`}><Clock size={18} className={dark ? "text-sky-400" : "text-blue-500"} /> Itinerary</h4>
              <div className="flex gap-2 mb-6 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                {(plan.itinerary || []).map((d, i) => (
                  <button key={i} onClick={() => setDay(i)}
                    className={`flex-none px-5 py-2.5 rounded-xl text-sm font-semibold transition-all
                      ${day === i
                        ? (dark ? 'bg-indigo-600 text-white' : 'bg-blue-500 text-white shadow-md')
                        : dark ? 'bg-white/5 border border-white/10 text-gray-400' : 'bg-white border border-gray-200 text-gray-600'}`}>
                    Day {d.day}
                  </button>
                ))}
              </div>
              {plan.itinerary?.[day] && (() => {
                const d = plan.itinerary[day];
                return (
                  <div className="space-y-4">
                    <div className="mb-2">
                      <h5 className={`font-bold text-xl ${t.text}`}>{d.title}</h5>
                      <p className={`text-sm font-medium mt-1 ${dark ? 'text-indigo-400' : 'text-blue-600'}`}>{d.theme} · Est. ₹{toINR(d.estimatedCost)}</p>
                    </div>
                    {[['🌅 Morning', d.morningActivity], ['☀️ Afternoon', d.afternoonActivity], ['🌙 Evening', d.eveningActivity]].map(([label, act]) => (
                      <div key={label} className={`p-4 rounded-xl border ${dark ? 'bg-white/[0.02] border-white/5' : 'bg-gray-50 border-gray-100'}`}>
                        <p className={`text-xs font-bold mb-2 uppercase tracking-wide ${t.muted}`}>{label}</p>
                        <p className={`text-sm ${t.sub}`}>{act}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </G>
          </Reveal>
        </div>
      )}
    </div>
  );
};

// ─── EXPENSE SPLITTER ─────────────────────────────────────────────────────────
const Expenses = () => {
  const { dark } = useTheme();
  const t = tk(dark);
  const INIT_EXP = [
    { id: uid(), title: 'Hotel Palolem', amount: 12000, paidBy: 'Piyangshu', category: '🏨', date: 'Dec 1', splitAmong: ['Piyangshu', 'Amit', 'Priya'] },
    { id: uid(), title: 'Scooter Rentals', amount: 2400, paidBy: 'Amit', category: '🛵', date: 'Dec 2', splitAmong: ['Piyangshu', 'Amit', 'Priya'] },
  ];
  const [expenses, setExpenses] = useState(() => ls.get('yatra_expenses', INIT_EXP));
  const [members, setMembers] = useState(() => ls.get('yatra_exp_members', ['Piyangshu', 'Amit', 'Priya']));
  const [showAdd, setShowAdd] = useState(false);
  const [newM, setNewM] = useState('');
  const [form, setForm] = useState({ title: '', amount: '', paidBy: 'Piyangshu', category: '🍽️', splitAmong: ['Piyangshu', 'Amit', 'Priya'] });
  const CATS = ['🍽️', '🏨', '🛵', '🎟️', '🛒', '✈️', '🚕', '🏖️', '💊', '📸', '🍺', '⛽'];

  useEffect(() => { ls.set('yatra_expenses', expenses); }, [expenses]);
  useEffect(() => { ls.set('yatra_exp_members', members); }, [members]);

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const bal = {};
  members.forEach(m => bal[m] = 0);
  expenses.forEach(e => {
    const sg = e.splitAmong?.length ? e.splitAmong.filter(m => members.includes(m)) : members;
    if (!sg.length) return;
    const share = Number(e.amount) / sg.length;
    if (members.includes(e.paidBy)) bal[e.paidBy] = (bal[e.paidBy] || 0) + Number(e.amount);
    sg.forEach(m => { if (members.includes(m)) bal[m] = (bal[m] || 0) - share; });
  });

  const settlements = (() => {
    const out = [];
    const creds = members.map(m => ({ name: m, b: bal[m] || 0 })).filter(x => x.b > 0.01).sort((a, b) => b.b - a.b).map(x => ({ ...x }));
    const debts = members.map(m => ({ name: m, b: bal[m] || 0 })).filter(x => x.b < -0.01).sort((a, b) => a.b - b.b).map(x => ({ ...x }));
    let ci = 0, di = 0;
    while (ci < creds.length && di < debts.length) {
      const amt = Math.min(creds[ci].b, -debts[di].b);
      if (amt > 0.01) out.push({ from: debts[di].name, to: creds[ci].name, amount: amt });
      creds[ci].b -= amt; debts[di].b += amt;
      if (Math.abs(creds[ci].b) < 0.01) ci++;
      if (Math.abs(debts[di].b) < 0.01) di++;
    }
    return out;
  })();

  const addExpense = () => {
    if (!form.title || !form.amount) return;
    setExpenses(prev => [...prev, { ...form, id: uid(), amount: Number(form.amount), date: 'Now' }]);
    setForm(f => ({ ...f, title: '', amount: '' }));
    setShowAdd(false);
  };

  const addMember = () => {
    const m = newM.trim();
    if (!m || members.includes(m)) return;
    setMembers(prev => [...prev, m]);
    setForm(f => ({ ...f, splitAmong: [...f.splitAmong, m] }));
    setNewM('');
  };

  const removeMember = (m) => {
    if (members.length <= 2) return;
    setMembers(prev => prev.filter(x => x !== m));
    setExpenses(prev => prev.map(e => ({ ...e, splitAmong: (e.splitAmong || []).filter(x => x !== m) })));
  };

  return (
    <div className="max-w-5xl mx-auto pb-24 space-y-6">
      <Reveal>
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`text-2xl font-bold ${t.text}`}>Group Splitter</h2>
            <p className={`text-sm mt-1 font-medium ${t.muted}`}>Fair and easy expense tracking</p>
          </div>
          <Btn primary onClick={() => setShowAdd(v => !v)} icon={Plus}>Add Expense</Btn>
        </div>
      </Reveal>

      {showAdd && (
        <Reveal delay={100} y={10}>
          <G className="p-6 space-y-5 border-l-4" style={{ borderLeftColor: dark ? '#6366f1' : '#3b82f6' }}>
            <h3 className={`font-bold text-lg ${t.text}`}>New Expense</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Expense name" className="col-span-2 md:col-span-1" />
              <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="Amount ₹" />
              <Sel value={form.paidBy} onChange={e => setForm(f => ({ ...f, paidBy: e.target.value }))}>
                {members.map(m => <option key={m} value={m} className={dark ? "bg-gray-900" : "bg-white"}>{m} paid</option>)}
              </Sel>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-2 ${t.muted}`}>Category</label>
              <div className="flex gap-2 flex-wrap">
                {CATS.map(c => (
                  <button key={c} onClick={() => setForm(f => ({ ...f, category: c }))}
                    className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all
                      ${form.category === c ? (dark ? 'bg-indigo-600 scale-110' : 'bg-blue-500 text-white scale-110 shadow-md') : dark ? 'bg-white/5 hover:bg-white/10' : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-2 ${t.muted}`}>Split Among</label>
              <div className="flex gap-2 flex-wrap">
                {members.map(m => (
                  <button key={m} onClick={() => setForm(f => ({ ...f, splitAmong: f.splitAmong.includes(m) ? f.splitAmong.filter(x => x !== m) : [...f.splitAmong, m] }))}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all
                      ${form.splitAmong.includes(m) ? (dark ? 'bg-indigo-600 border-transparent text-white' : 'bg-blue-50 border-blue-500 text-blue-700') : dark ? 'border-white/10 text-gray-400' : 'bg-white border-gray-200 text-gray-500'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Btn primary className="flex-1" onClick={addExpense}>Save Expense</Btn>
              <Btn onClick={() => setShowAdd(false)}>Cancel</Btn>
            </div>
          </G>
        </Reveal>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Reveal delay={200}>
            <G className="p-6">
              <h3 className={`font-bold text-lg mb-4 ${t.text}`}>Summary</h3>
              <div className={`text-3xl font-bold ${t.text} mb-1`}>₹{toINR(total)}</div>
              <p className={`text-sm font-medium mb-6 ${t.muted}`}>Total · ₹{members.length ? Math.round(total / members.length).toLocaleString('en-IN') : 0}/person</p>
              <div className="space-y-1">
                {members.map(m => {
                  const b = bal[m] || 0;
                  return (
                    <div key={m} className={`flex items-center justify-between py-3 border-b group ${t.divider}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${dark ? 'bg-[#2a2d36] text-gray-300' : 'bg-gray-100 text-gray-600'}`}>{m[0]}</div>
                        <span className={`text-sm font-medium ${t.text}`}>{m}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-bold ${b > 0.01 ? 'text-emerald-500' : b < -0.01 ? 'text-rose-500' : t.muted}`}>
                          {b > 0.01 ? `+₹${toINR(b)}` : b < -0.01 ? `-₹${toINR(Math.abs(b))}` : 'Settled'}
                        </span>
                        <button onClick={() => removeMember(m)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-all"><MinusCircle size={14} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2 mt-5">
                <Input value={newM} onChange={e => setNewM(e.target.value)} placeholder="Add member…" onKeyDown={e => e.key === 'Enter' && addMember()} />
                <button onClick={addMember} className={`w-11 h-11 rounded-xl flex items-center justify-center flex-none transition-all ${dark ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}><UserPlus size={16} /></button>
              </div>
            </G>
          </Reveal>

          <Reveal delay={300}>
            <G className="p-6">
              <h3 className={`font-bold text-lg mb-4 ${t.text}`}>🤝 Settlements</h3>
              {settlements.length === 0
                ? <div className={`py-8 text-center rounded-xl border ${dark ? 'bg-emerald-500/5 border-emerald-500/10' : 'bg-teal-50 border-teal-100'}`}>
                  <CheckCircle className={dark ? "text-emerald-500 mx-auto mb-3" : "text-teal-500 mx-auto mb-3"} size={24} />
                  <p className={`text-sm font-semibold ${dark ? 'text-emerald-500' : 'text-teal-600'}`}>All settled up! 🎉</p>
                </div>
                : <div className="space-y-3">
                  {settlements.map((s, i) => (
                    <div key={i} className={`flex items-center justify-between p-4 rounded-xl border ${dark ? 'bg-white/5 border-white/5' : 'bg-white border-gray-200 shadow-sm'}`}>
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${dark ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600'}`}>{s.from[0]}</div>
                        <ArrowRight size={12} className={t.muted} />
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${dark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-teal-100 text-teal-600'}`}>{s.to[0]}</div>
                      </div>
                      <div className="text-right">
                        <p className={`text-[10px] font-medium ${t.muted}`}>{s.from} owes {s.to}</p>
                        <p className="text-sm font-bold text-rose-500">₹{toINR(s.amount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              }
            </G>
          </Reveal>
        </div>

        <Reveal delay={400} className="md:col-span-3">
          <G className="p-6 h-full">
            <h3 className={`font-bold text-lg mb-5 ${t.text}`}>All Expenses ({expenses.length})</h3>
            <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-2" style={{ scrollbarWidth: 'none' }}>
              {expenses.length === 0
                ? <div className={`py-12 text-center text-sm font-medium ${t.muted}`}>No expenses recorded yet</div>
                : expenses.map(e => (
                  <div key={e.id} className={`flex items-center gap-4 p-4 rounded-xl group transition-all ${t.row} ${t.cardHov}`}>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-none ${dark ? 'bg-[#2a2d36]' : 'bg-white border border-gray-100 shadow-sm'}`}>{e.category}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-base truncate ${t.text}`}>{e.title}</p>
                      <p className={`text-xs font-medium mt-1 ${t.muted}`}><span className={dark ? 'text-indigo-400' : 'text-blue-600'}>{e.paidBy}</span> paid · Split: {(e.splitAmong || members).join(', ')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold text-base ${t.text}`}>₹{toINR(e.amount)}</span>
                      <button onClick={() => setExpenses(prev => prev.filter(x => x.id !== e.id))} className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-all"><Trash2 size={15} /></button>
                    </div>
                  </div>
                ))
              }
            </div>
          </G>
        </Reveal>
      </div>
    </div>
  );
};

// ─── TRAVEL HISTORY ───────────────────────────────────────────────────────────
const TravelHistory = ({ user }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const trips = ls.get(`yatra_trips_${user.username}`, []);
  return (
    <div className="max-w-4xl mx-auto pb-24 space-y-6">
      <Reveal>
        <h2 className={`text-2xl font-bold ${t.text}`}>Travel History</h2>
        <p className={`text-sm mt-1 font-medium ${t.muted}`}>Past itineraries saved by {user.displayName}</p>
      </Reveal>

      {trips.length === 0
        ? <Reveal delay={100}><G className="p-16 text-center"><Bookmark size={36} className={`${t.muted} mx-auto mb-4`} /><p className={`text-sm font-medium ${t.muted}`}>No trips saved yet</p></G></Reveal>
        : <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trips.slice().reverse().map((trip, i) => (
            <Reveal key={i} delay={100 + (i * 50)}>
              <G className="p-6">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-none ${dark ? 'bg-indigo-600/20' : 'bg-teal-50'}`}>✈️</div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-bold text-lg truncate ${t.text}`}>{trip.destination}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge color="indigo"><Clock size={10} />{trip.days}d</Badge>
                      <Badge color="violet">{trip.mood}</Badge>
                      <Badge color="amber">₹{toINR(trip.budget)}</Badge>
                    </div>
                    <p className={`text-xs font-medium mt-3 ${t.muted}`}>Saved on {trip.savedAt}</p>
                  </div>
                </div>
              </G>
            </Reveal>
          ))}
        </div>
      }
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const Dashboard = ({ user, onNav }) => {
  const { dark } = useTheme();
  const t = tk(dark);
  const [photos, setPhotos] = useState([]);
  const trips = ls.get(`yatra_trips_${user.username}`, []);
  const groups = Object.values(ls.get('yatra_groups', {})).filter(g => g.members?.some(m => m.username === user.username));
  const last = trips[trips.length - 1];

  useEffect(() => {
    fetchPhotos(last?.destination ? `${last.destination} India` : 'India landmark minimal', 5).then(setPhotos);
  }, [last?.destination]);

  // Multicolored for light mode, neutral/clean for dark mode.
  const stats = [
    { label: 'Trips', value: trips.length, icon: Map, color: dark ? 'text-indigo-400' : 'text-teal-600', lBg: 'bg-teal-50' },
    { label: 'Days', value: trips.reduce((a, x) => a + Number(x.days || 0), 0), icon: Clock, color: dark ? 'text-indigo-400' : 'text-amber-500', lBg: 'bg-amber-50' },
    { label: 'Groups', value: groups.length, icon: Users, color: dark ? 'text-indigo-400' : 'text-rose-500', lBg: 'bg-rose-50' },
    { label: 'Cities', value: new Set(trips.map(x => x.destination).filter(Boolean)).size, icon: MapPin, color: dark ? 'text-indigo-400' : 'text-sky-500', lBg: 'bg-sky-50' },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-24 space-y-6">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] p-8 md:p-10 border shadow-sm"
          style={{
            background: dark ? 'linear-gradient(135deg, rgba(20,22,28,0.9), rgba(30,33,42,0.9))' : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(248,250,252,0.9))',
            borderColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
          }}>
          {dark && <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />}
          {!dark && <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-teal-400/10 blur-[60px] pointer-events-none" />}

          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-5">
              <Badge color="indigo"><Sparkles size={10} />AI-Powered</Badge>
              <Badge color="green">v4.3 Clean</Badge>
            </div>
            <div className="flex items-center gap-5 mb-8">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-none shadow-sm ${dark ? '' : 'border border-gray-100'}`} style={{ background: user.color }}>{user.avatar}</div>
              <div>
                <h1 className={`text-3xl md:text-4xl font-bold tracking-tight ${t.text}`}>नमस्ते, {user.displayName}</h1>
                <p className={`text-sm font-medium mt-1.5 ${t.muted}`}>@{user.username} · Ready for your next journey?</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Btn primary onClick={() => onNav('planner')} icon={Zap}>Plan New Trip</Btn>
              <Btn onClick={() => onNav('groups')} icon={Users}>Collaborate</Btn>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delay={100} y={20}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(s => (
            <G key={s.label} className={`p-5 ${!dark && s.lBg}`}>
              <s.icon size={20} className={`${s.color} mb-3`} />
              <div className={`text-2xl font-bold ${t.text}`}>{s.value}</div>
              <div className={`text-xs font-medium mt-1 ${t.muted}`}>{s.label}</div>
            </G>
          ))}
        </div>
      </Reveal>

      {photos.length > 0 && (
        <Reveal delay={200} y={20}>
          <G className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`font-bold text-base flex items-center gap-2 ${t.text}`}><ImgIcon size={16} className={t.muted} />{last ? `Inspiration: ${last.destination}` : 'Incredible India'}</h3>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
              {photos.map((p, i) => (
                <div key={i} className="flex-none rounded-xl overflow-hidden group relative" style={{ width: 200, height: 120 }}>
                  <img src={p.url} alt="travel" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                    <span className="text-white text-[10px] font-medium opacity-80">📸 {p.credit}</span>
                  </div>
                </div>
              ))}
            </div>
          </G>
        </Reveal>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Reveal delay={300} y={20} className="h-full">
          <G className="p-6 h-full">
            <div className="flex items-center justify-between mb-5">
              <h3 className={`font-bold text-base ${t.text}`}>Recent Trips</h3>
              <button onClick={() => onNav('history')} className={`text-xs font-medium ${dark ? 'text-indigo-400' : 'text-teal-600'} hover:underline`}>View all</button>
            </div>
            {trips.length === 0 ? <p className={`text-sm font-medium text-center py-6 ${t.muted}`}>No trips yet</p>
              : <div className="space-y-3">
                {trips.slice(-3).reverse().map((trip, i) => (
                  <div key={i} onClick={() => onNav('planner')} className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${t.cardHov} ${dark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-none ${dark ? 'bg-[#2a2d36]' : 'bg-white border border-gray-200'}`}>✈️</div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${t.text}`}>{trip.destination}</p>
                      <p className={`text-xs font-medium mt-0.5 ${t.muted}`}>{trip.days}d · {trip.mood}</p>
                    </div>
                  </div>
                ))}
              </div>
            }
          </G>
        </Reveal>

        <Reveal delay={400} y={20} className="h-full">
          <G className="p-6 h-full">
            <div className="flex items-center justify-between mb-5">
              <h3 className={`font-bold text-base ${t.text}`}>My Groups</h3>
              <button onClick={() => onNav('groups')} className={`text-xs font-medium ${dark ? 'text-indigo-400' : 'text-teal-600'} hover:underline`}>View all</button>
            </div>
            {groups.length === 0 ? <p className={`text-sm font-medium text-center py-6 ${t.muted}`}>No groups yet</p>
              : <div className="space-y-3">
                {groups.slice(0, 3).map((g, i) => (
                  <div key={i} onClick={() => onNav('groups')} className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${t.cardHov} ${dark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-none ${dark ? 'bg-[#2a2d36]' : 'bg-white border border-gray-200'}`}>🌏</div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${t.text}`}>{g.name}</p>
                      <p className={`text-xs font-medium mt-0.5 ${t.muted}`}>{g.members.length} members</p>
                    </div>
                  </div>
                ))}
              </div>
            }
          </G>
        </Reveal>
      </div>
    </div>
  );
};

// ─── FLOATING AI ──────────────────────────────────────────────────────────────
const FloatingAI = ({ user }) => {
  const { dark } = useTheme();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ role: 'ai', text: `Hi ${user.displayName}! 👋 I'm your AI travel concierge. Ask me anything!` }]);
  const [input, setInput] = useState('');
  const [load, setLoad] = useState(false);
  const endRef = useRef(null);
  const trips = ls.get(`yatra_trips_${user.username}`, []);
  const last = trips[trips.length - 1];

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  const send = async (text = input) => {
    if (!text.trim()) return;
    setInput(''); setLoad(true);
    setMsgs(prev => [...prev, { role: 'user', text }]);
    try {
      const ctx = last ? `User's last trip: ${last.destination}, ${last.days}d, ${last.mood}, ₹${last.budget}.` : 'No trips planned yet.';
      const reply = await callGroq(
        `You are YatraAI, premium travel concierge for ${user.displayName}. ${ctx} ${trips.length} trips total. Be specific, use ₹ prices, actionable advice, emojis.`,
        text, false,
        msgs.slice(-6).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }))
      );
      setMsgs(prev => [...prev, { role: 'ai', text: reply }]);
    } catch (e) { setMsgs(prev => [...prev, { role: 'ai', text: '⚠️ ' + e.message }]); }
    setLoad(false);
  };

  const quick = ['Best budget trip for ₹15,000', last ? `More tips for ${last.destination}` : 'Plan a weekend getaway'];

  return (
    <>
      <button onClick={() => setOpen(o => !o)} className="fixed bottom-6 right-6 z-50 group transition-transform hover:scale-105">
        <div className={`relative w-14 h-14 rounded-2xl shadow-xl flex items-center justify-center text-white transition-colors ${dark ? 'bg-indigo-600' : 'bg-gray-900'}`}>
          {open ? <X size={24} /> : <Bot size={24} />}
          {!open && <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-transparent animate-pulse" />}
        </div>
      </button>

      {open && (
        <div className={`fixed bottom-24 right-6 z-50 w-80 md:w-96 rounded-2xl border shadow-2xl flex flex-col transition-all duration-300 ${dark ? 'bg-[#181a20] border-white/10' : 'bg-white border-gray-200'}`}
          style={{ height: 500 }}>
          <div className={`p-4 border-b flex items-center justify-between flex-none ${dark ? 'border-white/5 bg-[#1f222a]' : 'border-gray-100 bg-gray-50'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${dark ? 'bg-indigo-600' : 'bg-gray-900'}`}><Bot size={18} className="text-white" /></div>
              <div>
                <p className={`font-bold text-sm ${dark ? 'text-white' : 'text-gray-900'}`}>AI Concierge</p>
                <div className="flex items-center gap-1.5 mt-0.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /><span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Online</span></div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className={`p-1.5 rounded-lg transition-colors ${dark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-200 text-gray-500'}`}><X size={16} /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollbarWidth: 'none' }}>
            {msgs.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {m.role === 'ai' && <div className={`w-7 h-7 rounded-lg flex-none flex items-center justify-center text-xs ${dark ? 'bg-[#2a2d36]' : 'bg-gray-100'}`}>🤖</div>}
                <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed font-medium ${m.role === 'user' ? (dark ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-gray-900 text-white rounded-tr-sm') : (dark ? 'bg-white/5 border border-white/5 text-gray-200 rounded-tl-sm' : 'bg-gray-50 border border-gray-100 text-gray-800 rounded-tl-sm')}`}>{m.text}</div>
              </div>
            ))}
            {load && (
              <div className="flex gap-2.5">
                <div className={`w-7 h-7 rounded-lg flex-none flex items-center justify-center text-xs ${dark ? 'bg-[#2a2d36]' : 'bg-gray-100'}`}>🤖</div>
                <div className={`px-4 py-3 rounded-2xl rounded-tl-sm ${dark ? 'bg-white/5' : 'bg-gray-50'}`}>
                  <div className="flex gap-1">{[0, 1, 2].map(i => <div key={i} className={`w-1.5 h-1.5 rounded-full animate-bounce ${dark ? 'bg-indigo-400' : 'bg-gray-400'}`} style={{ animationDelay: `${i * 0.15}s` }} />)}</div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {msgs.length <= 2 && (
            <div className={`px-4 py-3 border-t space-y-2 flex-none ${dark ? 'border-white/5' : 'border-gray-100'}`}>
              {quick.map((q, i) => (
                <button key={i} onClick={() => send(q)} className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors border ${dark ? 'bg-white/5 border-white/5 text-gray-300 hover:bg-white/10' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  💡 {q}
                </button>
              ))}
            </div>
          )}

          <div className={`p-3 border-t flex gap-2 flex-none ${dark ? 'border-white/5' : 'border-gray-100'}`}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="Ask anything…"
              className={`flex-1 rounded-xl px-3 py-2.5 text-sm outline-none transition-colors ${dark ? 'bg-[#2a2d36] text-white placeholder-gray-500 focus:bg-[#333742]' : 'bg-gray-100 text-gray-900 placeholder-gray-500 focus:bg-gray-200'}`} />
            <button onClick={() => send()} disabled={load || !input.trim()}
              className={`w-10 h-10 flex-none rounded-xl flex items-center justify-center text-white transition-colors disabled:opacity-50 ${dark ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-gray-900 hover:bg-gray-800'}`}>
              <Send size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
const SettingsView = ({ user, onLogout }) => {
  const { dark, toggle } = useTheme();
  const t = tk(dark);
  const [form, setForm] = useState({ displayName: user.displayName, avatar: user.avatar });
  const [keys, setKeys] = useState({ groq: getGroqKey(), unsplash: getUnsplashKey() });
  const [saved, setSaved] = useState(false);

  const save = () => {
    const users = ls.get('yatra_users', {});
    if (users[user.username]) { users[user.username] = { ...users[user.username], ...form }; ls.set('yatra_users', users); }
    ls.set('yatra_current_user', { ...user, ...form });
    try {
      localStorage.setItem('GROQ_KEY', keys.groq);
      localStorage.setItem('UNSPLASH_KEY', keys.unsplash);
    } catch { }
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-6">
      <Reveal>
        <h2 className={`text-2xl font-bold ${t.text}`}>Settings</h2>
      </Reveal>

      <Reveal delay={100}>
        <G className="p-6 space-y-5">
          <h3 className={`font-bold text-lg ${t.text}`}>Profile</h3>
          <div className={`flex items-center gap-4 p-4 rounded-xl ${dark ? 'bg-white/5' : 'bg-gray-50'}`}>
            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl shadow-sm" style={{ background: user.color }}>{form.avatar}</div>
            <div>
              <p className={`font-bold text-lg ${t.text}`}>{form.displayName}</p>
              <p className={`text-sm font-medium ${t.muted}`}>@{user.username}</p>
            </div>
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Display Name</label>
            <Input value={form.displayName} onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} />
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-2 ${t.muted}`}>Avatar</label>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map(a => (
                <button key={a} onClick={() => setForm(f => ({ ...f, avatar: a }))}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${form.avatar === a ? (dark ? 'bg-indigo-600 scale-105 shadow-md' : 'bg-teal-500 text-white scale-105 shadow-md') : dark ? 'bg-white/5 hover:bg-white/10' : 'bg-white border border-gray-200 hover:bg-gray-50'}`}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <Btn primary className="w-full mt-2" onClick={save}>{saved ? <><Check size={14} />Saved Successfully!</> : 'Save Profile'}</Btn>
        </G>
      </Reveal>

      <Reveal delay={200}>
        <G className="p-6">
          <h3 className={`font-bold text-lg mb-4 ${t.text}`}>Appearance</h3>
          <div className={`flex items-center justify-between p-4 rounded-xl ${dark ? 'bg-white/5' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? 'bg-[#2a2d36]' : 'bg-white border border-gray-200'}`}>
                {dark ? <Moon size={18} className="text-indigo-400" /> : <Sun size={18} className="text-amber-500" />}
              </div>
              <div>
                <p className={`font-bold text-sm ${t.text}`}>{dark ? 'Dark Mode' : 'Light Mode'}</p>
                <p className={`text-xs font-medium mt-0.5 ${t.muted}`}>Dynamic theme switching</p>
              </div>
            </div>
            <button onClick={toggle}
              className={`relative w-12 h-6 rounded-full transition-colors duration-300 shadow-inner ${dark ? 'bg-indigo-600' : 'bg-gray-300'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${dark ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </G>
      </Reveal>

      <Reveal delay={300}>
        <G className="p-6">
          <h3 className={`font-bold text-lg mb-4 ${t.text}`}>API Configurations</h3>
          <div className="space-y-4">
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Groq AI Key (Required)</label>
              <Input type="password" value={keys.groq} onChange={e => setKeys(k => ({ ...k, groq: e.target.value }))} placeholder="gsk_..." />
              <p className={`text-[10px] font-medium mt-1.5 ${t.muted}`}>Powers Planner, Chat, & Concierge. Get it free at console.groq.com</p>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${t.muted}`}>Unsplash Key (Optional)</label>
              <Input type="password" value={keys.unsplash} onChange={e => setKeys(k => ({ ...k, unsplash: e.target.value }))} placeholder="Client ID..." />
              <p className={`text-[10px] font-medium mt-1.5 ${t.muted}`}>Enables location photos. Get it at unsplash.com/developers</p>
            </div>
          </div>
          <Btn primary className="w-full mt-4" onClick={save}>{saved ? <><Check size={14} />Saved Successfully!</> : 'Save API Keys'}</Btn>
        </G>
      </Reveal>

      <Reveal delay={400}>
        <G className="p-6">
          <h3 className={`font-bold mb-4 text-lg ${t.text}`}>Account</h3>
          <Btn danger className="w-full" onClick={onLogout} icon={LogOut}>Sign out from @{user.username}</Btn>
        </G>
      </Reveal>
    </div>
  );
};

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [dark, setDark] = useState(() => ls.get('yatra_theme', true));
  const [user, setUser] = useState(() => ls.get('yatra_current_user', null));
  const [view, setView] = useState('home');
  const [selGroup, setSelGroup] = useState(null);
  const [inChat, setInChat] = useState(false);

  useEffect(() => { ls.set('yatra_theme', dark); }, [dark]);

  useEffect(() => {
    const addScript = (src, id) => {
      if (document.getElementById(id)) return;
      const s = document.createElement('script'); s.src = src; s.id = id; document.head.appendChild(s);
    };
    const addLink = (href, id) => {
      if (document.getElementById(id)) return;
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.id = id; document.head.appendChild(l);
    };
    addScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'yatra-three');
    addScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'yatra-leaflet');
    addLink('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'yatra-leaflet-css');
    // Using clean 'Inter' font
    addLink('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap', 'yatra-fonts');
  }, []);

  const theme = { dark, toggle: () => setDark(d => !d) };
  const login = (u) => { ls.set('yatra_current_user', u); setUser(u); };
  const logout = () => { ls.set('yatra_current_user', null); setUser(null); setView('home'); };
  const saveTrip = (trip) => {
    if (!user) return;
    const k = `yatra_trips_${user.username}`;
    ls.set(k, [...ls.get(k, []), trip]);
  };

  const t = tk(dark);
  const nav = [
    { id: 'home', icon: Home, label: 'Dashboard' },
    { id: 'planner', icon: Map, label: 'AI Planner' },
    { id: 'groups', icon: Users, label: 'Groups' },
    { id: 'radar', icon: Navigation, label: 'Live Radar' },
    { id: 'expenses', icon: Wallet, label: 'Splitter' },
    { id: 'history', icon: Bookmark, label: 'History' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  if (!user) return (
    <ThemeCtx.Provider value={theme}>
      <div style={{ fontFamily: "'Inter', sans-serif" }}>
        <ThreeGlobe />
        <style>{`*{box-sizing:border-box}body{margin:0;overflow:hidden}`}</style>
        <AuthScreen onLogin={login} />
      </div>
    </ThemeCtx.Provider>
  );

  return (
    <ThemeCtx.Provider value={theme}>
      <div style={{ fontFamily: "'Inter', sans-serif" }} className="min-h-screen overflow-hidden transition-colors duration-300">
        <style>{`*{box-sizing:border-box}body{margin:0;overflow:hidden}`}</style>

        <ThreeGlobe />

        <div className="flex h-screen relative z-10">
          <nav className="w-[72px] lg:w-64 flex-none flex flex-col py-6 border-r transition-colors duration-300 z-20"
            style={{ background: t.navBg, backdropFilter: 'blur(32px)', borderColor: t.navBorder }}>

            <div className="flex items-center justify-center lg:justify-start gap-3 px-5 mb-8">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-none ${dark ? 'bg-indigo-600' : 'bg-gray-900'}`}>
                <Globe size={18} className="text-white" />
              </div>
              <div className="hidden lg:block">
                <p className={`font-bold text-lg leading-none tracking-tight ${t.text}`}>YatraAI</p>
                <p className={`text-[10px] font-semibold mt-1 ${dark ? 'text-indigo-400' : 'text-gray-500'}`}>v4.3 Clean</p>
              </div>
            </div>

            <div className="px-4 mb-6">
              <div className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors duration-300 ${dark ? 'bg-white/[0.02] border-white/[0.05]' : 'bg-gray-50 border-gray-100'}`}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-lg flex-none" style={{ background: user.color }}>{user.avatar}</div>
                <div className="hidden lg:block min-w-0">
                  <p className={`text-sm font-semibold truncate ${t.text}`}>{user.displayName}</p>
                  <p className={`text-[10px] font-medium truncate ${t.muted}`}>@{user.username}</p>
                </div>
              </div>
            </div>

            <ul className="flex-1 px-3 space-y-1">
              {nav.map(item => {
                const active = view === item.id;
                return (
                  <li key={item.id}>
                    <button onClick={() => { setView(item.id); setInChat(false); }}
                      className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200
                        ${active
                          ? (dark ? 'bg-[#2a2d36] text-white shadow-sm' : 'bg-gray-900 text-white shadow-md')
                          : dark ? 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                            : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}>
                      <item.icon size={18} className="flex-none" />
                      <span className="hidden lg:block text-sm font-semibold">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="px-3 mb-2">
              <button onClick={() => setDark(d => !d)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all font-medium
                  ${dark ? 'text-gray-400 hover:text-white hover:bg-white/[0.05]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}>
                {dark ? <Sun size={18} className="flex-none" /> : <Moon size={18} className="flex-none" />}
                <span className="hidden lg:block text-sm">{dark ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>

            <div className="px-3">
              <button onClick={logout}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all font-medium
                  ${dark ? 'text-gray-400 hover:text-rose-400 hover:bg-rose-500/[0.05]' : 'text-gray-500 hover:text-rose-600 hover:bg-rose-50'}`}>
                <LogOut size={18} className="flex-none" />
                <span className="hidden lg:block text-sm">Sign Out</span>
              </button>
            </div>
          </nav>

          <main className="flex-1 overflow-y-auto p-5 lg:p-8 transition-colors duration-300 relative z-10"
            style={{ scrollbarWidth: 'none' }}>
            {view === 'home' && <Dashboard user={user} onNav={setView} />}
            {view === 'planner' && <TripPlanner user={user} onSave={saveTrip} />}
            {view === 'groups' && !inChat && <GroupsView user={user} onOpenGroup={g => { setSelGroup(g); setInChat(true); }} />}
            {view === 'groups' && inChat && selGroup && <GroupChatView user={user} group={selGroup} onBack={() => setInChat(false)} />}
            {view === 'radar' && <RadarView user={user} group={selGroup} />}
            {view === 'expenses' && <Expenses />}
            {view === 'history' && <TravelHistory user={user} />}
            {view === 'settings' && <SettingsView user={user} onLogout={logout} />}
          </main>
        </div>

        <FloatingAI user={user} />
      </div>
    </ThemeCtx.Provider>
  );
}