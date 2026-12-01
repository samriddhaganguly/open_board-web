import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import * as THREE from 'three';

// Conditional class joiner
const cx = (...classes) => classes.filter(Boolean).join(' ');

// =========================================================
// 1. NATIVE WEB AUDIO SYNTHESIZER ENGINE
// =========================================================
const useSoundEffects = (isMuted) => {
  const audioCtxRef = useRef(null);

  const getContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playClick = useCallback(() => {
    if (isMuted) return;
    try {
      const ctx = getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (e) {}
  }, [isMuted, getContext]);

  const playSuccess = useCallback(() => {
    if (isMuted) return;
    try {
      const ctx = getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.13, now + idx * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.3);
      });
    } catch (e) {}
  }, [isMuted, getContext]);

  const playBookmark = useCallback(() => {
    if (isMuted) return;
    try {
      const ctx = getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }, [isMuted, getContext]);

  return { playClick, playSuccess, playBookmark };
};

// =========================================================
// 2. RESPONSIVE ASCII HACKER FIELD + 3D WIREFRAME BACKGROUND
// =========================================================
const BackgroundAnimation = ({ theme }) => {
  const asciiCanvasRef = useRef(null);
  const threeMountRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999, normX: 0, normY: 0 });
  const ripplesRef = useRef([]);

  useEffect(() => {
    const canvas = asciiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const ambientGlyphs = ' .:-=+*#%@';
    const activeGlyphs = ['0', '1', '/', '\\', '|', '+', '*', '#', '%', '@', ':', ';', '~', '^', '=', '<', '>'];

    let cols = 0;
    let rows = 0;
    let cellW = 18;
    let cellH = 22;
    let streams = [];

    const setupGrid = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cellW = w < 640 ? 24 : w < 1024 ? 19 : 17;
      cellH = w < 640 ? 28 : w < 1024 ? 23 : 21;
      cols = Math.ceil(w / cellW) + 1;
      rows = Math.ceil(h / cellH) + 1;

      streams = Array.from({ length: cols }, (_, c) => ({
        active: (c * 17) % 5 === 0 || Math.random() > 0.72,
        y: Math.random() * rows,
        speed: 0.045 + Math.random() * 0.085,
        length: 5 + Math.floor(Math.random() * 11),
      }));
    };

    setupGrid();
    window.addEventListener('resize', setupGrid);

    const handleMove = (e) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.normX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.normY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleClick = (e) => {
      ripplesRef.current.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        maxRadius: Math.min(window.innerWidth, window.innerHeight) * 0.55,
        alpha: 1,
      });
      if (ripplesRef.current.length > 4) ripplesRef.current.shift();
    };

    const handleLeave = () => {
      mouseRef.current.x = -9999;
      mouseRef.current.y = -9999;
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleClick, { passive: true });
    window.addEventListener('mouseleave', handleLeave);

    let tick = 0;

    const renderAscii = () => {
      tick += 0.022;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isDark = theme === 'dark';

      ctx.clearRect(0, 0, w, h);
      ctx.font = `600 ${Math.max(11, cellW - 5)}px "JetBrains Mono", "Fira Code", Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let r = ripplesRef.current.length - 1; r >= 0; r--) {
        const rp = ripplesRef.current[r];
        rp.radius += 7.5;
        rp.alpha = Math.max(0, 1 - rp.radius / rp.maxRadius);
        if (rp.alpha <= 0.01) ripplesRef.current.splice(r, 1);
      }

      for (let c = 0; c < cols; c++) {
        const st = streams[c];
        if (!st || !st.active) continue;
        st.y += st.speed;
        if (st.y - st.length > rows) {
          st.y = -Math.random() * 10;
          st.speed = 0.04 + Math.random() * 0.08;
        }
      }

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const mouseRadius = w < 640 ? 110 : 195;

      for (let r = 0; r < rows; r++) {
        const py = r * cellH + cellH * 0.5;
        for (let c = 0; c < cols; c++) {
          const px = c * cellW + cellW * 0.5;

          const wave1 = Math.sin(c * 0.14 + tick * 1.1) * Math.cos(r * 0.13 - tick * 0.7);
          const wave2 = Math.sin((c + r) * 0.09 - tick * 0.9);
          const fieldVal = (wave1 + wave2) * 0.25 + 0.5;

          let streamBoost = 0;
          let isStreamHead = false;
          const st = streams[c];
          if (st && st.active) {
            const distFromHead = st.y - r;
            if (distFromHead >= 0 && distFromHead < st.length) {
              streamBoost = 1 - distFromHead / st.length;
              if (distFromHead < 1.1) isStreamHead = true;
            }
          }

          const dx = px - mx;
          const dy = py - my;
          const distSq = dx * dx + dy * dy;
          let mouseBoost = 0;
          if (distSq < mouseRadius * mouseRadius) {
            const dist = Math.sqrt(distSq);
            mouseBoost = Math.pow(1 - dist / mouseRadius, 1.4);
          }

          let rippleBoost = 0;
          for (let i = 0; i < ripplesRef.current.length; i++) {
            const rp = ripplesRef.current[i];
            const rdx = px - rp.x;
            const rdy = py - rp.y;
            const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
            const band = Math.abs(rDist - rp.radius);
            if (band < 32) {
              rippleBoost = Math.max(rippleBoost, (1 - band / 32) * rp.alpha);
            }
          }

          const totalEnergy = Math.min(1, fieldVal * 0.25 + streamBoost * 0.52 + mouseBoost * 0.85 + rippleBoost * 0.75);
          if (totalEnergy < 0.19 && (c + r) % 3 !== 0) continue;

          let ch = '.';
          if (mouseBoost > 0.28 || rippleBoost > 0.3 || isStreamHead) {
            const glyphIdx =
              Math.floor(Math.abs(Math.sin(c * 12.9898 + r * 78.233 + Math.floor(tick * 6)) * 43758.5453)) %
              activeGlyphs.length;
            ch = activeGlyphs[glyphIdx];
          } else {
            const idx = Math.min(
              ambientGlyphs.length - 1,
              Math.max(1, Math.floor(totalEnergy * (ambientGlyphs.length - 1)))
            );
            ch = ambientGlyphs[idx];
          }

          if (isDark) {
            if (isStreamHead || mouseBoost > 0.65 || rippleBoost > 0.55) {
              ctx.fillStyle = `rgba(167, 255, 206, ${Math.min(0.88, 0.45 + totalEnergy * 0.45).toFixed(3)})`;
            } else if (mouseBoost > 0.15 || streamBoost > 0.25 || rippleBoost > 0.15) {
              ctx.fillStyle = `rgba(0, 255, 102, ${Math.min(0.6, 0.16 + totalEnergy * 0.44).toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(16, 185, 129, ${(0.08 + fieldVal * 0.11).toFixed(3)})`;
            }
          } else {
            if (isStreamHead || mouseBoost > 0.65 || rippleBoost > 0.55) {
              ctx.fillStyle = `rgba(13, 110, 69, ${Math.min(0.75, 0.35 + totalEnergy * 0.4).toFixed(3)})`;
            } else if (mouseBoost > 0.15 || streamBoost > 0.25 || rippleBoost > 0.15) {
              ctx.fillStyle = `rgba(15, 118, 110, ${Math.min(0.45, 0.14 + totalEnergy * 0.32).toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(21, 128, 61, ${(0.08 + fieldVal * 0.1).toFixed(3)})`;
            }
          }

          ctx.fillText(ch, px, py);
        }
      }

      animId = requestAnimationFrame(renderAscii);
    };

    renderAscii();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', setupGrid);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('mouseleave', handleLeave);
    };
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !threeMountRef.current) return;
    const container = threeMountRef.current;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const isDark = theme === 'dark';

    const icosaGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const wireGeo = new THREE.WireframeGeometry(icosaGeo);
    const lineMat = new THREE.LineBasicMaterial({
      color: isDark ? 0x00ff66 : 0x0d6e45,
      transparent: true,
      opacity: isDark ? 0.12 : 0.08,
    });
    const wireframe = new THREE.LineSegments(wireGeo, lineMat);
    scene.add(wireframe);

    const innerGeo = new THREE.OctahedronGeometry(1.15, 0);
    const innerWireGeo = new THREE.WireframeGeometry(innerGeo);
    const innerMat = new THREE.LineBasicMaterial({
      color: isDark ? 0x22d3ee : 0x0e7490,
      transparent: true,
      opacity: isDark ? 0.12 : 0.08,
    });
    const innerWire = new THREE.LineSegments(innerWireGeo, innerMat);
    scene.add(innerWire);

    let frameId;
    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const mx = mouseRef.current.normX;
      const my = mouseRef.current.normY;

      wireframe.rotation.y = -t * 0.045 + mx * 0.25;
      wireframe.rotation.x = t * 0.028 + my * 0.25;
      innerWire.rotation.y = t * 0.07 - mx * 0.2;
      innerWire.rotation.z = t * 0.04;

      const pulseScale = 1 + Math.sin(t * 1.1) * 0.02;
      wireframe.scale.set(pulseScale, pulseScale, pulseScale);

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      icosaGeo.dispose();
      wireGeo.dispose();
      lineMat.dispose();
      innerGeo.dispose();
      innerWireGeo.dispose();
      innerMat.dispose();
    };
  }, [theme]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div ref={threeMountRef} className="absolute inset-0 w-full h-full" />
      <canvas ref={asciiCanvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

// =========================================================
// 3. PIXEL ANIMAL CURSOR (DESKTOP ONLY)
// =========================================================
const MASCOT_SPECIES = {
  home: { key: 'home', species: 'Pixel Cat', darkColor: '#00ff66', lightColor: '#0d6e45', accent: '#fbbf24', ears: 'cat' },
  about: { key: 'about', species: 'Night Owl', darkColor: '#22d3ee', lightColor: '#0e7490', accent: '#f59e0b', ears: 'owl' },
  archive: { key: 'archive', species: 'Cyber Fox', darkColor: '#34d399', lightColor: '#15803d', accent: '#f43f5e', ears: 'fox' },
  gallery: { key: 'gallery', species: 'Pixel Bunny', darkColor: '#a3e635', lightColor: '#3f6212', accent: '#22d3ee', ears: 'bunny' },
  events: { key: 'events', species: 'Tree Frog', darkColor: '#10b981', lightColor: '#047857', accent: '#fbbf24', ears: 'frog' },
  submit: { key: 'submit', species: 'Carrier Pigeon', darkColor: '#fbbf24', lightColor: '#b45309', accent: '#00ff66', ears: 'bird' },
  contact: { key: 'contact', species: 'Red Panda', darkColor: '#fb923c', lightColor: '#c2410c', accent: '#00ff66', ears: 'fox' },
};

const MASCOT_KEYS = Object.keys(MASCOT_SPECIES);

const PixelCompanion = ({ activeTab, lockedSpeciesKey, theme, onPetSound, petSignal }) => {
  const isDark = theme === 'dark';
  const effectiveKey = lockedSpeciesKey || activeTab;
  const species = MASCOT_SPECIES[effectiveKey] || MASCOT_SPECIES.home;
  const primaryColor = isDark ? species.darkColor : species.lightColor;

  const [pos, setPos] = useState({ x: -100, y: -100 });
  const prevXRef = useRef(0);
  const moveTimeoutRef = useRef(null);

  const [facingLeft, setFacingLeft] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [hoverContext, setHoverContext] = useState('normal');
  const [stepFrame, setStepFrame] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [hearts, setHearts] = useState([]);

  useEffect(() => {
    let moveCount = 0;

    const handleMouseMove = (e) => {
      const dx = e.clientX - prevXRef.current;
      if (Math.abs(dx) > 1.5) setFacingLeft(dx < 0);
      prevXRef.current = e.clientX;

      setPos({ x: e.clientX, y: e.clientY });
      setIsMoving(true);

      moveCount++;
      if (moveCount % 5 === 0) setStepFrame((s) => (s + 1) % 2);

      const target = e.target;
      if (target && typeof target.closest === 'function') {
        if (target.closest('button, a, input, select, textarea, label, [role="button"]')) {
          setHoverContext('interactive');
        } else if (target.closest('[data-pet-card="true"]')) {
          setHoverContext('card');
        } else {
          setHoverContext('normal');
        }
      } else {
        setHoverContext('normal');
      }

      if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
      moveTimeoutRef.current = setTimeout(() => setIsMoving(false), 90);
    };

    const handleMouseDown = () => setIsClicking(true);
    const handleMouseUp = () => setIsClicking(false);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      if (moveTimeoutRef.current) clearTimeout(moveTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 160);
    }, 3200);
    return () => clearInterval(blinkInterval);
  }, []);

  const triggerPetEffect = useCallback(() => {
    if (onPetSound) onPetSound();
    const id = Date.now() + Math.random();
    setHearts((prev) => [...prev, id]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h !== id));
    }, 950);
  }, [onPetSound]);

  useEffect(() => {
    if (petSignal > 0) triggerPetEffect();
  }, [petSignal, triggerPetEffect]);

  const isInteractive = hoverContext === 'interactive';
  const isCardHover = hoverContext === 'card';
  const earPerkOffset = isInteractive ? -1 : 0;

  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="fixed top-0 left-0 z-[9999] pointer-events-none select-none hidden sm:block"
    >
      <div className="relative">
        <div
          className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full transition-all duration-100"
          style={{
            backgroundColor: isInteractive ? species.accent : primaryColor,
            boxShadow: isDark
              ? `0 0 ${isInteractive ? '14px' : '8px'} ${isInteractive ? species.accent : primaryColor}`
              : '0 0 6px rgba(13,110,69,0.55)',
            transform: isClicking ? 'scale(1.8)' : isInteractive ? 'scale(1.35)' : isCardHover ? 'scale(1.2)' : 'scale(1)',
          }}
        />
        {isInteractive && (
          <div
            className="absolute -top-3.5 -left-3.5 w-7 h-7 rounded-full border border-dashed animate-spin"
            style={{ borderColor: primaryColor, animationDuration: '3s' }}
          />
        )}
        {isCardHover && !isInteractive && (
          <div
            className="absolute -top-3 -left-3 w-6 h-6 rounded-sm border animate-pulse"
            style={{ borderColor: primaryColor, opacity: 0.75 }}
          />
        )}
      </div>

      {hearts.map((h) => (
        <div key={h} className="absolute -top-6 left-3 text-xs text-[#f43f5e] font-bold animate-ping">
          +1
        </div>
      ))}

      <div className="relative -top-1 -left-1 pet-idle-float">
        <svg
          width="42"
          height="42"
          viewBox="-1 -2 18 19"
          shapeRendering="crispEdges"
          style={{
            transform: `${facingLeft ? 'scaleX(-1)' : 'scaleX(1)'} ${
              isClicking
                ? 'scale(0.82) rotate(-10deg) translateY(2px)'
                : isInteractive
                ? 'scale(1.12) translateY(-3px)'
                : isCardHover
                ? 'scale(1.06) rotate(8deg) translateY(-1px)'
                : isMoving
                ? stepFrame === 0
                  ? 'rotate(-4deg) translateY(-1px)'
                  : 'rotate(4deg)'
                : ''
            }`,
            transition: 'transform 0.11s cubic-bezier(0.22, 1, 0.36, 1), filter 0.15s ease',
            filter: isDark ? `drop-shadow(0 0 6px ${primaryColor}88)` : 'drop-shadow(0 2px 3px rgba(15, 23, 42, 0.22))',
          }}
        >
          {species.ears === 'cat' && (
            <>
              <rect x="3" y={2 + earPerkOffset} width="2" height="2" fill={primaryColor} />
              <rect x="11" y={2 + earPerkOffset} width="2" height="2" fill={primaryColor} />
              <rect x="4" y={3 + earPerkOffset} width="1" height="1" fill={species.accent} />
              <rect x="11" y={3 + earPerkOffset} width="1" height="1" fill={species.accent} />
            </>
          )}
          {species.ears === 'bunny' && (
            <>
              <rect x="4" y={0 + earPerkOffset} width="2" height="4" fill={primaryColor} />
              <rect x="10" y={0 + earPerkOffset} width="2" height="4" fill={primaryColor} />
              <rect x="5" y={1 + earPerkOffset} width="1" height="2" fill={species.accent} />
              <rect x="10" y={1 + earPerkOffset} width="1" height="2" fill={species.accent} />
            </>
          )}
          {species.ears === 'fox' && (
            <>
              <rect x="2" y={1 + earPerkOffset} width="3" height="3" fill={primaryColor} />
              <rect x="11" y={1 + earPerkOffset} width="3" height="3" fill={primaryColor} />
              <rect x="3" y={2 + earPerkOffset} width="1" height="2" fill="#f2f5f0" />
              <rect x="12" y={2 + earPerkOffset} width="1" height="2" fill="#f2f5f0" />
            </>
          )}
          {species.ears === 'owl' && (
            <>
              <rect x="2" y={2 + earPerkOffset} width="2" height="2" fill={species.accent} />
              <rect x="12" y={2 + earPerkOffset} width="2" height="2" fill={species.accent} />
            </>
          )}
          {species.ears === 'frog' && (
            <>
              <rect x="3" y={2 + earPerkOffset} width="3" height="2" fill={primaryColor} />
              <rect x="10" y={2 + earPerkOffset} width="3" height="2" fill={primaryColor} />
            </>
          )}
          {species.ears === 'bird' && (
            <>
              <rect x="7" y={1 + earPerkOffset} width="2" height="3" fill={species.accent} />
              <rect x="8" y={0 + earPerkOffset} width="2" height="2" fill={primaryColor} />
            </>
          )}

          <rect x="3" y="4" width="10" height="8" fill={isDark ? '#060c09' : '#f2f5f0'} />
          <rect x="2" y="5" width="1" height="6" fill={primaryColor} />
          <rect x="13" y="5" width="1" height="6" fill={primaryColor} />
          <rect x="3" y="3" width="10" height="1" fill={primaryColor} />
          <rect x="3" y="12" width="10" height="1" fill={primaryColor} />

          {isBlinking ? (
            <>
              <rect x="5" y="7" width="2" height="1" fill={primaryColor} />
              <rect x="9" y="7" width="2" height="1" fill={primaryColor} />
            </>
          ) : isInteractive ? (
            <>
              <rect x="5" y="5" width="2" height="3" fill={primaryColor} />
              <rect x="9" y="5" width="2" height="3" fill={primaryColor} />
              <rect x="5" y="5" width="1" height="1" fill="#ffffff" />
              <rect x="9" y="5" width="1" height="1" fill="#ffffff" />
              <rect x="6" y="7" width="1" height="1" fill={species.accent} />
              <rect x="10" y="7" width="1" height="1" fill={species.accent} />
            </>
          ) : (
            <>
              <rect x="5" y="6" width="2" height="2" fill={primaryColor} />
              <rect x="9" y="6" width="2" height="2" fill={primaryColor} />
              <rect x="6" y="6" width="1" height="1" fill={isDark ? '#ffffff' : '#0f1f16'} />
              <rect x="10" y="6" width="1" height="1" fill={isDark ? '#ffffff' : '#0f1f16'} />
            </>
          )}

          <rect x="4" y="8" width="1" height="1" fill={species.accent} />
          <rect x="11" y="8" width="1" height="1" fill={species.accent} />
          <rect x="7" y="8" width="2" height="1" fill={isDark ? '#ffffff' : '#0f1f16'} />
          <rect x="6" y="9" width="4" height="1" fill={primaryColor} />

          <rect x={(isMoving || isInteractive) && stepFrame === 0 ? '3' : '4'} y="13" width="2" height="2" fill={primaryColor} />
          <rect x={(isMoving || isInteractive) && stepFrame === 1 ? '11' : '10'} y="13" width="2" height="2" fill={primaryColor} />
          <rect x="1" y={isInteractive ? '7' : stepFrame === 0 ? '9' : '8'} width="1" height="2" fill={species.accent} />
        </svg>
      </div>
    </div>
  );
};

// =========================================================
// 4. ARCHIVAL TALKS DATA (ALL 14 TALKS)
// =========================================================
const TALKS_DATA = [
  {
    id: 'talk-1',
    number: '01',
    title: 'The Probabilistic Method',
    speaker: 'Adeetya Choubey',
    affiliation: 'Mathematics Major, 2022 Batch',
    date: '2025-08-07',
    category: 'Mathematics',
    tags: ['Combinatorics', 'Probability', 'Graph Theory', 'Discrete Math'],
    abstract:
      'An introduction to the probabilistic method made famous by Paul Erdos. We look at how you can prove that a mathematical object with certain properties exists by setting up a probability space and showing the probability is greater than zero, even without constructing the object directly.',
    poster: '/talk1',
    slidesUrl: '/Open_board.pdf',
    slidesName: 'Open_board.pdf',
  },
  {
    id: 'talk-2',
    number: '02',
    title: 'Butterflies, Chaos and Fractals',
    speaker: 'Sidharth Raman',
    affiliation: 'Physics & Dynamical Systems',
    date: '2025-08-14',
    category: 'Physics',
    tags: ['Nonlinear Dynamics', 'Chaos Theory', 'Strange Attractors', 'Fractals'],
    abstract:
      'A look at deterministic chaos, sensitive dependence on initial conditions, and strange attractors like the Lorenz system. We see how simple nonlinear equations can produce unpredictable trajectories and fractal geometry.',
    poster: '/raman.png',
    slidesUrl: '/walks.pdf',
    slidesName: 'walks.pdf',
  },
  {
    id: 'talk-3',
    number: '03',
    title: 'Stochastic Simulation of Chemical Systems',
    speaker: 'Aryan Gupta',
    affiliation: 'Chemical Sciences & Computation',
    date: '2025-08-21',
    category: 'Chemistry',
    tags: ['Gillespie Algorithm', 'Stochastic Modeling', 'Chemical Kinetics', 'Simulations'],
    abstract:
      'Standard rate equations break down when molecule counts are very small, such as inside a living cell. This talk covers exact stochastic simulation methods (like the Gillespie algorithm), chemical master equations, and random fluctuations in reaction networks.',
    poster: '/aryan.png',
    slidesUrl: '/beamer.pdf',
    slidesName: 'beamer.pdf',
  },
  {
    id: 'talk-4',
    number: '04',
    title: 'How I Met Your Limit Function',
    speaker: 'Harsh Tandon',
    affiliation: 'Pure Mathematics',
    date: '2025-08-22',
    category: 'Mathematics',
    tags: ['Real Analysis', 'Topology', 'Pointwise Convergence', 'Uniform Continuity'],
    abstract:
      'A walkthrough of sequences of functions, classic counterexamples in real analysis, pointwise versus uniform convergence, and why swapping limits and integrals can go wrong.',
    poster: '/harsh.png',
    slidesUrl: '/yg.pdf',
    slidesName: 'yg.pdf',
  },
  {
    id: 'talk-5',
    number: '05',
    title: 'Strategic Lies and the Art of Truth Extraction',
    speaker: 'Manas Nandan',
    affiliation: 'Economics & Game Theory',
    date: '2025-09-04',
    category: 'Interdisciplinary',
    tags: ['Mechanism Design', 'Information Economics', 'Game Theory', 'Incentives'],
    abstract:
      'When people have a reason to hide or bend the truth, how do you design a system or auction where honesty is their best strategy? We cover the Revelation Principle, Vickrey auctions, and basic mechanism design.',
    poster: '/manaso.png',
    slidesUrl: '/Open_board.pdf',
    slidesName: 'Open_board.pdf',
  },
  {
    id: 'talk-6',
    number: '06',
    title: "A Hitchhiker's Guide to Hyperbolic Geometry",
    speaker: 'Dev Krishna',
    affiliation: 'Geometry & Topology',
    date: '2025-09-06',
    category: 'Mathematics',
    tags: ['Non-Euclidean Geometry', 'Poincare Disk', 'Hyperbolic Tessellations'],
    abstract:
      "What happens when you drop Euclid's parallel postulate? We explore negatively curved spaces, Poincare disk models, hyperbolic tilings, and how these geometries show up in physics and group theory.",
    poster: '/devp.png',
    slidesUrl: '/Open_board.pdf',
    slidesName: 'Open_board.pdf',
  },
  {
    id: 'talk-7',
    number: '07',
    title: 'Interpolation Techniques & Splines',
    speaker: 'Raj Soni',
    affiliation: 'Applied Mathematics & Computing',
    date: '2025-09-09',
    category: 'Computer Science',
    tags: ['Numerical Analysis', 'Splines', 'Runge Phenomenon', 'Polynomials'],
    abstract:
      'How do computers draw smooth curves through a set of data points without wild oscillations at the edges? We compare polynomial interpolation, Chebyshev nodes, and cubic splines used in graphics and numerical computing.',
    poster: '/raj.jpeg',
    slidesUrl: '/Presentation_interpolation.pdf',
    slidesName: 'Presentation_interpolation.pdf',
  },
  {
    id: 'talk-8',
    number: '08',
    title: '"Watt are the Chances?": Electrical Networks and Random Walks',
    speaker: 'Deo Ishaan Prashant',
    affiliation: 'Physics & Probability',
    date: '2025-09-12',
    category: 'Physics',
    tags: ['Random Walks', 'Harmonic Functions', 'Kirchhoff Laws', 'Graph Theory'],
    abstract:
      'There is a direct mathematical link between resistor networks and random walks on graphs. We show how voltages and currents follow the same equations as escape probabilities in Markov chains.',
    poster: '/deo.png',
    slidesUrl: '/walks.pdf',
    slidesName: 'walks.pdf',
  },
  {
    id: 'talk-9',
    number: '09',
    title: 'Everything Entangled All at Once',
    speaker: 'Samriddha Ganguly',
    affiliation: 'Physics Major, 2022 Batch',
    date: '2025-10-09',
    category: 'Physics',
    tags: ['Quantum Matter', 'Entanglement Entropy', 'Topology', 'Quantum Information'],
    abstract:
      'Not all phases of matter can be explained by local symmetry breaking. This talk introduces topological order and shows how long-range quantum entanglement organizes exotic ground states in condensed matter systems.',
    poster: '/sam.png',
    slidesUrl: '/Everything__Entangled__All_At_Once.pdf',
    slidesName: 'Everything__Entangled__All_At_Once.pdf',
  },
  {
    id: 'talk-10',
    number: '10',
    title: 'Rethinking Cosmic Symmetries: Thurston Spacetimes',
    speaker: 'Raghav Kumawat',
    affiliation: 'Cosmology & Theoretical Physics',
    date: '2025-10-16',
    category: 'Physics',
    tags: ['Cosmology', 'General Relativity', 'Thurston Geometries', 'Spacetime'],
    abstract:
      'Standard cosmology assumes the universe is uniform and isotropic everywhere. We look at the eight Thurston geometries in three dimensions and what happens when you relax those symmetry assumptions.',
    poster: '/raghav.png',
    slidesUrl: '/Cosmology.pptx',
    slidesName: 'Cosmology.pptx',
  },
  {
    id: 'talk-11',
    number: '11',
    title: 'Mathe(ML)atics: From Proofs to Predictions',
    speaker: 'Vedanshi Vaghela',
    affiliation: 'Mathematics & Machine Learning',
    date: '2025-10-17',
    category: 'Computer Science',
    tags: ['Deep Learning', 'Mathematical Reasoning', 'Graph Neural Nets', 'Automated Proofs'],
    abstract:
      'How can neural networks help mathematicians spot patterns or check formal proofs? We look at recent examples where machine learning was used in knot theory, combinatorics, and theorem proving.',
    poster: '/vvml.png',
    slidesUrl: '/vv.pdf',
    slidesName: 'vv.pdf',
  },
  {
    id: 'talk-12',
    number: '12',
    title: 'Bifurcations and How to Find Them',
    speaker: 'Abeer Singh',
    affiliation: 'Dynamical Systems & Mathematics',
    date: '2025-10-23',
    category: 'Mathematics',
    tags: ['Bifurcation Theory', 'Limit Cycles', 'Hopf Bifurcation', 'Stability'],
    abstract:
      'When you slowly vary a parameter in a differential equation, the qualitative behavior of the system can suddenly shift. We work through saddle-node, pitchfork, and Hopf bifurcations using phase portraits.',
    poster: '/aber.png',
    slidesUrl: '/talk_14.pdf',
    slidesName: 'talk_14.pdf',
  },
  {
    id: 'talk-13',
    number: '13',
    title: 'The Mathematics of Opinions: How Ideas Spread',
    speaker: 'Aneesh Diwanji',
    affiliation: 'Applied Mathematics & Network Theory',
    date: '2025-10-30',
    category: 'Interdisciplinary',
    tags: ['Agent-Based Models', 'Network Diffusion', 'Social Dynamics', 'Percolation'],
    abstract:
      'How do simple interaction rules on a graph lead to consensus or polarization? We use tools from statistical physics and network theory to study voter models and bounded-confidence opinion dynamics.',
    poster: '/aneesh.png',
    slidesUrl: '/slides.pdf',
    slidesName: 'slides.pdf',
  },
  {
    id: 'talk-14',
    number: '14',
    title: 'Some Biology: Emergence in Living Systems',
    speaker: 'Pratham Shah',
    affiliation: 'Biological Sciences, 2022 Batch',
    date: '2025-11-14',
    category: 'Biology',
    tags: ['Systems Biology', 'Morphogenesis', 'Pattern Formation', 'Evolution'],
    abstract:
      'How do cells and molecules organize themselves into complex tissues without a central blueprint? We discuss feedback loops, non-equilibrium processes, and Turing reaction-diffusion patterns in biology.',
    poster: '/pic',
    slidesUrl: '/Open_board.pdf',
    slidesName: 'Open_board.pdf',
  },
];

// =========================================================
// 5. TEAM & SPEAKERS DIRECTORY
// =========================================================
const TEAM_MEMBERS = [
  {
    name: 'Samriddha Ganguly',
    role: 'Coordinator',
    batch: 'Physics Major | 2022 Batch',
    bio: 'Interested in condensed matter physics, superconductivity, and quantum transport. Co-started OpenBoard to host informal student talks.',
    email: 'samriddha22@iiserb.ac.in',
    avatar: '/sam.png',
    photos: ['/sam1.jpeg', '/sam2.jpeg', '/sam3.jpeg'],
    talkId: 'talk-9',
    isCoordinator: true,
  },
  {
    name: 'Adeetya Choubey',
    role: 'Coordinator',
    batch: 'Mathematics Major | 2022 Batch',
    bio: 'Interested in combinatorics, probability, and algebra. Co-organizes the weekly sessions and speaker schedule.',
    email: 'adeety22@iiserb.ac.in',
    avatar: '/ab.png',
    photos: ['/adixit.png'],
    talkId: 'talk-1',
    isCoordinator: true,
  },
  {
    name: 'Sidharth Raman',
    role: 'Speaker',
    batch: 'Physics & Dynamical Systems',
    bio: 'Works on nonlinear dynamics, chaos, and strange attractors.',
    avatar: '/raman.png',
    photos: ['/ram1.jpeg', '/ram2.jpeg', '/ram3.jpeg'],
    talkId: 'talk-2',
  },
  {
    name: 'Aryan Gupta',
    role: 'Speaker',
    batch: 'Chemical Sciences & Computation',
    bio: 'Works on stochastic simulations and chemical kinetics.',
    avatar: '/aryan.png',
    photos: ['/aryan1.jpeg', '/aryan2.jpeg', '/aryan3.jpeg'],
    talkId: 'talk-3',
  },
  {
    name: 'Harsh Tandon',
    role: 'Speaker',
    batch: 'Pure Mathematics',
    bio: 'Interested in real analysis, function spaces, and topology.',
    avatar: '/harsh.png',
    photos: ['/hrh1.jpeg', '/hrh2.jpeg', '/hrh3.jpeg'],
    talkId: 'talk-4',
  },
  {
    name: 'Manas Nandan',
    role: 'Speaker',
    batch: 'Economics & Game Theory',
    bio: 'Studies auction design, incentives, and game theory.',
    avatar: '/manaso.png',
    photos: ['/mn1.jpeg', '/mn2.jpeg', '/mn3.jpeg'],
    talkId: 'talk-5',
  },
  {
    name: 'Dev Krishna',
    role: 'Speaker',
    batch: 'Geometry & Topology',
    bio: 'Interested in hyperbolic geometry and geometric group theory.',
    avatar: '/devp.png',
    photos: ['/dev.png'],
    talkId: 'talk-6',
  },
  {
    name: 'Deo Ishaan Prashant',
    role: 'Speaker',
    batch: 'Physics & Mathematics',
    bio: 'Interested in graph theory, random walks, and statistical physics.',
    avatar: '/deo.png',
    photos: ['/ish1.jpeg', '/ish2.jpeg', '/ish3.jpeg'],
    talkId: 'talk-8',
  },
  {
    name: 'Raghav Kumawat',
    role: 'Speaker',
    batch: 'Cosmology & Astrophysics',
    bio: 'Studies general relativity and spacetime topology.',
    avatar: '/raghav.png',
    photos: ['/r1.jpeg', '/r2.jpeg', '/r3.jpeg'],
    talkId: 'talk-10',
  },
  {
    name: 'Raj Soni',
    role: 'Speaker',
    batch: 'Applied Computing & Mathematics',
    bio: 'Works on numerical analysis, splines, and scientific computing.',
    avatar: '/raj.jpeg',
    photos: ['/rj1.jpeg', '/rj2.jpeg'],
    talkId: 'talk-7',
  },
  {
    name: 'Vedanshi Vaghela',
    role: 'Speaker',
    batch: 'Mathematics & Machine Learning',
    bio: 'Explores machine learning applications in mathematics.',
    avatar: '/vvml.png',
    photos: ['/vv1.jpeg', '/vv2.jpeg', '/vv3.jpeg'],
    talkId: 'talk-11',
  },
  {
    name: 'Aneesh Diwanji',
    role: 'Speaker',
    batch: 'Applied Mathematics',
    bio: 'Studies opinion dynamics and complex networks.',
    avatar: '/aneesh.png',
    photos: ['/diwan.png'],
    talkId: 'talk-13',
  },
];

// =========================================================
// 6. GALLERY DATA (ALL MEDIA FROM PUBLIC/)
// =========================================================
const GALLERY_ITEMS = [
  { src: '/photo1.jpeg', title: 'OpenBoard Session', caption: 'Board work and discussion during an evening talk', category: 'Talks' },
  { src: '/photo2.jpeg', title: 'Audience Q&A', caption: 'Students from different batches asking questions', category: 'Audience' },
  { src: '/photo3.jpeg', title: 'After the Talk', caption: 'Continuing calculations at the board after the session', category: 'Whiteboard' },
  { src: '/pic', title: 'Board Notes', caption: 'Equations from our first session in L-8', category: 'Whiteboard' },
  { src: '/sam1.jpeg', title: 'Samriddha on Entanglement', caption: 'Talk on topological phases and quantum matter', category: 'Talks' },
  { src: '/sam2.jpeg', title: 'Ground State Degeneracy', caption: 'Working through examples on the board', category: 'Talks' },
  { src: '/sam3.jpeg', title: 'Post-Talk Discussion', caption: 'Questions at the end of the session', category: 'Audience' },
  { src: '/aryan1.jpeg', title: 'Aryan on Stochastic Systems', caption: 'Introducing chemical master equations', category: 'Talks' },
  { src: '/aryan2.jpeg', title: 'Monte Carlo Trajectories', caption: 'Showing simulation results for small molecule counts', category: 'Talks' },
  { src: '/aryan3.jpeg', title: 'Discussion on Noise', caption: 'Answering questions on stochastic kinetics', category: 'Audience' },
  { src: '/hrh1.jpeg', title: 'Harsh on Limit Functions', caption: 'Examples of sequences of functions in real analysis', category: 'Talks' },
  { src: '/hrh2.jpeg', title: 'Uniform Convergence', caption: 'Comparing pointwise and uniform limits on the board', category: 'Whiteboard' },
  { src: '/hrh3.jpeg', title: 'Analysis Wrap-up', caption: 'Discussing counterexamples with the room', category: 'Talks' },
  { src: '/ish1.jpeg', title: 'Ishaan on Random Walks', caption: 'Connecting resistor networks to Markov chains', category: 'Talks' },
  { src: '/ish2.jpeg', title: 'Harmonic Functions on Graphs', caption: 'Writing out Kirchhoff laws and transition probabilities', category: 'Whiteboard' },
  { src: '/ish3.jpeg', title: 'Network Questions', caption: 'Working through a circuit example with the audience', category: 'Audience' },
  { src: '/mn1.jpeg', title: 'Manas on Mechanism Design', caption: 'Incentives and truthful reporting in game theory', category: 'Talks' },
  { src: '/mn2.jpeg', title: 'Payoff Matrix', caption: 'Walking through the Revelation Principle', category: 'Whiteboard' },
  { src: '/mn3.jpeg', title: 'Vickrey Auction Demo', caption: 'Running a quick second-price auction in the room', category: 'Audience' },
  { src: '/r1.jpeg', title: 'Raghav on Spacetimes', caption: 'Thurston geometries and cosmological models', category: 'Talks' },
  { src: '/r2.jpeg', title: 'Metric Components', caption: 'Looking beyond standard homogeneous metrics', category: 'Whiteboard' },
  { src: '/r3.jpeg', title: 'Cosmology Q&A', caption: 'Questions on spatial curvature and topology', category: 'Audience' },
  { src: '/rj1.jpeg', title: 'Raj on Interpolation', caption: 'Polynomial fits and the Runge phenomenon', category: 'Talks' },
  { src: '/rj2.jpeg', title: 'Cubic Splines', caption: 'Comparing piecewise splines with high-degree polynomials', category: 'Whiteboard' },
  { src: '/ram1.jpeg', title: 'Sidharth on Chaos', caption: 'Phase space trajectories and the Lorenz system', category: 'Talks' },
  { src: '/ram2.jpeg', title: 'Fractal Sets', caption: 'Iterated maps and self-similarity on the board', category: 'Whiteboard' },
  { src: '/ram3.jpeg', title: 'Dynamics Discussion', caption: 'Talking about Lyapunov exponents after the lecture', category: 'Audience' },
  { src: '/vv1.jpeg', title: 'Vedanshi on ML & Math', caption: 'How neural networks assist in mathematical conjectures', category: 'Talks' },
  { src: '/vv2.jpeg', title: 'Graph Representations', caption: 'Encoding mathematical structures for neural nets', category: 'Whiteboard' },
  { src: '/vv3.jpeg', title: 'ML Q&A', caption: 'Discussing pattern recognition vs formal proof', category: 'Audience' },
];

// =========================================================
// 7. REUSABLE TERMINAL WINDOW CHROME
// =========================================================
const TerminalWindow = ({ title, rightLabel, isDark, cardSurface, mutedText, accentText, children, className = '' }) => (
  <div
    data-pet-card="true"
    className={cx(
      'rounded-lg border overflow-hidden transition-all duration-300',
      cardSurface,
      isDark ? 'hover:border-[#00ff66]/65' : 'hover:border-[#0d6e45]/65',
      className
    )}
  >
    <div
      className={cx(
        'px-4 py-2.5 flex items-center justify-between border-b select-none text-[11px]',
        isDark ? 'bg-[#0a1710] border-[#193827]' : 'bg-[#e6efe8] border-[#bdd1c3]'
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className={cx('font-bold flex-shrink-0', accentText)}>[●]</span>
        <span className={cx('truncate', mutedText)}>{title}</span>
      </div>
      {rightLabel && <span className={cx('flex-shrink-0 ml-2 hidden sm:inline', mutedText)}>{rightLabel}</span>}
    </div>
    {children}
  </div>
);

// =========================================================
// 8. MAIN APPLICATION COMPONENT
// =========================================================
export default function App() {
  const OPENBOARD_EMAIL = 'openboardinitiative@gmail.com';

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('openboard_theme') || 'dark';
    return 'dark';
  });

  const [activeTab, setActiveTab] = useState('home');

  const [isMuted, setIsMuted] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('openboard_muted') === 'true';
    return false;
  });

  const { playClick, playSuccess, playBookmark } = useSoundEffects(isMuted);

  const [petSignal, setPetSignal] = useState(0);
  const [isHoveringPetBadge, setIsHoveringPetBadge] = useState(false);

  const [lockedSpeciesKey, setLockedSpeciesKey] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('openboard_locked_pet') || null;
    return null;
  });

  // Home interactive terminal tab
  const [homeTermTab, setHomeTermTab] = useState('session.py');

  // About interactive module tab
  const [aboutModule, setAboutModule] = useState('what_we_do');

  // Archive search, filter, sort
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [showOnlyBookmarked, setShowOnlyBookmarked] = useState(false);

  const [bookmarkedIds, setBookmarkedIds] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('openboard_bookmarks');
        return saved ? JSON.parse(saved) : ['talk-9', 'talk-1'];
      } catch (e) {
        return ['talk-9', 'talk-1'];
      }
    }
    return ['talk-9', 'talk-1'];
  });

  // Gallery rotating blur carousel state
  const [galleryCategory, setGalleryCategory] = useState('All');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const touchStartXRef = useRef(null);

  // Events interactive RSVP state
  const [rsvpIds, setRsvpIds] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('openboard_rsvps');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Live IST clock for Events terminal
  const [istClock, setIstClock] = useState('');
  useEffect(() => {
    const updateClock = () => {
      try {
        setIstClock(
          new Date().toLocaleTimeString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }) + ' IST'
        );
      } catch (e) {}
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Modals state
  const [activeModalTalk, setActiveModalTalk] = useState(null);
  const [activeLightboxImg, setActiveLightboxImg] = useState(null);

  // Talk proposal form state
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    batchOrAffiliation: '',
    title: '',
    department: 'Physics',
    abstract: '',
    prerequisites: 'Basic undergraduate math',
    preferredDate: '',
    tags: 'Physics, Math',
  });
  const [formStatus, setFormStatus] = useState('idle');
  const [lastSerialNumber, setLastSerialNumber] = useState('');
  const [proposalDraft, setProposalDraft] = useState({ subject: '', body: '', mailtoUrl: '', gmailUrl: '' });
  const [copiedProposal, setCopiedProposal] = useState(false);

  // Suggestions form state
  const [suggestionState, setSuggestionState] = useState({
    name: '',
    email: '',
    affiliation: '',
    category: 'Topic / Speaker Suggestion',
    topic: '',
    details: '',
  });
  const [suggestionStatus, setSuggestionStatus] = useState('idle');
  const [lastSuggestionSerial, setLastSuggestionSerial] = useState('');
  const [suggestionDraft, setSuggestionDraft] = useState({ subject: '', body: '', mailtoUrl: '', gmailUrl: '' });
  const [copiedSuggestion, setCopiedSuggestion] = useState(false);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('openboard_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleCycleCursorPet = () => {
    setPetSignal((s) => s + 1);
    setLockedSpeciesKey((prev) => {
      let nextKey = null;
      if (!prev) {
        nextKey = MASCOT_KEYS[0];
      } else {
        const idx = MASCOT_KEYS.indexOf(prev);
        nextKey = idx === -1 || idx === MASCOT_KEYS.length - 1 ? null : MASCOT_KEYS[idx + 1];
      }
      if (typeof window !== 'undefined') {
        if (nextKey) localStorage.setItem('openboard_locked_pet', nextKey);
        else localStorage.removeItem('openboard_locked_pet');
      }
      return nextKey;
    });
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    localStorage.setItem('openboard_muted', String(next));
    if (!next) setTimeout(() => playClick(), 20);
  };

  const toggleTheme = () => {
    playClick();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavClick = (tab) => {
    playClick();
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (talkId, e) => {
    if (e) e.stopPropagation();
    playBookmark();
    setBookmarkedIds((prev) => {
      const updated = prev.includes(talkId) ? prev.filter((id) => id !== talkId) : [...prev, talkId];
      localStorage.setItem('openboard_bookmarks', JSON.stringify(updated));
      return updated;
    });
  };

  const handleToggleRsvp = (evtId) => {
    playSuccess();
    setRsvpIds((prev) => {
      const updated = prev.includes(evtId) ? prev.filter((id) => id !== evtId) : [...prev, evtId];
      localStorage.setItem('openboard_rsvps', JSON.stringify(updated));
      return updated;
    });
  };

  // Filtered & sorted talks
  const categoriesList = ['All', 'Physics', 'Mathematics', 'Computer Science', 'Chemistry', 'Biology', 'Interdisciplinary'];

  const filteredTalks = useMemo(() => {
    const list = TALKS_DATA.filter((talk) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        talk.title.toLowerCase().includes(q) ||
        talk.speaker.toLowerCase().includes(q) ||
        talk.abstract.toLowerCase().includes(q) ||
        talk.tags.some((tag) => tag.toLowerCase().includes(q));
      const matchesCat = selectedCategory === 'All' || talk.category === selectedCategory;
      const matchesBookmark = !showOnlyBookmarked || bookmarkedIds.includes(talk.id);
      return matchesSearch && matchesCat && matchesBookmark;
    });
    return sortOrder === 'newest' ? [...list].reverse() : list;
  }, [searchQuery, selectedCategory, showOnlyBookmarked, bookmarkedIds, sortOrder]);

  // Filtered gallery items for rotating carousel
  const galleryCategories = ['All', 'Talks', 'Whiteboard', 'Audience'];
  const filteredGallery = useMemo(() => {
    if (galleryCategory === 'All') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.category === galleryCategory);
  }, [galleryCategory]);

  // Reset carousel index when filter changes
  useEffect(() => {
    setCarouselIndex(0);
  }, [galleryCategory]);

  // Auto-rotate gallery carousel
  useEffect(() => {
    if (activeTab !== 'gallery' || !isAutoRotating || activeLightboxImg || filteredGallery.length <= 1) return;
    const interval = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % filteredGallery.length);
    }, 4200);
    return () => clearInterval(interval);
  }, [activeTab, isAutoRotating, activeLightboxImg, filteredGallery.length]);

  const stepCarousel = useCallback(
    (delta) => {
      playClick();
      setCarouselIndex((prev) => (prev + delta + filteredGallery.length) % filteredGallery.length);
    },
    [filteredGallery.length, playClick]
  );

  // Keyboard shortcuts for Gallery Carousel & Modals
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        setActiveModalTalk(null);
        setActiveLightboxImg(null);
      } else if (activeTab === 'gallery' && !activeLightboxImg && !activeModalTalk) {
        if (e.key === 'ArrowRight') stepCarousel(1);
        if (e.key === 'ArrowLeft') stepCarousel(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, activeLightboxImg, activeModalTalk, stepCarousel]);

  const generateSerialNumber = (prefix = 'OB') => {
    let seq = 101;
    try {
      const storageKey = prefix === 'OB-SUG' ? 'openboard_sug_counter' : 'openboard_seq_counter';
      const current = parseInt(localStorage.getItem(storageKey) || '100', 10);
      seq = current + 1;
      localStorage.setItem(storageKey, String(seq));
    } catch (e) {}
    const now = new Date();
    const mmdd = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const rand = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${now.getFullYear()}-${mmdd}-${seq}-${rand}`;
  };

  const createEmailLinks = (to, subject, body) => {
    const encodedSubj = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    return {
      mailtoUrl: `mailto:${to}?subject=${encodedSubj}&body=${encodedBody}`,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodedSubj}&body=${encodedBody}`,
    };
  };

  const handleSubmitProposal = (e) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.title.trim() || !formState.abstract.trim()) {
      alert('Please fill out all required fields (Speaker Name, Email, Talk Title, and Abstract).');
      return;
    }

    playSuccess();
    const serialNumber = generateSerialNumber('OB');
    setLastSerialNumber(serialNumber);
    const submittedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const subject = `[Submission #${serialNumber}] OpenBoard Talk Proposal: ${formState.title.trim()}`;
    const body = [
      `Hi OpenBoard team,`,
      ``,
      `I would like to propose a talk for an upcoming OpenBoard session. Here are the details:`,
      ``,
      `==================================================`,
      `OPENBOARD TALK PROPOSAL`,
      `==================================================`,
      `* Tag                : [Submission]`,
      `* Serial Number      : #${serialNumber}`,
      `* Date Drafted (IST) : ${submittedAt}`,
      ``,
      `--- SPEAKER DETAILS ---`,
      `* Name               : ${formState.name.trim()}`,
      `* Email              : ${formState.email.trim()}`,
      `* Batch / Affiliation: ${formState.batchOrAffiliation.trim() || 'IISER Bhopal'}`,
      `* Department / Field : ${formState.department}`,
      ``,
      `--- TALK DETAILS ---`,
      `* Talk Title         : ${formState.title.trim()}`,
      `* Preferred Date     : ${formState.preferredDate || 'Flexible'}`,
      `* Background Needed  : ${formState.prerequisites.trim() || 'None'}`,
      `* Topic Tags         : ${formState.tags.trim() || 'General'}`,
      ``,
      `--- ABSTRACT ---`,
      `${formState.abstract.trim()}`,
      `==================================================`,
      ``,
      `Thanks,`,
      `${formState.name.trim()}`,
      `${formState.email.trim()}`,
    ].join('\n');

    const { mailtoUrl, gmailUrl } = createEmailLinks(OPENBOARD_EMAIL, subject, body);
    setProposalDraft({ subject, body, mailtoUrl, gmailUrl });
    setFormStatus('drafted');
    window.location.href = mailtoUrl;
  };

  const handleSubmitSuggestion = (e) => {
    e.preventDefault();
    if (!suggestionState.name.trim() || !suggestionState.email.trim() || !suggestionState.topic.trim() || !suggestionState.details.trim()) {
      alert('Please fill out all required fields (Your Name, Email, Subject/Topic, and Details).');
      return;
    }

    playSuccess();
    const suggestionSerial = generateSerialNumber('OB-SUG');
    setLastSuggestionSerial(suggestionSerial);
    const submittedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const subject = `[Suggestion #${suggestionSerial}] OpenBoard (${suggestionState.category}): ${suggestionState.topic.trim()}`;
    const body = [
      `Hi OpenBoard team,`,
      ``,
      `Here is a suggestion / note for OpenBoard:`,
      ``,
      `==================================================`,
      `OPENBOARD SUGGESTION & FEEDBACK`,
      `==================================================`,
      `* Tag                : [Suggestion]`,
      `* Reference ID       : #${suggestionSerial}`,
      `* Category           : ${suggestionState.category}`,
      `* Date Drafted (IST) : ${submittedAt}`,
      ``,
      `--- SENDER DETAILS ---`,
      `* Name               : ${suggestionState.name.trim()}`,
      `* Email              : ${suggestionState.email.trim()}`,
      `* Batch / Affiliation: ${suggestionState.affiliation.trim() || 'IISER Bhopal'}`,
      ``,
      `--- TOPIC ---`,
      `* Subject            : ${suggestionState.topic.trim()}`,
      ``,
      `--- MESSAGE ---`,
      `${suggestionState.details.trim()}`,
      `==================================================`,
      ``,
      `Thanks,`,
      `${suggestionState.name.trim()}`,
      `${suggestionState.email.trim()}`,
    ].join('\n');

    const { mailtoUrl, gmailUrl } = createEmailLinks(OPENBOARD_EMAIL, subject, body);
    setSuggestionDraft({ subject, body, mailtoUrl, gmailUrl });
    setSuggestionStatus('drafted');
    window.location.href = mailtoUrl;
  };

  const handleCopyText = (text, setCopiedFlag) => {
    playClick();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2500);
    }
  };

  // Navigate prev/next inside Talk Modal
  const stepModalTalk = (delta) => {
    if (!activeModalTalk) return;
    playClick();
    const idx = TALKS_DATA.findIndex((t) => t.id === activeModalTalk.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + TALKS_DATA.length) % TALKS_DATA.length;
    setActiveModalTalk(TALKS_DATA[nextIdx]);
  };

  const isDark = theme === 'dark';

  // Palette Tokens
  const accentText = isDark ? 'text-[#00ff66]' : 'text-[#0d6e45]';
  const keywordText = isDark ? 'text-[#fbbf24]' : 'text-[#b45309]';
  const cyanText = isDark ? 'text-[#22d3ee]' : 'text-[#0e7490]';
  const mutedText = isDark ? 'text-[#7b9a87]' : 'text-[#4c6355]';
  const bodyText = isDark ? 'text-[#c9e3d3]' : 'text-[#24382c]';

  const cardSurface = isDark
    ? 'terminal-panel bg-[#07100b]/88 border-[#193827] shadow-[0_10px_32px_rgba(0,0,0,0.65)] backdrop-blur-md'
    : 'terminal-panel bg-[#fafcf8]/92 border-[#bdd1c3] shadow-[0_8px_24px_rgba(13,43,27,0.06)] backdrop-blur-md';

  const inputSurface = isDark
    ? 'bg-[#040906]/95 border-[#1e402d] text-[#e6f7ec] placeholder-[#4f725d] focus:border-[#00ff66] focus:shadow-[0_0_0_2px_rgba(0,255,102,0.16)]'
    : 'bg-[#edf2ec]/90 border-[#b2c7b8] text-[#102218] placeholder-[#607a6a] focus:bg-[#ffffff] focus:border-[#0d6e45] focus:shadow-[0_0_0_2px_rgba(13,110,69,0.14)]';

  const primaryBtn = isDark
    ? 'shimmer-sweep bg-[#00ff66]/10 border border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66] hover:text-[#040806] shadow-[0_0_16px_rgba(0,255,102,0.14)] hover:shadow-[0_0_24px_rgba(0,255,102,0.38)] active:scale-[0.98]'
    : 'shimmer-sweep bg-[#0d6e45]/10 border border-[#0d6e45] text-[#0d6e45] hover:bg-[#0d6e45] hover:text-[#f2f5f0] shadow-sm hover:shadow-md active:scale-[0.98]';

  const secondaryBtn = isDark
    ? 'shimmer-sweep bg-[#fbbf24]/10 border border-[#fbbf24] text-[#fbbf24] hover:bg-[#fbbf24] hover:text-[#040806] shadow-[0_0_14px_rgba(251,191,36,0.12)] active:scale-[0.98]'
    : 'shimmer-sweep bg-[#b45309]/10 border border-[#b45309] text-[#b45309] hover:bg-[#b45309] hover:text-[#fafcf8] shadow-sm active:scale-[0.98]';

  const neutralBtn = isDark
    ? 'shimmer-sweep bg-[#0e1d15]/85 border border-[#244c36] text-[#a7c9b5] hover:border-[#00ff66] hover:text-[#00ff66] active:scale-[0.98]'
    : 'shimmer-sweep bg-[#e6eee7]/85 border border-[#aec4b5] text-[#284233] hover:border-[#0d6e45] hover:text-[#0d6e45] active:scale-[0.98]';

  const effectiveSpeciesKey = lockedSpeciesKey || activeTab;
  const currentSpeciesName = (MASCOT_SPECIES[effectiveSpeciesKey] || MASCOT_SPECIES.home).species;

  // Carousel circular offset helper
  const getCarouselOffset = (index, active, total) => {
    let diff = index - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div
      className={cx(
        'min-h-screen relative overflow-x-hidden transition-colors duration-500 py-font-uniform',
        isDark
          ? 'text-[#e6f7ec] selection:bg-[#00ff66]/25 selection:text-[#00ff66]'
          : 'text-[#102218] selection:bg-[#0d6e45]/20 selection:text-[#0d6e45]'
      )}
    >
      {/* Solid Base Backdrop */}
      <div
        className={cx(
          'fixed inset-0 -z-20 transition-colors duration-500',
          isDark ? 'bg-[#040806]' : 'bg-[#f2f5f0]'
        )}
      />

      {/* Uniform Python Font, Smooth View Transitions, Scanlines, Shimmer */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap');

        .py-font-uniform,
        .py-font-uniform * {
          font-family: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', monospace !important;
        }

        @media (min-width: 640px) and (pointer: fine) {
          html, body, a, button, input, select, textarea, label, [role="button"] {
            cursor: none !important;
          }
        }

        @keyframes pageFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .view-enter {
          animation: pageFadeIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes blinkCursor {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .blinking-cursor {
          animation: blinkCursor 1s step-start infinite;
        }

        @keyframes petIdleBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        .pet-idle-float {
          animation: petIdleBob 2.2s ease-in-out infinite;
        }

        @keyframes crtRoll {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        .crt-scanbar {
          animation: crtRoll 11s linear infinite;
        }

        .shimmer-sweep, .terminal-panel {
          position: relative;
          overflow: hidden;
        }
        .shimmer-sweep::after {
          content: '';
          position: absolute;
          top: -50%;
          left: -130%;
          width: 60%;
          height: 200%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.16), transparent);
          transform: skewX(-24deg);
          transition: left 0.6s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .shimmer-sweep:hover::after {
          left: 165%;
        }

        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Subtle CRT Scanline Mesh + Phosphor Refresh Sweep */}
      <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden">
        <div
          className={cx('absolute inset-0', isDark ? 'opacity-[0.14]' : 'opacity-[0.045]')}
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.4) 0px, rgba(0,0,0,0.4) 1px, transparent 1px, transparent 3px)',
          }}
        />
        <div
          className={cx(
            'crt-scanbar w-full h-24 bg-gradient-to-b from-transparent to-transparent',
            isDark ? 'via-[#00ff66]/[0.03]' : 'via-[#0d6e45]/[0.025]'
          )}
        />
      </div>

      {/* Responsive ASCII Field + 3D Wireframe Background */}
      <BackgroundAnimation theme={theme} />

      {/* Pixel Animal Cursor Companion (Desktop) */}
      <PixelCompanion
        activeTab={activeTab}
        lockedSpeciesKey={lockedSpeciesKey}
        theme={theme}
        onPetSound={playBookmark}
        petSignal={petSignal}
      />

      {/* ========================================================= */}
      {/* FLOATING TERMINAL NAVIGATION BAR                          */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 py-2.5 sm:py-3 transition-all">
        <div
          className={cx(
            'max-w-7xl mx-auto rounded-lg px-3 sm:px-5 py-2 flex items-center justify-between border backdrop-blur-xl transition-all duration-300',
            isDark
              ? 'bg-[#060d09]/92 border-[#1a3a28] shadow-[0_8px_28px_rgba(0,0,0,0.7)]'
              : 'bg-[#fafcf8]/94 border-[#b8ccb9] shadow-[0_4px_18px_rgba(13,43,27,0.06)]'
          )}
        >
          {/* Brand Logo */}
          <div onClick={() => handleNavClick('home')} className="flex items-center gap-2 cursor-pointer group">
            <div
              className={cx(
                'w-8 h-8 rounded border flex items-center justify-center transition-all text-xs font-bold',
                isDark
                  ? 'bg-[#00ff66]/10 border-[#00ff66] text-[#00ff66] group-hover:bg-[#00ff66] group-hover:text-[#040806]'
                  : 'bg-[#0d6e45]/10 border-[#0d6e45] text-[#0d6e45] group-hover:bg-[#0d6e45] group-hover:text-[#fafcf8]'
              )}
            >
              &gt;_
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-0.5 leading-none">
                <span className={cx('font-extrabold text-sm sm:text-base tracking-tight', keywordText)}>open_</span>
                <span className={cx('font-extrabold text-sm sm:text-base tracking-tight', accentText)}>board</span>
                <span className={cx('text-xs ml-0.5 blinking-cursor', accentText)}>_</span>
              </div>
              <span className={cx('text-[9px] tracking-widest uppercase mt-0.5 hidden sm:inline', mutedText)}>
                ~/iiserb/student_talks
              </span>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 text-[11px]">
            {[
              { id: 'home', label: '00:HOME' },
              { id: 'about', label: '01:ABOUT' },
              { id: 'archive', label: '02:ARCHIVE' },
              { id: 'gallery', label: '03:GALLERY' },
              { id: 'events', label: '04:EVENTS' },
              { id: 'submit', label: '05:PROPOSE' },
              { id: 'contact', label: '06:CONTACT' },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleNavClick(tab.id)}
                  className={cx(
                    'px-2.5 py-1.5 rounded tracking-wider transition-all duration-200 border',
                    isActive
                      ? primaryBtn + ' font-bold'
                      : isDark
                      ? 'border-transparent text-[#85a692] hover:border-[#00ff66]/50 hover:bg-[#00ff66]/8 hover:text-[#00ff66]'
                      : 'border-transparent text-[#466151] hover:border-[#0d6e45]/50 hover:bg-[#0d6e45]/8 hover:text-[#0d6e45]'
                  )}
                >
                  [{tab.label}]
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCycleCursorPet}
              onMouseEnter={() => setIsHoveringPetBadge(true)}
              onMouseLeave={() => setIsHoveringPetBadge(false)}
              title="Hover to see species, click to cycle and lock your favorite animal across all tabs"
              className={cx(
                'hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[10px] transition-all font-bold',
                primaryBtn
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />
              <span>
                {isHoveringPetBadge
                  ? `PET: ${currentSpeciesName} (${lockedSpeciesKey ? 'LOCKED' : 'AUTO'})`
                  : 'CURSOR_PET'}
              </span>
            </button>

            <button
              onClick={toggleMute}
              title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              className={cx('px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-[11px] transition-all font-bold', neutralBtn)}
            >
              {isMuted ? 'SFX:OFF' : 'SFX:ON'}
            </button>

            <button
              onClick={toggleTheme}
              title="Switch theme"
              className={cx('px-2 sm:px-2.5 py-1.5 rounded text-[10px] sm:text-[11px] font-bold transition-all', secondaryBtn)}
            >
              {isDark ? 'LIGHT' : 'DARK'}
            </button>

            <button
              onClick={() => {
                playClick();
                setIsMobileMenuOpen(!isMobileMenuOpen);
              }}
              aria-label="Toggle navigation menu"
              className={cx('lg:hidden px-2.5 py-1.5 rounded text-xs font-bold transition-all', neutralBtn)}
            >
              {isMobileMenuOpen ? '[X]' : '[=]'}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isMobileMenuOpen && (
          <div
            className={cx(
              'lg:hidden mt-2 p-3 rounded-lg border backdrop-blur-2xl shadow-2xl grid grid-cols-2 gap-1.5 text-xs',
              isDark ? 'bg-[#07100b]/96 border-[#193827]' : 'bg-[#fafcf8]/96 border-[#bdd1c3]'
            )}
          >
            {[
              { id: 'home', label: '00 HOME' },
              { id: 'about', label: '01 ABOUT' },
              { id: 'archive', label: '02 ARCHIVE' },
              { id: 'gallery', label: '03 GALLERY' },
              { id: 'events', label: '04 EVENTS' },
              { id: 'submit', label: '05 PROPOSE' },
              { id: 'contact', label: '06 CONTACT' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleNavClick(tab.id)}
                className={cx(
                  'px-3 py-2.5 rounded text-left tracking-wider transition-all',
                  activeTab === tab.id ? primaryBtn + ' font-bold' : neutralBtn
                )}
              >
                &gt; {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* ========================================================= */}
      {/* MAIN CONTENT CONTAINER                                    */}
      {/* ========================================================= */}
      <main key={activeTab} className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-9 view-enter">
        {/* ----------------------------------------------------- */}
        {/* VIEW 0: HOME                                          */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'home' && (
          <div className="space-y-12 sm:space-y-18">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              {/* Left Column: Interactive Multi-Tab Python Terminal */}
              <div className="lg:col-span-7">
                <TerminalWindow
                  title={`open_board/${homeTermTab}`}
                  rightLabel="Python 3.12 | Interactive"
                  isDark={isDark}
                  cardSurface={cardSurface}
                  mutedText={mutedText}
                  accentText={accentText}
                >
                  {/* Terminal File Switcher Bar */}
                  <div
                    className={cx(
                      'px-3 py-2 flex items-center gap-1.5 border-b overflow-x-auto no-scrollbar text-[11px]',
                      isDark ? 'bg-[#060d09] border-[#193827]' : 'bg-[#edf2ec] border-[#c5d7ca]'
                    )}
                  >
                    {['session.py', 'rules.py', 'stats.py'].map((file) => (
                      <button
                        key={file}
                        onClick={() => {
                          playClick();
                          setHomeTermTab(file);
                        }}
                        className={cx(
                          'px-2.5 py-1 rounded transition-all whitespace-nowrap font-bold',
                          homeTermTab === file ? primaryBtn : neutralBtn
                        )}
                      >
                        {file}
                      </button>
                    ))}
                  </div>

                  {/* Terminal Code Content */}
                  <div className="p-4 sm:p-6 text-xs sm:text-[13px] leading-relaxed overflow-x-auto min-h-[290px]">
                    {homeTermTab === 'session.py' && (
                      <div>
                        <p className={cx('mb-1.5', mutedText)}># Student-run weekly talks at IISER Bhopal</p>
                        <p className="mb-3">
                          <span className={cx('font-bold', keywordText)}>import</span>{' '}
                          <span className={cyanText}>physics, math, chemistry, biology, cs</span>
                        </p>
                        <p>
                          <span className={cx('font-bold', keywordText)}>class</span>{' '}
                          <span className={cx('font-bold', accentText)}>OpenBoard</span>:
                        </p>
                        <p className={cx('pl-4', isDark ? 'text-[#86efac]' : 'text-[#166534]')}>
                          """Weekly meetup where students share topics they are working on or reading about."""
                        </p>
                        <div className="pl-4 my-3">
                          <p>
                            <span className={cx('font-bold', keywordText)}>def</span>{' '}
                            <span className={cx('font-bold', accentText)}>next_session</span>(
                            <span className={cyanText}>self</span>):
                          </p>
                          <p className={cx('pl-4', bodyText)}>
                            topic = <span className={keywordText}>"Whatever you find interesting right now"</span>
                          </p>
                          <p className={cx('pl-4', bodyText)}>
                            format = <span className={keywordText}>"30-45 min board or slide talk + Q&amp;A"</span>
                          </p>
                          <p className={cx('pl-4', bodyText)}>
                            venue = <span className={keywordText}>"Room L-8, LHC, IISER Bhopal"</span>
                          </p>
                          <p className="pl-4 font-bold mt-1">
                            <span className={keywordText}>return</span> <span className={accentText}>True</span>
                          </p>
                        </div>
                        <div className={cx('mt-3 pt-3 border-t', isDark ? 'border-[#193827]' : 'border-[#c5d7ca]')}>
                          <p>
                            <span className={cx('font-bold', accentText)}>&gt;&gt;&gt;</span> OpenBoard().next_session()
                          </p>
                          <p className={cx('font-bold mt-1 flex items-center gap-1', accentText)}>
                            <span>True  # See you in L-8 at 6:00 PM</span>
                            <span className="blinking-cursor">█</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {homeTermTab === 'rules.py' && (
                      <div className="space-y-2">
                        <p className={mutedText}># Ground rules for every OpenBoard session</p>
                        <p>
                          <span className={cx('font-bold', keywordText)}>RULES</span> = {'{'}
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"prerequisites"</span>:{' '}
                          <span className={keywordText}>"Keep the first 10 minutes accessible to all batches"</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"interruptions"</span>:{' '}
                          <span className={keywordText}>"Encouraged whenever a step is unclear"</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"original_research"</span>:{' '}
                          <span className={accentText}>False</span>{' '}
                          <span className={mutedText}># Papers, theorems, and side projects welcome</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"slides_archived"</span>:{' '}
                          <span className={accentText}>True</span>,
                        </p>
                        <p>{'}'}</p>
                        <p className={cx('pt-2 font-bold', accentText)}>
                          &gt;&gt;&gt; assert RULES["slides_archived"] is True <span className="blinking-cursor">█</span>
                        </p>
                      </div>
                    )}

                    {homeTermTab === 'stats.py' && (
                      <div className="space-y-2">
                        <p className={mutedText}># Live repository telemetry</p>
                        <p>
                          <span className={cx('font-bold', keywordText)}>telemetry</span> = {'{'}
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"total_talks"</span>: <span className={accentText}>{TALKS_DATA.length}</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"gallery_frames"</span>: <span className={accentText}>{GALLERY_ITEMS.length}</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"bookmarked_by_you"</span>: <span className={accentText}>{bookmarkedIds.length}</span>,
                        </p>
                        <p className="pl-4">
                          <span className={cyanText}>"departments"</span>:{' '}
                          <span className={keywordText}>["Physics", "Math", "Chem", "Bio", "CS", "Econ"]</span>,
                        </p>
                        <p>{'}'}</p>
                        <p className={cx('pt-2 font-bold', accentText)}>
                          &gt;&gt;&gt; status: ONLINE | Room L-8 <span className="blinking-cursor">█</span>
                        </p>
                      </div>
                    )}
                  </div>
                </TerminalWindow>
              </div>

              {/* Right Column: Overview & Primary Actions */}
              <div className="lg:col-span-5 space-y-5 text-left">
                <div
                  className={cx(
                    'inline-flex items-center gap-2 px-3 py-1 rounded text-[11px] font-bold border',
                    isDark
                      ? 'bg-[#00ff66]/10 text-[#00ff66] border-[#00ff66]/60'
                      : 'bg-[#0d6e45]/10 text-[#0d6e45] border-[#0d6e45]/60'
                  )}
                >
                  <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                  <span>00 // STUDENT SEMINAR SERIES</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  <span className={keywordText}>open_</span>
                  <span className={accentText}>board</span>
                  <span className={cx('block text-base sm:text-xl font-medium mt-2', mutedText)}>
                    &gt; Student talks across departments.
                  </span>
                </h1>

                <p className={cx('text-xs sm:text-sm leading-relaxed', bodyText)}>
                  OpenBoard is an informal weekly talk series at IISER Bhopal. Students pick a paper, theorem,
                  simulation, or experiment they like and explain it from scratch so people from other majors can
                  follow along and ask questions.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    onClick={() => handleNavClick('archive')}
                    className={cx('px-4 sm:px-5 py-2.5 rounded text-xs font-bold tracking-wider hover:-translate-y-0.5 transition-all', primaryBtn)}
                  >
                    ./BROWSE_TALKS -&gt;
                  </button>

                  <button
                    onClick={() => handleNavClick('submit')}
                    className={cx('px-4 sm:px-5 py-2.5 rounded text-xs font-bold tracking-wider hover:-translate-y-0.5 transition-all', secondaryBtn)}
                  >
                    ./PROPOSE_TALK +
                  </button>
                </div>

                <div
                  className={cx(
                    'pt-4 border-t flex items-center gap-2.5 text-xs',
                    isDark ? 'border-[#193827] text-[#7b9a87]' : 'border-[#c5d7ca] text-[#4c6355]'
                  )}
                >
                  <span className={accentText}>#</span>
                  <span>Organized by Samriddha Ganguly &amp; Adeetya Choubey</span>
                </div>
              </div>
            </div>

            {/* Interactive 4-Column Metrics Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {[
                { number: '14', label: 'PAST_TALKS', doc: 'Open slides archive', target: 'archive' },
                { number: '30', label: 'PHOTOS', doc: 'Launch blur carousel', target: 'gallery' },
                { number: '06', label: 'DEPARTMENTS', doc: 'Meet the speakers', target: 'about' },
                { number: 'L-8', label: 'VENUE_ROOM', doc: 'Check upcoming slots', target: 'events' },
              ].map((m, idx) => (
                <button
                  key={idx}
                  data-pet-card="true"
                  onClick={() => handleNavClick(m.target)}
                  className={cx(
                    'shimmer-sweep p-4 sm:p-5 rounded-lg border text-left transition-all group cursor-pointer hover:-translate-y-0.5',
                    cardSurface,
                    isDark ? 'hover:border-[#00ff66]' : 'hover:border-[#0d6e45]'
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] mb-2">
                    <span className={mutedText}>[{String(idx + 1).padStart(2, '0')}]</span>
                    <span className={cx('group-hover:translate-x-0.5 transition-transform', accentText)}>-&gt;</span>
                  </div>
                  <div className={cx('text-2xl sm:text-3xl font-extrabold', accentText)}>{m.number}</div>
                  <div className="text-xs font-bold tracking-wider mt-1">{m.label}</div>
                  <div className={cx('text-[11px] mt-1', mutedText)}>{m.doc}</div>
                </button>
              ))}
            </div>

            {/* Featured Talk Spotlight */}
            <TerminalWindow
              title="featured_talk.py --id=09"
              rightLabel="2025-10-09 | Physics"
              isDark={isDark}
              cardSurface={cardSurface}
              mutedText={mutedText}
              accentText={accentText}
            >
              <div className="p-5 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8 items-center">
                <div
                  className={cx(
                    'relative w-full md:w-72 h-60 md:h-72 rounded overflow-hidden flex-shrink-0 border group',
                    isDark ? 'border-[#00ff66]/45' : 'border-[#0d6e45]/45'
                  )}
                >
                  <img
                    src="/sam.png"
                    alt="Featured Speaker Samriddha Ganguly"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.src = '/sam1.jpeg';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/85 text-[#00ff66] text-[11px] font-bold border border-[#00ff66]/50">
                    TALK #09
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-slate-200">
                    <span className="text-[#22d3ee]">Physics &amp; Topology</span>
                    <span>2025-10-09</span>
                  </div>
                </div>

                <div className="flex-1 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={cx('font-bold', keywordText)}>09 // CONDENSED MATTER &amp; TOPOLOGY</span>
                    <span className={mutedText}>|</span>
                    <span className={mutedText}>IISER Bhopal</span>
                  </div>

                  <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight">Everything Entangled All at Once</h3>
                  <p className={cx('text-xs font-bold', accentText)}>
                    speaker = "Samriddha Ganguly"  # Physics Major, 2022 Batch
                  </p>

                  <p className={cx('text-xs sm:text-sm leading-relaxed', bodyText)}>
                    Not all phases of matter can be explained by local symmetry breaking. This talk introduces
                    topological order and shows how long-range quantum entanglement organizes exotic ground states in
                    condensed matter systems.
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {['Quantum Matter', 'Entanglement Entropy', 'Topology', 'Quantum Information'].map((tg) => (
                      <span
                        key={tg}
                        className={cx(
                          'text-[11px] px-2 py-0.5 rounded border',
                          isDark
                            ? 'bg-[#0b1912] text-[#a7c9b5] border-[#1f422f]'
                            : 'bg-[#e6efe8] text-[#24382c] border-[#b8ccb9]'
                        )}
                      >
                        #{tg}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <a
                      href="/Everything__Entangled__All_At_Once.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={playClick}
                      className={cx('px-4 py-2 rounded text-xs font-bold transition-all', primaryBtn)}
                    >
                      [DOWNLOAD SLIDES.PDF]
                    </a>
                    <button
                      onClick={() => {
                        playClick();
                        setActiveModalTalk(TALKS_DATA[8]);
                      }}
                      className={cx('px-4 py-2 rounded text-xs font-bold transition-all', neutralBtn)}
                    >
                      [VIEW ABSTRACT]
                    </button>
                  </div>
                </div>
              </div>
            </TerminalWindow>

            {/* How Sessions Run */}
            <div className="space-y-5">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}># FORMAT</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">How Sessions Run</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {[
                  {
                    step: '01 // PICK A TOPIC',
                    title: 'Send Us an Idea',
                    desc: 'Anyone on campus can give a talk. You do not need original research; you can present a classic paper, a neat theorem, or a project you built.',
                  },
                  {
                    step: '02 // KEEP IT CLEAR',
                    title: 'Start From the Basics',
                    desc: 'Since the room has people from Physics, Math, Bio, Chem, and CS, speakers spend the first 10 minutes setting up the basic intuition before diving into details.',
                  },
                  {
                    step: '03 // CHALK & SLIDES',
                    title: 'Meet in Room L-8',
                    desc: 'Talks run for about 30 to 45 minutes in L-8 (LHC), followed by casual questions at the board. Slides and notes go up on the archive afterwards.',
                  },
                ].map((pillar, i) => (
                  <div
                    key={i}
                    data-pet-card="true"
                    onClick={playClick}
                    className={cx(
                      'shimmer-sweep p-5 sm:p-6 rounded-lg border transition-all hover:-translate-y-1 cursor-pointer',
                      cardSurface,
                      isDark ? 'hover:border-[#00ff66]' : 'hover:border-[#0d6e45]'
                    )}
                  >
                    <div className={cx('text-xs font-bold mb-2', keywordText)}>{pillar.step}</div>
                    <h3 className="text-base font-bold tracking-tight">{pillar.title}</h3>
                    <p className={cx('text-xs mt-2 leading-relaxed', bodyText)}>{pillar.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 1: ABOUT                                         */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'about' && (
          <div className="space-y-12">
            <div className="text-left max-w-3xl">
              <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>
                01 // ABOUT THE GROUP
              </span>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-1">
                About <span className={keywordText}>open_</span>
                <span className={accentText}>board</span>
              </h2>
              <p className={cx('mt-3 text-xs sm:text-sm leading-relaxed', bodyText)}>
                Started by students at IISER Bhopal in August 2025 as a regular evening meetup to talk about science
                and math outside of coursework.
              </p>
            </div>

            {/* Interactive About Terminal Module Switcher */}
            <TerminalWindow
              title={`open_board/about/${aboutModule}.py`}
              rightLabel="Interactive Doc"
              isDark={isDark}
              cardSurface={cardSurface}
              mutedText={mutedText}
              accentText={accentText}
            >
              <div
                className={cx(
                  'px-3 py-2 flex items-center gap-1.5 border-b overflow-x-auto no-scrollbar text-[11px]',
                  isDark ? 'bg-[#060d09] border-[#193827]' : 'bg-[#edf2ec] border-[#c5d7ca]'
                )}
              >
                {[
                  { id: 'what_we_do', label: 'what_we_do()' },
                  { id: 'how_to_join', label: 'how_to_join()' },
                  { id: 'venue_info', label: 'venue_info()' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      playClick();
                      setAboutModule(m.id);
                    }}
                    className={cx(
                      'px-3 py-1.5 rounded font-bold whitespace-nowrap transition-all',
                      aboutModule === m.id ? primaryBtn : neutralBtn
                    )}
                  >
                    def {m.label}
                  </button>
                ))}
              </div>

              <div className="p-5 sm:p-7 space-y-3 text-xs sm:text-sm leading-relaxed">
                {aboutModule === 'what_we_do' && (
                  <>
                    <div className={cx('font-bold', accentText)}>&gt; Peer-to-Peer Student Talks</div>
                    <p className={bodyText}>
                      Most of us spend our semesters inside our own department courses. OpenBoard is a place where you
                      can hear what friends in other majors are excited about, whether that is Erdos probability
                      proofs, Gillespie simulations in chemistry, game theory auctions, or quantum entanglement.
                    </p>
                  </>
                )}
                {aboutModule === 'how_to_join' && (
                  <>
                    <div className={cx('font-bold', keywordText)}>&gt; No Jargon Barriers</div>
                    <p className={bodyText}>
                      You do not need advanced background to attend a session. Speakers are encouraged to use the
                      blackboard, work through concrete examples, and welcome interruptions whenever a step is unclear.
                    </p>
                  </>
                )}
                {aboutModule === 'venue_info' && (
                  <>
                    <div className={cx('font-bold', cyanText)}>&gt; Room L-8, Lecture Hall Complex</div>
                    <p className={bodyText}>
                      We meet in Room L-8 (LHC) at IISER Bhopal, usually in the evening around 6:00 PM IST. Bring a
                      notebook, a friend from another batch, or an idea for a future talk.
                    </p>
                  </>
                )}
              </div>
            </TerminalWindow>

            {/* Coordinators */}
            <div className="space-y-5">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}># COORDINATORS</span>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">Organizers</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
                {TEAM_MEMBERS.filter((m) => m.isCoordinator).map((person, idx) => (
                  <div
                    key={idx}
                    data-pet-card="true"
                    className={cx(
                      'p-5 sm:p-6 rounded-lg border flex flex-col sm:flex-row items-center sm:items-start gap-5 transition-all group',
                      cardSurface,
                      isDark ? 'hover:border-[#00ff66]' : 'hover:border-[#0d6e45]'
                    )}
                  >
                    <div
                      className={cx(
                        'w-24 h-24 rounded overflow-hidden flex-shrink-0 border',
                        isDark ? 'border-[#00ff66]/50' : 'border-[#0d6e45]/50'
                      )}
                    >
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          e.target.src = person.photos[0] || '/photo1.jpeg';
                        }}
                      />
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <span
                        className={cx(
                          'text-[10px] font-bold px-2 py-0.5 rounded border',
                          isDark
                            ? 'bg-[#00ff66]/10 text-[#00ff66] border-[#00ff66]/60'
                            : 'bg-[#0d6e45]/10 text-[#0d6e45] border-[#0d6e45]/60'
                        )}
                      >
                        {person.role.toUpperCase()}
                      </span>
                      <h4 className="text-base font-bold mt-2">{person.name}</h4>
                      <p className={cx('text-xs mt-0.5', mutedText)}>{person.batch}</p>
                      <p className={cx('text-xs mt-2 leading-relaxed', bodyText)}>{person.bio}</p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                        <a
                          href={`mailto:${person.email}`}
                          className={cx('text-[11px] font-bold px-2.5 py-1 rounded transition-all', primaryBtn)}
                        >
                          mail://{person.email}
                        </a>
                        {person.talkId && (
                          <button
                            onClick={() => {
                              playClick();
                              const t = TALKS_DATA.find((x) => x.id === person.talkId);
                              if (t) setActiveModalTalk(t);
                            }}
                            className={cx('text-[11px] font-bold px-2.5 py-1 rounded transition-all', neutralBtn)}
                          >
                            [VIEW TALK]
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Past Speakers Directory */}
            <div className="space-y-5">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}># SPEAKERS</span>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
                  Past Speakers <span className={cx('text-xs font-normal', mutedText)}>(click any card to view talk)</span>
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {TEAM_MEMBERS.filter((m) => !m.isCoordinator).map((speaker, idx) => (
                  <button
                    key={idx}
                    data-pet-card="true"
                    onClick={() => {
                      playClick();
                      const talk = TALKS_DATA.find((t) => t.id === speaker.talkId);
                      if (talk) setActiveModalTalk(talk);
                    }}
                    className={cx(
                      'shimmer-sweep p-4 rounded-lg border flex flex-col items-center text-center transition-all cursor-pointer hover:-translate-y-1',
                      cardSurface,
                      isDark ? 'hover:border-[#00ff66]' : 'hover:border-[#0d6e45]'
                    )}
                  >
                    <div
                      className={cx(
                        'w-14 h-14 rounded overflow-hidden mb-2.5 border',
                        isDark ? 'border-[#00ff66]/45' : 'border-[#0d6e45]/45'
                      )}
                    >
                      <img
                        src={speaker.avatar}
                        alt={speaker.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = speaker.photos[0] || '/photo1.jpeg';
                        }}
                      />
                    </div>
                    <div className="font-bold text-xs">{speaker.name}</div>
                    <div className={cx('text-[10px] font-semibold mt-1', accentText)}>{speaker.batch}</div>
                    <span className={cx('text-[10px] mt-2', mutedText)}>[INSPECT TALK -&gt;]</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 2: ARCHIVE - TALKS REPOSITORY & SLIDES           */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'archive' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>02 // ARCHIVE</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">Past Talks &amp; Slides</h2>
                <p className={cx('text-xs sm:text-sm mt-1', mutedText)}>
                  All 14 talks with downloadable slides (PDF/PPTX) and abstracts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    playClick();
                    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
                  }}
                  className={cx('px-3 py-2 rounded text-xs font-bold transition-all', neutralBtn)}
                >
                  SORT: {sortOrder === 'newest' ? 'NEWEST' : 'OLDEST'}
                </button>

                <button
                  onClick={() => {
                    playClick();
                    setShowOnlyBookmarked(!showOnlyBookmarked);
                  }}
                  className={cx(
                    'px-3 py-2 rounded text-xs font-bold transition-all flex items-center gap-2',
                    showOnlyBookmarked ? secondaryBtn : neutralBtn
                  )}
                >
                  <span>{showOnlyBookmarked ? '[*] SAVED' : '[ ] SAVED'}</span>
                  <span className="px-1.5 rounded text-[10px] border border-current">{bookmarkedIds.length}</span>
                </button>
              </div>
            </div>

            {/* Terminal Search & Filter Bar */}
            <TerminalWindow
              title={`archive_query.py --matches=${filteredTalks.length}`}
              rightLabel="Instant Filter"
              isDark={isDark}
              cardSurface={cardSurface}
              mutedText={mutedText}
              accentText={accentText}
            >
              <div className="p-4 space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="grep talks, speakers, or topics (e.g. 'Entanglement', 'Chaos', 'Analysis')..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={cx('w-full px-4 py-2.5 pl-9 rounded text-xs sm:text-sm border outline-none transition-all', inputSurface)}
                  />
                  <span className={cx('absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold', accentText)}>
                    &gt;
                  </span>
                  {searchQuery && (
                    <button
                      onClick={() => {
                        playClick();
                        setSearchQuery('');
                      }}
                      className={cx('absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded text-[10px] font-bold', neutralBtn)}
                    >
                      CLEAR
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {categoriesList.map((category) => (
                    <button
                      key={category}
                      onClick={() => {
                        playClick();
                        setSelectedCategory(category);
                      }}
                      className={cx(
                        'px-3 py-1.5 rounded text-[11px] font-bold whitespace-nowrap transition-all',
                        selectedCategory === category ? primaryBtn : neutralBtn
                      )}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>
            </TerminalWindow>

            {/* Talk Cards Grid */}
            {filteredTalks.length === 0 ? (
              <div className={cx('p-8 rounded-lg border text-center text-xs space-y-3', cardSurface)}>
                <p className={accentText}>&gt; 0 results found for current filter.</p>
                <button
                  onClick={() => {
                    playClick();
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setShowOnlyBookmarked(false);
                  }}
                  className={cx('px-4 py-2 rounded font-bold', primaryBtn)}
                >
                  [RESET FILTERS]
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTalks.map((talk) => {
                  const isBookmarked = bookmarkedIds.includes(talk.id);
                  return (
                    <div
                      key={talk.id}
                      data-pet-card="true"
                      onClick={() => {
                        playClick();
                        setActiveModalTalk(talk);
                      }}
                      className={cx(
                        'group rounded-lg border p-4 sm:p-5 flex flex-col justify-between transition-all duration-300 cursor-pointer hover:-translate-y-1 relative',
                        cardSurface,
                        isDark
                          ? 'hover:border-[#00ff66] hover:shadow-[0_0_24px_rgba(0,255,102,0.14)]'
                          : 'hover:border-[#0d6e45] hover:shadow-lg'
                      )}
                    >
                      <div
                        className={cx(
                          'relative w-full h-44 rounded overflow-hidden mb-4 border',
                          isDark ? 'bg-[#040806] border-[#193827]' : 'bg-[#102218] border-[#b8ccb9]'
                        )}
                      >
                        <img
                          src={talk.poster}
                          alt={talk.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            e.target.src = '/photo1.jpeg';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-black/85 text-[#00ff66] border border-[#00ff66]/50">
                          #{talk.number}
                        </div>

                        <button
                          onClick={(e) => handleToggleBookmark(talk.id, e)}
                          className={cx(
                            'absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 border text-[10px] font-bold hover:scale-105 transition-transform',
                            isBookmarked ? 'border-[#fbbf24] text-[#fbbf24]' : 'border-white/30 text-slate-200'
                          )}
                        >
                          {isBookmarked ? '[SAVED]' : '[SAVE]'}
                        </button>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-slate-200">
                          <span className="text-[#00ff66] font-bold">{talk.category}</span>
                          <span>{talk.date}</span>
                        </div>
                      </div>

                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <h3
                            className={cx(
                              'font-bold text-sm sm:text-base transition-colors leading-snug',
                              isDark ? 'group-hover:text-[#00ff66]' : 'group-hover:text-[#0d6e45]'
                            )}
                          >
                            {talk.title}
                          </h3>
                          <div className={cx('text-xs font-semibold mt-1', mutedText)}>{talk.speaker}</div>
                          <p className={cx('text-xs mt-2 line-clamp-3 leading-relaxed', bodyText)}>{talk.abstract}</p>
                        </div>

                        <div
                          className={cx(
                            'pt-3 border-t flex items-center justify-between gap-2',
                            isDark ? 'border-[#193827]' : 'border-[#c5d7ca]'
                          )}
                        >
                          <div className="flex items-center gap-1 overflow-hidden">
                            {talk.tags.slice(0, 2).map((tg) => (
                              <span
                                key={tg}
                                className={cx(
                                  'text-[10px] px-2 py-0.5 rounded truncate',
                                  isDark
                                    ? 'bg-[#0b1912] text-[#a7c9b5]'
                                    : 'bg-[#e6efe8] text-[#24382c] border border-[#c5d7ca]'
                                )}
                              >
                                {tg}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {talk.slidesUrl && (
                              <a
                                href={talk.slidesUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playClick();
                                }}
                                className={cx('px-2.5 py-1 rounded text-[10px] font-bold transition-all', primaryBtn)}
                              >
                                SLIDES
                              </a>
                            )}
                            <span className={cx('text-xs transition-transform group-hover:translate-x-1', mutedText)}>
                              -&gt;
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 3: GALLERY - ROTATING BLUR CAROUSEL              */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'gallery' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>03 // PHOTOS</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">Sessions &amp; Board Work</h2>
                <p className={cx('text-xs sm:text-sm mt-1', mutedText)}>
                  Swipe, click side frames, or use arrow keys to rotate through Room L-8 session photos.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {galleryCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      playClick();
                      setGalleryCategory(cat);
                    }}
                    className={cx(
                      'px-3 py-1.5 rounded text-xs font-bold transition-all',
                      galleryCategory === cat ? primaryBtn : neutralBtn
                    )}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  onClick={() => {
                    playClick();
                    setIsAutoRotating((prev) => !prev);
                  }}
                  className={cx('px-3 py-1.5 rounded text-xs font-bold transition-all', isAutoRotating ? secondaryBtn : neutralBtn)}
                >
                  {isAutoRotating ? 'AUTO:ON' : 'AUTO:OFF'}
                </button>
              </div>
            </div>

            {/* Rotating Depth & Blur Carousel inside Terminal Chrome */}
            <TerminalWindow
              title={`gallery_carousel.py --frame=${String(carouselIndex + 1).padStart(2, '0')}/${String(filteredGallery.length).padStart(2, '0')}`}
              rightLabel={isAutoRotating ? 'Rotating | Swipe / Keys' : 'Paused | Swipe / Keys'}
              isDark={isDark}
              cardSurface={cardSurface}
              mutedText={mutedText}
              accentText={accentText}
            >
              <div
                className="relative h-[340px] sm:h-[450px] md:h-[500px] w-full flex items-center justify-center overflow-hidden select-none px-2"
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const diff = e.changedTouches[0].clientX - touchStartXRef.current;
                  if (Math.abs(diff) > 40) {
                    stepCarousel(diff < 0 ? 1 : -1);
                  }
                  touchStartXRef.current = null;
                }}
              >
                {filteredGallery.map((item, idx) => {
                  const offset = getCarouselOffset(idx, carouselIndex, filteredGallery.length);
                  const absOffset = Math.abs(offset);
                  if (absOffset > 2) return null;

                  const isCenter = offset === 0;
                  const translateX = offset * 62; // percentage shift
                  const scale = isCenter ? 1 : absOffset === 1 ? 0.78 : 0.6;
                  const rotateY = offset * -14;
                  const blurPx = isCenter ? 0 : absOffset === 1 ? 4 : 8;
                  const opacity = isCenter ? 1 : absOffset === 1 ? 0.58 : 0.24;
                  const zIndex = 30 - absOffset * 10;

                  return (
                    <div
                      key={`${item.src}-${idx}`}
                      onClick={() => {
                        if (isCenter) {
                          playClick();
                          setActiveLightboxImg(item);
                        } else {
                          playClick();
                          setCarouselIndex(idx);
                        }
                      }}
                      style={{
                        transform: `translateX(${translateX}%) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                        filter: `blur(${blurPx}px)`,
                        opacity,
                        zIndex,
                        transition: 'all 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className={cx(
                        'absolute w-[84%] sm:w-[66%] md:w-[56%] max-w-2xl h-[270px] sm:h-[370px] md:h-[410px] rounded-lg overflow-hidden border cursor-pointer shadow-2xl',
                        isCenter
                          ? isDark
                            ? 'border-[#00ff66] shadow-[0_0_36px_rgba(0,255,102,0.22)]'
                            : 'border-[#0d6e45] shadow-[0_14px_36px_rgba(13,110,69,0.22)]'
                          : isDark
                          ? 'border-[#193827]'
                          : 'border-[#b8ccb9]'
                      )}
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        className="w-full h-full object-cover bg-black"
                        onError={(e) => {
                          e.target.src = '/photo1.jpeg';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-black/80 text-[#00ff66] border border-[#00ff66]/50 text-[10px] font-bold">
                          [{item.category.toUpperCase()}]
                        </span>
                        {isCenter && (
                          <span className="px-2 py-0.5 rounded bg-black/75 text-slate-200 border border-white/25 text-[10px]">
                            CLICK TO ZOOM
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
                        <h3 className="text-sm sm:text-lg font-extrabold text-white">{item.title}</h3>
                        <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 line-clamp-2">{item.caption}</p>
                      </div>
                    </div>
                  );
                })}

                {/* Left / Right Carousel Controls */}
                <button
                  onClick={() => stepCarousel(-1)}
                  aria-label="Previous photo"
                  className={cx(
                    'absolute left-2 sm:left-4 z-40 px-3 py-2 rounded text-xs font-bold backdrop-blur-md transition-all',
                    primaryBtn
                  )}
                >
                  &lt;-
                </button>
                <button
                  onClick={() => stepCarousel(1)}
                  aria-label="Next photo"
                  className={cx(
                    'absolute right-2 sm:right-4 z-40 px-3 py-2 rounded text-xs font-bold backdrop-blur-md transition-all',
                    primaryBtn
                  )}
                >
                  -&gt;
                </button>
              </div>

              {/* Interactive Filmstrip Selector */}
              <div
                className={cx(
                  'p-3 border-t flex items-center gap-2 overflow-x-auto no-scrollbar',
                  isDark ? 'bg-[#050b08] border-[#193827]' : 'bg-[#edf2ec] border-[#c5d7ca]'
                )}
              >
                {filteredGallery.map((item, idx) => {
                  const isCurrent = idx === carouselIndex;
                  return (
                    <button
                      key={`thumb-${idx}`}
                      onClick={() => {
                        playClick();
                        setCarouselIndex(idx);
                      }}
                      className={cx(
                        'relative w-14 h-11 sm:w-16 sm:h-12 rounded overflow-hidden flex-shrink-0 border transition-all',
                        isCurrent
                          ? isDark
                            ? 'border-[#00ff66] scale-105 opacity-100'
                            : 'border-[#0d6e45] scale-105 opacity-100'
                          : 'border-transparent opacity-50 hover:opacity-85'
                      )}
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = '/photo1.jpeg';
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </TerminalWindow>
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 4: EVENTS - UPCOMING SESSIONS                    */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'events' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>04 // SCHEDULE</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">Upcoming Talks</h2>
                <p className={cx('text-xs sm:text-sm mt-1', mutedText)}>
                  Sessions take place in Room L-8, Lecture Hall Complex (LHC), IISER Bhopal.
                </p>
              </div>

              <div
                className={cx(
                  'px-3.5 py-2 rounded border text-xs font-bold self-start sm:self-auto',
                  isDark ? 'bg-[#07100b] border-[#193827] text-[#00ff66]' : 'bg-[#fafcf8] border-[#bdd1c3] text-[#0d6e45]'
                )}
              >
                CLOCK: {istClock || '18:00:00 IST'}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
              {[
                {
                  id: 'evt-14',
                  title: 'Some Biology: Emergence & Pattern Formation',
                  speaker: 'Pratham Shah',
                  batch: 'Biological Sciences, 2022 Batch',
                  date: '2025-11-14',
                  time: '18:00 IST',
                  venue: 'Room L-8, LHC, IISER Bhopal',
                  desc: 'How biological patterns form through feedback loops and reaction-diffusion equations.',
                  isOpenSlot: false,
                },
                {
                  id: 'evt-15',
                  title: 'Open Slot: Propose a Topic for Next Week',
                  speaker: 'Open Call',
                  batch: 'Any Department / Batch',
                  date: '2025-11-21',
                  time: '18:00 IST',
                  venue: 'Room L-8, LHC, IISER Bhopal',
                  desc: 'Want to present a paper or topic next week? Head over to the Propose tab to send us your title and abstract.',
                  isOpenSlot: true,
                },
              ].map((evt) => {
                const compactDate = evt.date.replace(/-/g, '');
                const isRsvped = rsvpIds.includes(evt.id);

                return (
                  <TerminalWindow
                    key={evt.id}
                    title={`event_slot_${evt.id}.py`}
                    rightLabel={evt.date}
                    isDark={isDark}
                    cardSurface={cardSurface}
                    mutedText={mutedText}
                    accentText={accentText}
                  >
                    <div className="p-5 sm:p-6 flex flex-col justify-between h-full space-y-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={cx(
                              'px-2 py-0.5 rounded border font-bold text-[11px]',
                              evt.isOpenSlot
                                ? isDark
                                  ? 'bg-[#fbbf24]/10 text-[#fbbf24] border-[#fbbf24]/60'
                                  : 'bg-[#b45309]/10 text-[#b45309] border-[#b45309]/60'
                                : isDark
                                ? 'bg-[#00ff66]/10 text-[#00ff66] border-[#00ff66]/60'
                                : 'bg-[#0d6e45]/10 text-[#0d6e45] border-[#0d6e45]/60'
                            )}
                          >
                            {evt.isOpenSlot ? 'OPEN_SLOT' : 'SCHEDULED'}
                          </span>
                          <span className={mutedText}>{evt.time}</span>
                        </div>

                        <h3 className="text-lg font-bold tracking-tight">{evt.title}</h3>
                        <p className={cx('text-xs font-bold', accentText)}>
                          {evt.speaker} | {evt.batch}
                        </p>
                        <p className={cx('text-xs leading-relaxed', bodyText)}>{evt.desc}</p>

                        <div
                          className={cx(
                            'p-3.5 rounded border text-xs space-y-1',
                            isDark
                              ? 'bg-[#040906]/90 border-[#193827] text-[#c9e3d3]'
                              : 'bg-[#ebf2ec] border-[#bdd1c3] text-[#24382c]'
                          )}
                        >
                          <div>venue = "{evt.venue}"</div>
                          <div>date  = "{evt.date}"</div>
                        </div>
                      </div>

                      <div
                        className={cx(
                          'pt-4 border-t flex flex-wrap items-center justify-between gap-2',
                          isDark ? 'border-[#193827]' : 'border-[#c5d7ca]'
                        )}
                      >
                        {evt.isOpenSlot ? (
                          <button
                            onClick={() => handleNavClick('submit')}
                            className={cx('px-4 py-2 rounded text-xs font-bold transition-all', secondaryBtn)}
                          >
                            [CLAIM THIS SLOT -&gt;]
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleRsvp(evt.id)}
                            className={cx('px-4 py-2 rounded text-xs font-bold transition-all', isRsvped ? secondaryBtn : primaryBtn)}
                          >
                            {isRsvped ? '[✓ RSVP CONFIRMED]' : '[RSVP FOR TALK]'}
                          </button>
                        )}

                        <button
                          onClick={() => {
                            playClick();
                            const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                              `OpenBoard: ${evt.title}`
                            )}&dates=${compactDate}T123000Z/${compactDate}T133000Z&location=${encodeURIComponent(evt.venue)}`;
                            window.open(gcalUrl, '_blank');
                          }}
                          className={cx('px-3.5 py-2 rounded text-xs font-bold transition-all', neutralBtn)}
                        >
                          [+ CALENDAR]
                        </button>
                      </div>
                    </div>
                  </TerminalWindow>
                );
              })}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 5: PROPOSE - FORM -> DRAFT EMAIL TO OPENBOARD    */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'submit' && (
          <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
            <div className="text-left">
              <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>05 // GIVE A TALK</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">Propose a Talk</h2>
              <p className={cx('text-xs sm:text-sm mt-1 leading-relaxed', bodyText)}>
                Fill out the form below. Clicking draft prepares a complete email to{' '}
                <span className={cx('font-bold', accentText)}>{OPENBOARD_EMAIL}</span> with your{' '}
                <span className={cx('font-bold', accentText)}>#OB-2026</span> submission number so you can review and
                send it.
              </p>
            </div>

            {formStatus === 'drafted' ? (
              <TerminalWindow
                title={`proposal_draft_${lastSerialNumber}.eml`}
                rightLabel="Ready to Send"
                isDark={isDark}
                cardSurface={cardSurface}
                mutedText={mutedText}
                accentText={accentText}
              >
                <div className="p-5 sm:p-8 space-y-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={cx(
                        'w-10 h-10 rounded flex items-center justify-center text-xs font-bold border',
                        isDark ? 'bg-[#00ff66]/15 text-[#00ff66] border-[#00ff66]' : 'bg-[#0d6e45]/10 text-[#0d6e45] border-[#0d6e45]'
                      )}
                    >
                      OK
                    </div>
                    <div>
                      <div className={cx('text-[10px] font-bold', accentText)}>SUBMISSION #{lastSerialNumber}</div>
                      <h3 className="text-base sm:text-lg font-bold">EMAIL DRAFT READY</h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a href={proposalDraft.mailtoUrl} onClick={playClick} className={cx('px-4 py-2.5 rounded text-xs font-bold', primaryBtn)}>
                      [OPEN MAIL APP]
                    </a>
                    <a
                      href={proposalDraft.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={playClick}
                      className={cx('px-4 py-2.5 rounded text-xs font-bold', secondaryBtn)}
                    >
                      [OPEN GMAIL WEB -&gt;]
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(`Subject: ${proposalDraft.subject}\n\n${proposalDraft.body}`, setCopiedProposal)}
                      className={cx('px-4 py-2.5 rounded text-xs font-bold', neutralBtn)}
                    >
                      {copiedProposal ? '[COPIED]' : '[COPY DRAFT]'}
                    </button>
                  </div>

                  <div className={cx('rounded border p-4 space-y-2 text-xs', isDark ? 'bg-[#040906] border-[#193827]' : 'bg-[#edf2ec] border-[#b8ccb9]')}>
                    <div className={cx('text-[11px] font-bold', keywordText)}>{proposalDraft.subject}</div>
                    <pre className={cx('whitespace-pre-wrap text-[11px] leading-relaxed max-h-60 overflow-y-auto', bodyText)}>
                      {proposalDraft.body}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button type="button" onClick={() => { playClick(); setFormStatus('idle'); }} className={cx('px-4 py-2 rounded text-xs font-bold', neutralBtn)}>
                      &lt;- Edit Form
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setFormStatus('idle');
                        setFormState({
                          name: '',
                          email: '',
                          batchOrAffiliation: '',
                          title: '',
                          department: 'Physics',
                          abstract: '',
                          prerequisites: 'Basic undergraduate math',
                          preferredDate: '',
                          tags: 'Physics, Math',
                        });
                      }}
                      className={cx('px-4 py-2 rounded text-xs font-bold', primaryBtn)}
                    >
                      Start New Proposal
                    </button>
                  </div>
                </div>
              </TerminalWindow>
            ) : (
              <TerminalWindow
                title="propose_talk.py"
                rightLabel="mailto + Gmail Web"
                isDark={isDark}
                cardSurface={cardSurface}
                mutedText={mutedText}
                accentText={accentText}
              >
                <form onSubmit={handleSubmitProposal} className="p-5 sm:p-7 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={formState.name}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Your Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="username@iiserb.ac.in"
                        value={formState.email}
                        onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Batch / Department</label>
                      <input
                        type="text"
                        placeholder="e.g. 2022 Batch, Physics"
                        value={formState.batchOrAffiliation}
                        onChange={(e) => setFormState({ ...formState, batchOrAffiliation: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Talk Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="Title of your talk"
                        value={formState.title}
                        onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Subject Area *</label>
                      <select
                        value={formState.department}
                        onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      >
                        <option value="Physics">Physics</option>
                        <option value="Mathematics">Mathematics</option>
                        <option value="Chemistry">Chemistry</option>
                        <option value="Biology">Biology</option>
                        <option value="Computer Science">Computer Science</option>
                        <option value="Economics & Social Sciences">Economics &amp; Social Sciences</option>
                        <option value="Interdisciplinary">Interdisciplinary / Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={cx('font-semibold', mutedText)}>Abstract *</label>
                      <span className={cx('text-[10px]', mutedText)}>{formState.abstract.length} chars</span>
                    </div>
                    <textarea
                      required
                      rows={4}
                      placeholder="Write a short summary of what you want to cover so people know what to expect."
                      value={formState.abstract}
                      onChange={(e) => setFormState({ ...formState, abstract: e.target.value })}
                      className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Background Needed</label>
                      <input
                        type="text"
                        placeholder="e.g. None, or linear algebra"
                        value={formState.prerequisites}
                        onChange={(e) => setFormState({ ...formState, prerequisites: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Preferred Date</label>
                      <input
                        type="date"
                        value={formState.preferredDate}
                        onChange={(e) => setFormState({ ...formState, preferredDate: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Keywords</label>
                      <input
                        type="text"
                        placeholder="e.g. Graph Theory"
                        value={formState.tags}
                        onChange={(e) => setFormState({ ...formState, tags: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                  </div>

                  <div className={cx('p-3 rounded border text-[11px]', isDark ? 'bg-[#040906] border-[#193827] text-[#c9e3d3]' : 'bg-[#edf2ec] border-[#b8ccb9] text-[#24382c]')}>
                    <span className={cx('font-bold', accentText)}>Subject Preview: </span>
                    <span>[Submission #OB-2026-XXXX] OpenBoard Talk Proposal: {formState.title.trim() || '<Your Talk Title>'}</span>
                  </div>

                  <button type="submit" className={cx('w-full py-3.5 rounded text-xs font-bold tracking-wider transition-all', primaryBtn)}>
                    &gt; DRAFT SUBMISSION EMAIL TO {OPENBOARD_EMAIL.toUpperCase()}
                  </button>
                </form>
              </TerminalWindow>
            )}
          </div>
        )}

        {/* ----------------------------------------------------- */}
        {/* VIEW 6: CONTACT & SUGGESTIONS                         */}
        {/* ----------------------------------------------------- */}
        {activeTab === 'contact' && (
          <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
            <div className="text-left">
              <span className={cx('text-xs uppercase tracking-widest font-bold', accentText)}>
                06 // CONTACT &amp; SUGGESTIONS
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
                Get in Touch or Send a Suggestion
              </h2>
              <p className={cx('text-xs sm:text-sm mt-1 leading-relaxed', bodyText)}>
                Want to suggest a topic, recommend a speaker, or ask a question? Fill out the form below to draft an
                email to <span className={cx('font-bold', accentText)}>{OPENBOARD_EMAIL}</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div data-pet-card="true" className={cx('p-5 rounded-lg border space-y-2', cardSurface)}>
                <div className={cx('text-xs font-bold', accentText)}># VENUE</div>
                <h4 className="font-bold text-sm">Lecture Hall Complex (LHC)</h4>
                <p className={cx('text-xs leading-relaxed', mutedText)}>
                  Room L-8, Ground Floor
                  <br />
                  IISER Bhopal, Bhauri, Bhopal, MP 462066
                </p>
              </div>

              <div data-pet-card="true" className={cx('p-5 rounded-lg border space-y-2', cardSurface)}>
                <div className={cx('text-xs font-bold', keywordText)}># EMAILS</div>
                <div className={cx('text-xs space-y-1.5', bodyText)}>
                  <div>
                    OpenBoard:{' '}
                    <a href={`mailto:${OPENBOARD_EMAIL}`} className={cx('font-bold hover:underline', accentText)}>
                      {OPENBOARD_EMAIL}
                    </a>
                  </div>
                  <div>
                    Samriddha:{' '}
                    <a href="mailto:samriddha22@iiserb.ac.in" className={cx('font-bold hover:underline', accentText)}>
                      samriddha22@iiserb.ac.in
                    </a>
                  </div>
                  <div>
                    Adeetya:{' '}
                    <a href="mailto:adeety22@iiserb.ac.in" className={cx('font-bold hover:underline', accentText)}>
                      adeety22@iiserb.ac.in
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {suggestionStatus === 'drafted' ? (
              <TerminalWindow
                title={`suggestion_draft_${lastSuggestionSerial}.eml`}
                rightLabel="Ready to Send"
                isDark={isDark}
                cardSurface={cardSurface}
                mutedText={mutedText}
                accentText={accentText}
              >
                <div className="p-5 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a href={suggestionDraft.mailtoUrl} onClick={playClick} className={cx('px-4 py-2.5 rounded text-xs font-bold', primaryBtn)}>
                      [OPEN MAIL APP]
                    </a>
                    <a
                      href={suggestionDraft.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={playClick}
                      className={cx('px-4 py-2.5 rounded text-xs font-bold', secondaryBtn)}
                    >
                      [OPEN GMAIL WEB -&gt;]
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(`Subject: ${suggestionDraft.subject}\n\n${suggestionDraft.body}`, setCopiedSuggestion)}
                      className={cx('px-4 py-2.5 rounded text-xs font-bold', neutralBtn)}
                    >
                      {copiedSuggestion ? '[COPIED]' : '[COPY DRAFT]'}
                    </button>
                  </div>

                  <div className={cx('rounded border p-4 space-y-2 text-xs', isDark ? 'bg-[#040906] border-[#193827]' : 'bg-[#edf2ec] border-[#b8ccb9]')}>
                    <div className={cx('text-[11px] font-bold', keywordText)}>{suggestionDraft.subject}</div>
                    <pre className={cx('whitespace-pre-wrap text-[11px] leading-relaxed max-h-60 overflow-y-auto', bodyText)}>
                      {suggestionDraft.body}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button type="button" onClick={() => { playClick(); setSuggestionStatus('idle'); }} className={cx('px-4 py-2 rounded text-xs font-bold', neutralBtn)}>
                      &lt;- Edit Suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setSuggestionStatus('idle');
                        setSuggestionState({
                          name: '',
                          email: '',
                          affiliation: '',
                          category: 'Topic / Speaker Suggestion',
                          topic: '',
                          details: '',
                        });
                      }}
                      className={cx('px-4 py-2 rounded text-xs font-bold', secondaryBtn)}
                    >
                      Write Another
                    </button>
                  </div>
                </div>
              </TerminalWindow>
            ) : (
              <TerminalWindow
                title="send_suggestion.py"
                rightLabel="mailto + Gmail Web"
                isDark={isDark}
                cardSurface={cardSurface}
                mutedText={mutedText}
                accentText={accentText}
              >
                <form onSubmit={handleSubmitSuggestion} className="p-5 sm:p-7 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={suggestionState.name}
                        onChange={(e) => setSuggestionState({ ...suggestionState, name: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Your Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="username@iiserb.ac.in"
                        value={suggestionState.email}
                        onChange={(e) => setSuggestionState({ ...suggestionState, email: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Batch / Department</label>
                      <input
                        type="text"
                        placeholder="e.g. 2023 Batch"
                        value={suggestionState.affiliation}
                        onChange={(e) => setSuggestionState({ ...suggestionState, affiliation: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Category *</label>
                      <select
                        value={suggestionState.category}
                        onChange={(e) => setSuggestionState({ ...suggestionState, category: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      >
                        <option value="Topic / Speaker Suggestion">Topic / Speaker Suggestion</option>
                        <option value="Session Format & Timing">Session Format &amp; Timing</option>
                        <option value="Website / Slides Archive">Website / Slides Archive</option>
                        <option value="General Question / Other">General Question / Other</option>
                      </select>
                    </div>
                    <div>
                      <label className={cx('block mb-1 font-semibold', mutedText)}>Subject / Topic *</label>
                      <input
                        type="text"
                        required
                        placeholder="Short summary of your suggestion"
                        value={suggestionState.topic}
                        onChange={(e) => setSuggestionState({ ...suggestionState, topic: e.target.value })}
                        className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={cx('font-semibold', mutedText)}>Details / Message *</label>
                      <span className={cx('text-[10px]', mutedText)}>{suggestionState.details.length} chars</span>
                    </div>
                    <textarea
                      required
                      rows={4}
                      placeholder="Write your suggestion, topic request, or question here..."
                      value={suggestionState.details}
                      onChange={(e) => setSuggestionState({ ...suggestionState, details: e.target.value })}
                      className={cx('w-full px-3.5 py-2.5 rounded border outline-none text-xs', inputSurface)}
                    />
                  </div>

                  <div className={cx('p-3 rounded border text-[11px]', isDark ? 'bg-[#040906] border-[#193827] text-[#c9e3d3]' : 'bg-[#edf2ec] border-[#b8ccb9] text-[#24382c]')}>
                    <span className={cx('font-bold', keywordText)}>Subject Preview: </span>
                    <span>
                      [Suggestion #OB-SUG-2026-XXXX] OpenBoard ({suggestionState.category}): {suggestionState.topic.trim() || '<Your Subject>'}
                    </span>
                  </div>

                  <button type="submit" className={cx('w-full py-3.5 rounded text-xs font-bold tracking-wider transition-all', secondaryBtn)}>
                    &gt; DRAFT SUGGESTION EMAIL TO {OPENBOARD_EMAIL.toUpperCase()}
                  </button>
                </form>
              </TerminalWindow>
            )}
          </div>
        )}
      </main>

      {/* ========================================================= */}
      {/* MODAL: TALK DETAILS & ABSTRACT VIEWER (WITH PREV / NEXT)  */}
      {/* ========================================================= */}
      {activeModalTalk && (
        <div
          onClick={() => {
            playClick();
            setActiveModalTalk(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            data-pet-card="true"
            onClick={(e) => e.stopPropagation()}
            className={cx(
              'terminal-panel max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-lg border p-5 sm:p-8 shadow-2xl relative',
              isDark ? 'bg-[#07100b]/96 border-[#00ff66] text-[#e6f7ec]' : 'bg-[#fafcf8]/96 border-[#0d6e45] text-[#102218]'
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-1.5">
                <button onClick={() => stepModalTalk(-1)} className={cx('px-2.5 py-1 rounded text-xs font-bold', neutralBtn)}>
                  &lt;- PREV
                </button>
                <button onClick={() => stepModalTalk(1)} className={cx('px-2.5 py-1 rounded text-xs font-bold', neutralBtn)}>
                  NEXT -&gt;
                </button>
              </div>
              <button
                onClick={() => {
                  playClick();
                  setActiveModalTalk(null);
                }}
                className={cx('px-2.5 py-1 rounded text-xs font-bold', neutralBtn)}
              >
                [X]
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
              <span
                className={cx(
                  'px-2 py-0.5 rounded font-bold border',
                  isDark ? 'bg-[#00ff66]/12 text-[#00ff66] border-[#00ff66]' : 'bg-[#0d6e45]/10 text-[#0d6e45] border-[#0d6e45]'
                )}
              >
                TALK #{activeModalTalk.number}
              </span>
              <span className={mutedText}>{activeModalTalk.date}</span>
              <span className={mutedText}>|</span>
              <span className={cx('font-bold', cyanText)}>{activeModalTalk.category}</span>
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">{activeModalTalk.title}</h3>
            <p className={cx('text-xs font-bold mt-1.5', accentText)}>Speaker: {activeModalTalk.speaker}</p>
            <p className={cx('text-[11px]', mutedText)}>{activeModalTalk.affiliation}</p>

            <div className={cx('my-5 border-t', isDark ? 'border-[#193827]' : 'border-[#c5d7ca]')} />

            <div>
              <h4 className={cx('text-[11px] uppercase tracking-wider mb-1.5 font-bold', mutedText)}># Abstract</h4>
              <p className={cx('text-xs leading-relaxed', bodyText)}>{activeModalTalk.abstract}</p>
            </div>

            <div className="mt-5">
              <h4 className={cx('text-[11px] uppercase tracking-wider mb-1.5 font-bold', mutedText)}># Topics</h4>
              <div className="flex flex-wrap gap-1.5">
                {activeModalTalk.tags.map((t) => (
                  <span
                    key={t}
                    className={cx(
                      'px-2 py-0.5 rounded text-[11px] border',
                      isDark ? 'bg-[#0b1912] text-[#a7c9b5] border-[#1f422f]' : 'bg-[#e6efe8] text-[#24382c] border-[#b8ccb9]'
                    )}
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            <div className={cx('mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-3', isDark ? 'border-[#193827]' : 'border-[#c5d7ca]')}>
              {activeModalTalk.slidesUrl && (
                <a
                  href={activeModalTalk.slidesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={playClick}
                  className={cx('px-4 py-2 rounded text-xs font-bold transition-all', primaryBtn)}
                >
                  [DOWNLOAD SLIDES: {activeModalTalk.slidesName}]
                </a>
              )}

              <button
                onClick={(e) => handleToggleBookmark(activeModalTalk.id, e)}
                className={cx(
                  'px-3.5 py-2 rounded text-xs font-bold transition-all',
                  bookmarkedIds.includes(activeModalTalk.id) ? secondaryBtn : neutralBtn
                )}
              >
                {bookmarkedIds.includes(activeModalTalk.id) ? '[*] SAVED' : '[ ] SAVE TALK'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: GALLERY LIGHTBOX ZOOM                              */}
      {/* ========================================================= */}
      {activeLightboxImg && (
        <div
          onClick={() => {
            playClick();
            setActiveLightboxImg(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={cx(
              'terminal-panel max-w-4xl w-full rounded-lg overflow-hidden border p-2 relative',
              isDark ? 'border-[#193827] bg-[#07100b]' : 'border-[#b8ccb9] bg-[#fafcf8]'
            )}
          >
            <button
              onClick={() => {
                playClick();
                setActiveLightboxImg(null);
              }}
              className="absolute top-4 right-4 z-10 px-2.5 py-1 rounded bg-black/80 text-white border border-white/40 text-xs font-bold hover:bg-white hover:text-black transition-all"
            >
              [X]
            </button>
            <div className="max-h-[75vh] w-full flex items-center justify-center overflow-hidden rounded bg-black">
              <img src={activeLightboxImg.src} alt={activeLightboxImg.title} className="max-h-[75vh] w-auto object-contain" />
            </div>
            <div className="p-3 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className={cx('font-bold', accentText)}>{activeLightboxImg.title}</span>
                <p className={cx('text-[11px] mt-0.5', bodyText)}>{activeLightboxImg.caption}</p>
              </div>
              <span
                className={cx(
                  'px-2 py-0.5 rounded font-semibold flex-shrink-0',
                  isDark ? 'bg-[#0e1d15] text-[#a7c9b5]' : 'bg-[#e6efe8] text-[#24382c]'
                )}
              >
                [{activeLightboxImg.category}]
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FOOTER                                                    */}
      {/* ========================================================= */}
      <footer
        className={cx(
          'relative z-10 mt-16 border-t py-7 px-4 sm:px-6 transition-colors text-xs backdrop-blur-md',
          isDark ? 'border-[#193827] bg-[#040806]/90' : 'border-[#c5d7ca] bg-[#e9f0ea]/90'
        )}
      >
        <div className={cx('max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4', mutedText)}>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className={cx('font-bold', isDark ? 'text-[#e6f7ec]' : 'text-[#102218]')}>open_board</span>
            <span>|</span>
            <span>IISER Bhopal Student Seminar Series</span>
            <span>|</span>
            <span className={cx('font-bold', accentText)}>{OPENBOARD_EMAIL}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={() => handleNavClick('home')} className={cx('px-2.5 py-1 rounded transition-all', neutralBtn)}>
              Home
            </button>
            <button onClick={() => handleNavClick('archive')} className={cx('px-2.5 py-1 rounded transition-all', neutralBtn)}>
              Archive
            </button>
            <button onClick={() => handleNavClick('gallery')} className={cx('px-2.5 py-1 rounded transition-all', neutralBtn)}>
              Gallery
            </button>
            <button onClick={() => handleNavClick('submit')} className={cx('px-2.5 py-1 rounded transition-all', primaryBtn)}>
              Propose Talk
            </button>
            <button onClick={() => handleNavClick('contact')} className={cx('px-2.5 py-1 rounded transition-all', secondaryBtn)}>
              Suggest
            </button>
            <a
              href="https://github.com/samriddhaganguly/open_board-web"
              target="_blank"
              rel="noopener noreferrer"
              className={cx('px-2.5 py-1 rounded font-bold transition-all', primaryBtn)}
            >
              GitHub -&gt;
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
