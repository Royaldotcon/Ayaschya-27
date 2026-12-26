'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { setWatchSoundEnabled, subscribeWatchClock } from '@/lib/watch-sound';

const TARGET_DATE_MS = new Date('2027-01-25T00:00:00+05:30').getTime();

const ROMAN_NUMERALS = [
  'XII', 'I', 'II', 'III', 'IV', 'V',
  'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
];

function createDialTexture(texSize: number): THREE.CanvasTexture {
  const size = texSize;
  const s = size / 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx * 0.88, cy * 0.78, 40 * s, cx, cy, size * 0.5);
  bg.addColorStop(0, '#275940');
  bg.addColorStop(0.55, '#163828');
  bg.addColorStop(1, '#0b1e15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(218, 212, 188, 0.42)';
  [476, 466, 415, 406, 260].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
    ctx.lineWidth = (idx === 0 || idx === 2 ? 3 : 1.5) * s;
    ctx.stroke();
  });

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const rOuter = 466 * s;
    const rInner = (isMajor ? 434 : 448) * s;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.strokeStyle = isMajor ? '#e4dec7' : 'rgba(220, 214, 190, 0.65)';
    ctx.lineWidth = Math.max(1, (isMajor ? 4 : 2) * s);
    ctx.stroke();

    if (isMajor) {
      const label = i === 0 ? '60' : String(i);
      const tr = 489 * s;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * tr, cy + Math.sin(a) * tr);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#ddd7c0';
      ctx.font = `600 ${Math.round(20 * s)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }

  for (let i = 0; i < 300; i++) {
    if (i % 5 === 0) continue;
    const a = (i / 300) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 456 * s, cy + Math.sin(a) * 456 * s);
    ctx.lineTo(cx + Math.cos(a) * 466 * s, cy + Math.sin(a) * 466 * s);
    ctx.strokeStyle = 'rgba(220, 214, 190, 0.35)';
    ctx.lineWidth = Math.max(0.8, 1.2 * s);
    ctx.stroke();
  }

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r = 344 * s;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#e5dfcb';
    ctx.font = `500 ${Math.round(58 * s)}px "Times New Roman", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ROMAN_NUMERALS[i], 0, 0);
    ctx.restore();
  }

  const drawSubDial = (sy: number, labels: string[]) => {
    const sr = 122 * s;
    const sGrad = ctx.createRadialGradient(cx, sy - 20 * s, 10 * s, cx, sy, sr);
    sGrad.addColorStop(0, '#10291e');
    sGrad.addColorStop(0.85, '#193d2c');
    sGrad.addColorStop(1, '#091811');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(cx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 214, 190, 0.65)';
    ctx.lineWidth = 2.5 * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, sy, sr - 12 * s, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220, 214, 190, 0.25)';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(
        cx + Math.cos(a) * (major ? sr - 26 * s : sr - 18 * s),
        sy + Math.sin(a) * (major ? sr - 26 * s : sr - 18 * s)
      );
      ctx.lineTo(cx + Math.cos(a) * (sr - 8 * s), sy + Math.sin(a) * (sr - 8 * s));
      ctx.strokeStyle = major ? '#e3dcc5' : 'rgba(220, 214, 190, 0.45)';
      ctx.lineWidth = Math.max(0.8, (major ? 2.4 : 1) * s);
      ctx.stroke();
    }

    labels.forEach((lbl, idx) => {
      const a = (idx / labels.length) * Math.PI * 2 - Math.PI / 2;
      const lr = sr - 42 * s;
      ctx.fillStyle = '#ddd6be';
      ctx.font = `600 ${Math.round(18 * s)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, cx + Math.cos(a) * lr, sy + Math.sin(a) * lr);
    });
  };

  drawSubDial(cy - 175 * s, ['30', '5', '10', '15', '20', '25']);
  drawSubDial(cy + 175 * s, ['60', '10', '20', '30', '40', '50']);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBackCaseTextures(texSize: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = texSize;
  const s = size / 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx * 0.85, cy * 0.8, 30 * s, cx, cy, size * 0.5);
  bg.addColorStop(0, '#dad5bc');
  bg.addColorStop(0.55, '#bdb79e');
  bg.addColorStop(1, '#8c866f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  [468, 444, 348, 330, 145].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(65, 62, 48, 0.55)' : 'rgba(245, 240, 220, 0.5)';
    ctx.lineWidth = (idx === 0 ? 6 : 3) * s;
    ctx.stroke();

    bctx.beginPath();
    bctx.arc(cx, cy, r * s, 0, Math.PI * 2);
    bctx.strokeStyle = '#383838';
    bctx.lineWidth = (idx === 0 ? 8 : 5) * s;
    bctx.stroke();
  });

  const outerCount = 36;
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 396 * s;
    const ry = cy + Math.sin(a) * 396 * s;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 11 * s, 28 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#99927a';
    ctx.fill();
    ctx.lineWidth = 2.5 * s;
    ctx.strokeStyle = '#534f3c';
    ctx.stroke();
    ctx.restore();

    bctx.save();
    bctx.translate(rx, ry);
    bctx.rotate(a + Math.PI / 2);
    bctx.beginPath();
    bctx.ellipse(0, 0, 11 * s, 28 * s, 0, 0, Math.PI * 2);
    bctx.fillStyle = '#2e2e2e';
    bctx.fill();
    bctx.restore();
  }

  const vaneCount = 30;
  for (let i = 0; i < vaneCount; i++) {
    const a = (i / vaneCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 146 * s, cy + Math.sin(a) * 146 * s);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.34) * 238 * s,
      cy + Math.sin(a + 0.34) * 238 * s,
      cx + Math.cos(a + 0.56) * 326 * s,
      cy + Math.sin(a + 0.56) * 326 * s
    );
    ctx.strokeStyle = 'rgba(72, 68, 52, 0.65)';
    ctx.lineWidth = 7 * s;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 227, 204, 0.4)';
    ctx.lineWidth = 2 * s;
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(cx + Math.cos(a) * 146 * s, cy + Math.sin(a) * 146 * s);
    bctx.quadraticCurveTo(
      cx + Math.cos(a + 0.34) * 238 * s,
      cy + Math.sin(a + 0.34) * 238 * s,
      cx + Math.cos(a + 0.56) * 326 * s,
      cy + Math.sin(a + 0.56) * 326 * s
    );
    bctx.strokeStyle = '#2a2a2a';
    bctx.lineWidth = 9 * s;
    bctx.stroke();
  }

  const mGrad = ctx.createRadialGradient(cx, cy - 20 * s, 10 * s, cx, cy, 145 * s);
  mGrad.addColorStop(0, '#dbd6bd');
  mGrad.addColorStop(1, '#a9a38b');
  ctx.fillStyle = mGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 142 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4 * s;
  ctx.strokeStyle = '#5c5844';
  ctx.stroke();

  ctx.fillStyle = '#333022';
  ctx.font = `700 ${Math.round(44 * s)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('25·1·2027', cx, cy - 16 * s);

  ctx.font = `600 ${Math.round(22 * s)}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = '#474332';
  ctx.fillText('TEMPUS FUGIT', cx, cy + 32 * s);

  bctx.fillStyle = '#c8c8c8';
  bctx.beginPath();
  bctx.arc(cx, cy, 140 * s, 0, Math.PI * 2);
  bctx.fill();
  bctx.fillStyle = '#1f1f1f';
  bctx.font = `700 ${Math.round(44 * s)}px Georgia, serif`;
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.fillText('25·1·2027', cx, cy - 16 * s);
  bctx.font = `600 ${Math.round(22 * s)}px Georgia, serif`;
  bctx.fillText('TEMPUS FUGIT', cx, cy + 32 * s);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createKnurlBumpTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < w; x++) {
    const v = Math.floor(128 + 110 * Math.sin((x / w) * Math.PI * 2 * 96));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#132419');

  const panelGeo = new THREE.PlaneGeometry(8, 8);
  const warmMat = new THREE.MeshBasicMaterial({ color: '#f3ecd2', side: THREE.DoubleSide });
  const greenMat = new THREE.MeshBasicMaterial({ color: '#5b8a62', side: THREE.DoubleSide });
  const softMat = new THREE.MeshBasicMaterial({ color: '#cfd8be', side: THREE.DoubleSide });

  const topLight = new THREE.Mesh(panelGeo, warmMat);
  topLight.position.set(-4, 6, 5);
  topLight.lookAt(0, 0, 0);
  envScene.add(topLight);

  const sideLight = new THREE.Mesh(panelGeo, greenMat);
  sideLight.position.set(6, 1, -2);
  sideLight.lookAt(0, 0, 0);
  envScene.add(sideLight);

  const frontFill = new THREE.Mesh(panelGeo, softMat);
  frontFill.position.set(3, 3, 6);
  frontFill.lookAt(0, 0, 0);
  envScene.add(frontFill);

  const rt = pmrem.fromScene(envScene, 0.04);
  panelGeo.dispose();
  warmMat.dispose();
  greenMat.dispose();
  softMat.dispose();
  pmrem.dispose();
  return rt.texture;
}

function formatLiveClock(date: Date): string {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const day = date.getDate();
  const month = date.toLocaleDateString('en-GB', { month: 'long' });
  const year = date.getFullYear();
  const time = date.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return `${weekday}, ${day} ${month} ${year}, ${time}`;
}

function getCountdownParts(nowMs: number) {
  const diff = Math.max(0, TARGET_DATE_MS - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hrs: String(hrs).padStart(2, '0'),
    min: String(min).padStart(2, '0'),
    sec: String(sec).padStart(2, '0'),
  };
}

function SplitFlapUnit({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      <div className="relative flex h-[48px] min-w-[46px] items-center justify-center rounded-[5px] border border-[#8d9986]/70 bg-gradient-to-b from-[#162d21] via-[#0e2118] to-[#13291e] px-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.45)] sm:h-[60px] sm:min-w-[60px] sm:px-2">
        <span className="font-mono text-[24px] font-semibold leading-none tracking-tight text-[#edf1df] tabular-nums sm:text-[32px]">
          {value}
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/55"
        />
      </div>
      <div className="flex flex-col items-center justify-center font-mono text-[9px] font-bold leading-[1.15] tracking-wider text-[#dfe4ce] sm:text-[10px]">
        {label.split('').map((ch, idx) => (
          <span key={idx}>{ch}</span>
        ))}
      </div>
    </div>
  );
}

export function DoomsdayPendulumWatch({
  compact = false,
  showSoundToggle = true,
  introDropPhysics = false,
  exiting = false,
  onReady,
}: {
  compact?: boolean;
  showSoundToggle?: boolean;
  introDropPhysics?: boolean;
  exiting?: boolean;
  onReady?: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const exitingRef = useRef(exiting);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    exitingRef.current = exiting;
  }, [exiting]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    return subscribeWatchClock(({ nowMs: syncedNow, soundOn: active }) => {
      setNowMs(syncedNow);
      setSoundOn(active);
    });
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 340;
    const isMobile = window.innerWidth < 640;
    const texSize = isMobile ? 512 : 1024;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglFailed(true);
      onReadyRef.current?.();
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    const updateCameraDistance = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.position.set(0, -0.35, w < 480 ? 12.2 : w < 640 ? 11.4 : 10.6);
      camera.updateProjectionMatrix();
    };
    updateCameraDistance(width, height);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const envMap = createStudioEnvMap(renderer);
    scene.environment = envMap;

    const ambient = new THREE.AmbientLight('#8fa88e', 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fff2d2', 2.4);
    keyLight.position.set(-4.5, 5.5, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#64b581', 1.25);
    rimLight.position.set(5, -1, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#d7e0c8', 0.75);
    fillLight.position.set(4, 2, 5);
    scene.add(fillLight);

    const dialTex = createDialTexture(texSize);
    const backTex = createBackCaseTextures(texSize);
    const knurlTex = createKnurlBumpTexture();

    const metalMat = new THREE.MeshStandardMaterial({
      color: '#cbc6ac',
      metalness: 0.88,
      roughness: 0.28,
      envMapIntensity: 1.15,
    });

    const knurlMat = new THREE.MeshStandardMaterial({
      color: '#c2bca1',
      metalness: 0.9,
      roughness: 0.34,
      bumpMap: knurlTex,
      bumpScale: 0.035,
      envMapIntensity: 1.1,
    });

    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      metalness: 0.15,
      roughness: 0.42,
    });

    const backPlateMat = new THREE.MeshStandardMaterial({
      map: backTex.map,
      bumpMap: backTex.bumpMap,
      bumpScale: 0.032,
      metalness: 0.84,
      roughness: 0.32,
      envMapIntensity: 1.1,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e8f5ee',
      transparent: true,
      opacity: 0.12,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });

    const handMat = new THREE.MeshStandardMaterial({
      color: '#e5dfc6',
      metalness: 0.92,
      roughness: 0.22,
    });

    const restPivotY = 3.6;
    const introDropOffset = 5.0;
    const pivot = new THREE.Group();
    pivot.position.set(0, introDropPhysics && !reducedMotion ? restPivotY + introDropOffset : restPivotY, 0);
    scene.add(pivot);

    const linkGeo = new THREE.TorusGeometry(0.11, 0.028, 8, 16);
    const startLinkIdx = introDropPhysics ? -22 : -4;
    for (let i = startLinkIdx; i < 8; i++) {
      const link = new THREE.Mesh(linkGeo, metalMat);
      link.position.y = -i * 0.17;
      link.scale.set(0.75, 1.35, 1);
      link.rotation.y = Math.abs(i) % 2 === 0 ? 0 : Math.PI / 2;
      pivot.add(link);
    }

    const watch = new THREE.Group();
    watch.position.set(0, -3.75, 0);
    pivot.add(watch);

    const segs = isMobile ? 56 : 96;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.095, 16, 40), metalMat);
    bow.position.set(0, 2.04, 0);
    watch.add(bow);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.5, 24), metalMat);
    stem.position.set(0, 1.62, 0);
    watch.add(stem);

    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 14), knurlMat);
    crown.scale.set(1.18, 0.68, 1.05);
    crown.position.set(0, 1.94, 0);
    watch.add(crown);

    const caseBand = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.56, segs, 1, true), knurlMat);
    caseBand.rotation.x = Math.PI / 2;
    watch.add(caseBand);

    const frontBezel = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.16, 22, segs), metalMat);
    frontBezel.position.z = 0.24;
    watch.add(frontBezel);

    const backBezel = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.14, 20, segs), metalMat);
    backBezel.position.z = -0.24;
    watch.add(backBezel);

    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.38, segs), dialMat);
    dial.position.z = 0.2;
    watch.add(dial);

    const glass = new THREE.Mesh(new THREE.SphereGeometry(1.4, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.18), glassMat);
    glass.rotation.x = Math.PI / 2;
    glass.scale.set(1, 1, 0.35);
    glass.position.z = -0.24;
    watch.add(glass);

    const backLid = new THREE.Mesh(new THREE.CircleGeometry(1.44, segs), backPlateMat);
    backLid.rotation.y = Math.PI;
    backLid.position.z = -0.3;
    watch.add(backLid);

    const makeHand = (len: number, tail: number, widthPx: number, z: number, hasRing = false) => {
      const grp = new THREE.Group();
      grp.position.z = z;
      const body = new THREE.Mesh(new THREE.BoxGeometry(widthPx, len + tail, 0.025), handMat);
      body.position.y = (len - tail) / 2;
      grp.add(body);
      if (hasRing) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(widthPx * 1.45, 0.018, 8, 20), handMat);
        ring.position.y = len * 0.68;
        grp.add(ring);
      }
      return grp;
    };

    const hourHand = makeHand(0.72, 0.16, 0.055, 0.235, true);
    const minuteHand = makeHand(1.06, 0.2, 0.038, 0.255, true);
    const secondHand = makeHand(1.22, 0.28, 0.018, 0.275, false);
    watch.add(hourHand, minuteHand, secondHand);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 20), metalMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.25;
    watch.add(cap);

    const subTop = new THREE.Group();
    subTop.position.set(0, 0.47, 0.22);
    const subTopBlade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.02), handMat);
    subTopBlade.position.y = 0.09;
    subTop.add(subTopBlade);
    watch.add(subTop);

    const subBot = new THREE.Group();
    subBot.position.set(0, -0.47, 0.22);
    const subBotBlade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.02), handMat);
    subBotBlade.position.y = 0.09;
    subBot.add(subBotBlade);
    watch.add(subBot);

    let spinY = 0;
    let spinVel = 0;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      container.style.cursor = 'grabbing';
      container.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      spinY += dx * 0.015;
      spinVel = dx * 0.0022;
    };
    const onPointerUp = () => {
      dragging = false;
      container.style.cursor = 'grab';
    };

    container.style.cursor = 'grab';
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 340;
      updateCameraDistance(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pause WebGL render loop automatically when scrolled offscreen or tab hidden
    let isInViewport = true;
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isInViewport = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(container);

    const clock = new THREE.Clock();
    let exitStartElapsed: number | null = null;
    let firstFrameRendered = false;
    let dropStartPerfMs: number | null = null;
    let signaledReady = false;
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isInViewport || document.hidden) return;

      if (!signaledReady) {
        signaledReady = true;
        onReadyRef.current?.();
      }

      const elapsed = clock.getElapsedTime();
      if (!reducedMotion) {
        if (introDropPhysics) {
          if (exitingRef.current) {
            if (exitStartElapsed === null) exitStartElapsed = elapsed;
            const fallT = elapsed - exitStartElapsed;
            pivot.position.y = restPivotY - 28 * fallT * fallT;
          } else if (!firstFrameRendered) {
            // Keep watch poised just above the top edge during shader warm-up frame
            pivot.position.y = restPivotY + introDropOffset;
            pivot.rotation.z = 0;
          } else {
            if (dropStartPerfMs === null) {
              dropStartPerfMs = performance.now();
            }
            const dropT = Math.max(0, (performance.now() - dropStartPerfMs) / 1000);
            const fallDuration = 0.62;
            if (dropT < fallDuration) {
              // Gravity drop from the top edge down to rest position
              const u = dropT / fallDuration;
              const eased = u * u;
              pivot.position.y = restPivotY + introDropOffset * (1 - eased);
              // Subtle forward pitch & gentle twist while falling
              watch.rotation.x = 0.22 * (1 - eased);
              pivot.rotation.z = Math.sin(dropT * 3.0) * 0.06;
            } else {
              // Flexible chain catch dip and soft damped rebounds around restPivotY
              const reboundT = dropT - fallDuration;
              const bounceDecay = Math.exp(-2.3 * reboundT);
              pivot.position.y = restPivotY - 0.95 * bounceDecay * Math.sin(7.2 * reboundT);
              // Soft follow-through tilt as the heavy watch catches its weight
              watch.rotation.x = -0.14 * bounceDecay * Math.cos(6.4 * reboundT);
              // Smoothly blend into a natural, lively pendulum sway
              const swingAmp = Math.min(1, reboundT / 0.8) * 0.16;
              pivot.rotation.z = Math.sin(dropT * 1.45) * swingAmp;
            }
          }
        } else {
          pivot.position.y = restPivotY;
          pivot.rotation.z = Math.sin(elapsed * 1.18) * 0.14;
          watch.rotation.x = Math.sin(elapsed * 0.72) * 0.04;
        }
      }

      if (!dragging) {
        spinY += spinVel;
        spinVel *= 0.94;
      }
      const idleTwist =
        introDropPhysics && !reducedMotion && firstFrameRendered && dropStartPerfMs !== null
          ? Math.sin(((performance.now() - dropStartPerfMs) / 1000) * 0.95) * 0.18
          : 0;
      watch.rotation.y = spinY + idleTwist;

      const now = new Date();
      const s = now.getSeconds() + now.getMilliseconds() / 1000;
      const m = now.getMinutes() + s / 60;
      const h = (now.getHours() % 12) + m / 60;

      hourHand.rotation.z = -(h / 12) * Math.PI * 2;
      minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
      secondHand.rotation.z = -(s / 60) * Math.PI * 2;
      subTop.rotation.z = -(m / 30) * Math.PI * 2;
      subBot.rotation.z = -(s / 60) * Math.PI * 2;

      renderer.render(scene, camera);
      firstFrameRendered = true;
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      dialTex.dispose();
      backTex.map.dispose();
      backTex.bumpMap.dispose();
      knurlTex.dispose();
      envMap.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [introDropPhysics]);

  const cd = nowMs !== null ? getCountdownParts(nowMs) : { days: '--', hrs: '--', min: '--', sec: '--' };
  const liveClockText = nowMs !== null ? formatLiveClock(new Date(nowMs)) : '\u00A0';

  return (
    <div className="relative flex w-full flex-col items-center justify-center select-none px-3">
      {/* 3D Interactive Hanging Watch Canvas (pan-y preserves vertical mobile scrolling) */}
      {webglFailed ? (
        <div className="my-6 flex h-[220px] w-[220px] flex-col items-center justify-center rounded-full border-4 border-[#cbc6ac]/70 bg-[#10291e] text-center shadow-2xl">
          <span className="font-serif text-lg font-bold tracking-widest text-[#e5dfcb]">
            25·1·2027
          </span>
          <span className="mt-1 font-serif text-xs tracking-[0.2em] text-[#b8c4ae]">
            TEMPUS FUGIT
          </span>
        </div>
      ) : (
        <div
          ref={mountRef}
          style={{ touchAction: 'pan-y' }}
          aria-label="Interactive 3D Ayaschya 27 Pendulum Stopwatch — swipe horizontally to spin 360 degrees"
          className={
            compact
              ? 'h-[310px] w-full max-w-[520px] sm:h-[380px]'
              : 'h-[320px] w-full max-w-[780px] sm:h-[440px] lg:h-[500px]'
          }
        />
      )}

      {/* Live Readout + Split-Flap Countdown */}
      <div className="-mt-2 flex flex-col items-center gap-2.5 pb-4 text-center sm:-mt-4 sm:gap-3">
        <p className="font-sans text-xs font-medium tracking-wide text-[#eef2e0]/95 sm:text-[15px]">
          {liveClockText}
        </p>

        <div className="flex items-center justify-center gap-2 sm:gap-4">
          <SplitFlapUnit value={cd.days} label="DAY" />
          <SplitFlapUnit value={cd.hrs} label="HRS" />
          <SplitFlapUnit value={cd.min} label="MIN" />
          <SplitFlapUnit value={cd.sec} label="SEC" />
        </div>

        <p className="font-sans text-xs tracking-wide text-[#e1e6d2]/85 sm:text-sm">
          left until Ayaschya 27 on 25 January 2027
        </p>

        {showSoundToggle && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setWatchSoundEnabled(!soundOn)}
              className="rounded-full border border-[#8e9b85]/80 bg-[#0d1f16]/75 px-4 py-2 font-sans text-xs font-medium text-[#eef2df] backdrop-blur-sm transition-colors hover:border-[#22F08C] hover:text-[#22F08C] sm:px-5"
            >
              {soundOn ? 'Turn ticking sound off' : 'Turn ticking sound on'}
            </button>
          </div>
        )}

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#a5b8a4]/75">
          Drag or swipe horizontally to inspect front, side &amp; engraved back
        </p>
      </div>
    </div>
  );
}
