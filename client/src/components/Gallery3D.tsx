import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import * as THREE from 'three';
import { firstImage, small } from '../lib/format.ts';
import { orderIn } from '../lib/search.ts';
import { useCatalogue } from '../lib/store.tsx';

const SPACING = 11;

/** Loads one texture and releases it with the component; a failed image leaves a blank panel. */
function useTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let live = true, loaded: THREE.Texture | undefined;
    new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; loaded = t; if (live) { setTexture(t); invalidate(); } else t.dispose(); });
    return () => { live = false; loaded?.dispose(); };
  }, [url, invalidate]);
  return texture;
}

function Exhibit({ url, position, rotation, height, onOpen }: { url: string; position: [number, number, number]; rotation: number; height: number; onOpen: () => void }) {
  // Framed panels use the studio version; transparent cutouts are for coloured page layouts.
  const texture = useTexture(small(url.replace('-cut.webp', '.webp')));
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const image = texture?.image as HTMLImageElement | undefined;
  const ratio = image ? image.width / image.height : 0.75;
  const width = Math.min(height * ratio, height * 1.25);
  useFrame((_, dt) => { const g = ref.current; if (!g) return; const s = THREE.MathUtils.damp(g.scale.x, hover ? 1.06 : 1, 6, dt); g.scale.setScalar(s); });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group ref={ref} onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onOpen(); }} onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
        <mesh position={[0, 0, -0.06]}><boxGeometry args={[width + 0.18, height + 0.18, 0.08]} /><meshBasicMaterial color={hover ? '#c9a24a' : '#2a2a2e'} toneMapped={false} /></mesh>
        <mesh><planeGeometry args={[width, height]} /><meshBasicMaterial key={texture?.uuid ?? 'blank'} map={texture} color={texture ? '#ffffff' : '#e9e7e2'} toneMapped={false} /></mesh>
        {/* Hotspot marker */}
        <mesh position={[0, -height / 2 - 0.35, 0.02]}><ringGeometry args={[0.09, 0.13, 32]} /><meshBasicMaterial color="#c9a24a" toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

function Rig({ room, aspect }: { room: number; aspect: number }) {
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, pointer }, dt) => {
    // Narrow screens stand further back so the whole bay stays in view.
    // Portrait screens stack the pieces, so the camera only has to fit a narrow column.
    const distance = aspect < 1 ? Math.min(12, Math.max(8.4, 6.2 / aspect)) : 8.6 + Math.max(0, 1.4 - aspect) * 7;
    const z = -room * SPACING + distance;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 2.6, dt);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.7, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.2 + pointer.y * 0.3, 3, dt);
    // Looking slightly low lifts the exhibits clear of the caption.
    target.set(0, aspect < 1 ? -0.25 : -0.7, camera.position.z - distance);
    camera.lookAt(target);
  });
  return null;
}

function Scene({ room }: { room: number }) {
  const { collections, products } = useCatalogue();
  const navigate = useNavigate();
  const aspect = useThree((s) => s.size.width / s.size.height);
  const tight = aspect < 1;
  return (
    <>
      <color attach="background" args={['#0a0a0b']} />
      <fog attach="fog" args={['#0a0a0b', 12, 30]} />
      <gridHelper args={[240, 160, '#26262a', '#17171a']} position={[0, -3.1, -80]} />
      {collections.map((c, i) => {
        // Only the neighbouring bays are mounted, which keeps texture memory small.
        if (Math.abs(i - room) > 1) return null;
        const [a, b] = orderIn(c, products);
        // Narrow screens: the campaign above, two pieces side by side beneath it.
        const side = tight ? 1.35 : 4.4;
        return (
          <group key={c.slug} position={[0, 0, -i * SPACING]}>
            <Exhibit url={c.hero} position={[0, tight ? 1.1 : 0.1, 0]} rotation={0} height={tight ? 3.7 : 4.6} onOpen={() => navigate(`/collections/${c.slug}`)} />
            {a && <Exhibit url={firstImage(a)} position={[-side, tight ? -2.15 : -0.3, tight ? 0.2 : 0.8]} rotation={tight ? 0.12 : 0.55} height={tight ? 2.2 : 2.7} onOpen={() => navigate(`/product/${a.slug}`)} />}
            {b && <Exhibit url={firstImage(b)} position={[side, tight ? -2.15 : -0.3, tight ? 0.2 : 0.8]} rotation={tight ? -0.12 : -0.55} height={tight ? 2.2 : 2.7} onOpen={() => navigate(`/product/${b.slug}`)} />}
          </group>
        );
      })}
      <Rig room={room} aspect={aspect} />
    </>
  );
}

export default function Gallery3D({ onLost }: { onLost: () => void }) {
  const { collections, products } = useCatalogue();
  const [room, setRoom] = useState(0);
  const start = useRef<number | null>(null);
  const c = collections[room];
  const go = (d: number) => setRoom((r) => Math.max(0, Math.min(collections.length - 1, r + d)));
  useEffect(() => () => { document.body.style.cursor = ''; }, []);
  if (!c) return null;
  return (
    <div className="relative flex touch-pan-y flex-col overflow-hidden lg:block lg:h-[calc(100svh-14rem)] lg:min-h-[30rem]" tabIndex={0} aria-label="3D exhibition. Use left and right arrow keys to move between rooms."
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
      onPointerDown={(e) => { start.current = e.clientX; }} onPointerUp={(e) => { if (start.current !== null && Math.abs(e.clientX - start.current) > 60) go(e.clientX < start.current ? 1 : -1); start.current = null; }}>
      {/* Phones and tablets keep the caption below the exhibits; larger screens lay it over the floor. */}
      <div className="h-[72svh] min-h-[30rem] lg:h-full lg:min-h-0"><Canvas dpr={[1, 1.75]} camera={{ fov: 45, position: [0, 0.2, 16] }} gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })}>
        <Scene room={room} />
      </Canvas></div>
      <div className="pointer-events-none px-4 py-4 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-linear-to-t lg:from-ink lg:via-ink/80 lg:to-transparent lg:pt-16">
        <div className="pointer-events-auto mx-auto flex max-w-4xl flex-wrap items-end justify-between gap-3">
          <div aria-live="polite"><p className="wide" style={{ color: c.theme.accent }}>Room {room + 1} of {collections.length}</p><h2 className="display text-3xl sm:text-5xl">{c.name}</h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 text-xs"><li><Link className="link" to={`/collections/${c.slug}`}>Enter collection</Link></li>{orderIn(c, products).slice(0, 2).map((p) => <li key={p.slug}><Link className="link" to={`/product/${p.slug}`}>{p.name}</Link></li>)}</ul></div>
          <div className="flex gap-2"><button type="button" className="btn !px-4" disabled={room === 0} onClick={() => go(-1)} aria-label="Previous room"><ChevronLeft size={16} /></button><button type="button" className="btn !px-4" disabled={room === collections.length - 1} onClick={() => go(1)} aria-label="Next room"><ChevronRight size={16} /></button></div>
        </div>
      </div>
    </div>
  );
}

