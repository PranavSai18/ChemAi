import React, { useEffect, useRef } from 'react';

interface BeakerSVGProps {
  isReacting: boolean;
  isFinished: boolean;
  effectType?: string;
  effectColor?: string;
  resultColor?: string;
  baseLiquidColor?: string;
}

export function BeakerSVG({
  isReacting,
  isFinished,
  effectType,
  effectColor = '#ffffff',
  resultColor,
  baseLiquidColor = '#1a3a5a'
}: BeakerSVGProps) {
  const liquidRef = useRef<SVGRectElement>(null);
  const glowBlobRef = useRef<SVGEllipseElement>(null);
  const bubblesRef = useRef<SVGGElement>(null);
  const particlesRef = useRef<SVGGElement>(null);
  const flamesRef = useRef<SVGGElement>(null);
  const sparksRef = useRef<SVGGElement>(null);

  // Animation state
  const animFrame = useRef<number>(0);
  const animRunning = useRef<boolean>(false);
  
  // Clean up all DOM particles and cancel loops
  const stopAnim = () => {
    animRunning.current = false;
    if (animFrame.current) cancelAnimationFrame(animFrame.current);
    
    [bubblesRef, particlesRef, flamesRef, sparksRef].forEach(ref => {
      if (ref.current) ref.current.innerHTML = '';
    });
    
    if (glowBlobRef.current) {
      glowBlobRef.current.setAttribute('rx', '0');
      glowBlobRef.current.setAttribute('ry', '0');
      glowBlobRef.current.setAttribute('opacity', '0');
    }
  };

  // Map aiAnalysis.effect to animation types
  const startAnim = () => {
    stopAnim();
    if (!effectType) return;
    
    animRunning.current = true;
    
    const eff = effectType.toLowerCase();
    let mappedAnim = '';
    
    if (eff.includes('fire') || eff.includes('flame')) mappedAnim = 'fire';
    else if (eff.includes('bubble') || eff.includes('foam')) mappedAnim = 'bubble';
    else if (eff.includes('crystal') || eff.includes('precipitate')) mappedAnim = 'crystal';
    else if (eff.includes('spark') || eff.includes('explosion') || eff.includes('smoke')) mappedAnim = 'spark';
    else mappedAnim = 'bubble'; // fallback

    if (mappedAnim === 'fire') animateFire(effectColor);
    else if (mappedAnim === 'bubble') animateBubble(effectColor);
    else if (mappedAnim === 'crystal') animateCrystal(effectColor);
    else if (mappedAnim === 'spark') animateSpark(effectColor);
  };

  // Liquid level animation
  useEffect(() => {
    const liq = liquidRef.current;
    if (!liq) return;

    if (isReacting) {
      // Liquid draining / reacting state
      stopAnim();
      liq.setAttribute('fill', baseLiquidColor);
      let y = 240, targetY = 150;
      liq.setAttribute('y', y.toString());
      liq.setAttribute('opacity', '0.85');
      liq.setAttribute('height', (240 - y).toString());
      
      const step = () => {
        y -= 3;
        if (liq) {
          liq.setAttribute('y', y.toString());
          liq.setAttribute('height', (240 - y).toString());
        }
        if (y > targetY) animFrame.current = requestAnimationFrame(step);
      };
      animFrame.current = requestAnimationFrame(step);

    } else if (isFinished) {
      // Show effect, liquid stays at targetY, color might change
      if (resultColor) liq.setAttribute('fill', resultColor);
      liq.setAttribute('y', '150');
      liq.setAttribute('height', '90');
      liq.setAttribute('opacity', '0.85');
      startAnim();
      
    } else {
      // Idle / empty
      stopAnim();
      liq.setAttribute('opacity', '0');
    }

    return () => stopAnim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReacting, isFinished, effectType, effectColor, resultColor, baseLiquidColor]);

  // ---- ANIMATION LOGIC (Ported from Vanilla JS) ----

  const animateFire = (col: string) => {
    let flameArr: any[] = [];
    let bubbleArr: any[] = [];
    let tick = 0;

    const g = flamesRef.current;
    const bubs = bubblesRef.current;
    const blob = glowBlobRef.current;
    if (!g || !bubs || !blob) return;

    blob.setAttribute('cx', '100'); 
    blob.setAttribute('cy', '205');

    const spawnFlame = () => {
      const x = 70 + Math.random() * 60;
      const fl = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      fl.setAttribute('cx', x.toString()); 
      fl.setAttribute('cy', '155');
      fl.setAttribute('rx', (6 + Math.random() * 8).toString());
      fl.setAttribute('ry', (14 + Math.random() * 14).toString());
      fl.setAttribute('fill', col);
      fl.setAttribute('opacity', '0.85');
      fl.setAttribute('filter', 'url(#blur2)');
      const life = { el: fl, cx: x, cy: 155, vy: -(1.5 + Math.random() * 1.5), life: 0, maxLife: 30 + Math.random() * 20, rx: 6 + Math.random() * 8, ry: 14 + Math.random() * 14 };
      g.appendChild(fl);
      flameArr.push(life);
    };

    const spawnBubble = () => {
      const x = 55 + Math.random() * 90;
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x.toString()); 
      c.setAttribute('cy', '238');
      c.setAttribute('r', (2 + Math.random() * 3).toString());
      c.setAttribute('fill', 'none'); 
      c.setAttribute('stroke', '#80c0ff'); 
      c.setAttribute('stroke-width', '1'); 
      c.setAttribute('opacity', '0.6');
      bubs.appendChild(c);
      bubbleArr.push({ el: c, x, y: 238, vy: -(0.8 + Math.random() * 0.8), life: 0, maxLife: 60 + Math.random() * 30 });
    };

    const loop = () => {
      if (!animRunning.current) return;
      tick++;
      if (tick % 3 === 0) spawnFlame();
      if (tick % 5 === 0) spawnBubble();

      const pulse = 40 + Math.sin(tick * 0.1) * 12;
      blob.setAttribute('rx', pulse.toString()); 
      blob.setAttribute('ry', (pulse * 0.6).toString());
      blob.setAttribute('opacity', (0.7 + Math.sin(tick * 0.15) * 0.2).toString());

      flameArr = flameArr.filter(f => {
        f.life++;
        f.cy += f.vy;
        f.el.setAttribute('cy', f.cy.toString());
        const p = f.life / f.maxLife;
        f.el.setAttribute('opacity', ((1 - p) * 0.9).toString());
        f.el.setAttribute('ry', (f.ry * (1 - p * 0.4)).toString());
        if (f.life >= f.maxLife) { f.el.remove(); return false; }
        return true;
      });

      bubbleArr = bubbleArr.filter(b => {
        b.life++;
        b.y += b.vy;
        b.el.setAttribute('cy', b.y.toString());
        b.el.setAttribute('opacity', Math.max(0, 0.6 - b.life / b.maxLife).toString());
        if (b.life >= b.maxLife || b.y < 145) { b.el.remove(); return false; }
        return true;
      });

      animFrame.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const animateBubble = (col: string) => {
    let bubbleArr: any[] = [];
    let tick = 0;
    const bubs = bubblesRef.current;
    const blob = glowBlobRef.current;
    if (!bubs || !blob) return;

    blob.setAttribute('cx', '100'); 
    blob.setAttribute('cy', '210');
    blob.setAttribute('fill', `url(#glowGrad)`);

    const spawnBubble = () => {
      const x = 50 + Math.random() * 100;
      const r = 3 + Math.random() * 6;
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x.toString()); 
      c.setAttribute('cy', '240');
      c.setAttribute('r', r.toString());
      c.setAttribute('fill', 'none'); 
      c.setAttribute('stroke', col); 
      c.setAttribute('stroke-width', '1.2'); 
      c.setAttribute('opacity', '0.7');
      bubs.appendChild(c);
      bubbleArr.push({ el: c, x, y: 240, vy: -(0.6 + Math.random() * 1.2), vx: (Math.random() - 0.5) * 0.5, life: 0, maxLife: 70 + Math.random() * 40, r });
    };

    const loop = () => {
      if (!animRunning.current) return;
      tick++;
      if (tick % 2 === 0) spawnBubble();
      const pulse = 30 + Math.sin(tick * 0.08) * 8;
      blob.setAttribute('rx', pulse.toString()); 
      blob.setAttribute('ry', (pulse * 0.4).toString());
      blob.setAttribute('opacity', (0.5 + Math.sin(tick * 0.12) * 0.1).toString());

      bubbleArr = bubbleArr.filter(b => {
        b.life++; b.y += b.vy; b.x += b.vx;
        b.el.setAttribute('cx', b.x.toString()); 
        b.el.setAttribute('cy', b.y.toString());
        b.el.setAttribute('opacity', Math.max(0, 0.7 - b.life / b.maxLife * 0.7).toString());
        if (b.life >= b.maxLife || b.y < 140) { b.el.remove(); return false; }
        return true;
      });
      animFrame.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const animateCrystal = (col: string) => {
    let tick = 0;
    const g = particlesRef.current;
    const blob = glowBlobRef.current;
    if (!g || !blob) return;

    blob.setAttribute('cx', '100'); 
    blob.setAttribute('cy', '210');
    let branches = 0;

    const spawnBranch = () => {
      if (branches > 28) return;
      branches++;
      const startX = 70 + Math.random() * 60;
      const startY = 235 - Math.random() * 70;
      const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.4;
      const len = 12 + Math.random() * 22;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', startX.toString()); 
      line.setAttribute('y1', startY.toString());
      line.setAttribute('x2', startX.toString()); 
      line.setAttribute('y2', startY.toString());
      line.setAttribute('stroke', col); 
      line.setAttribute('stroke-width', '1.2'); 
      line.setAttribute('opacity', '0.8');
      g.appendChild(line);

      let prog = 0;
      const grow = () => {
        if (!animRunning.current) return;
        prog = Math.min(1, prog + 0.04);
        line.setAttribute('x2', (startX + Math.cos(angle) * len * prog).toString());
        line.setAttribute('y2', (startY + Math.sin(angle) * len * prog).toString());
        if (prog < 1) requestAnimationFrame(grow);
        else {
          setTimeout(() => { if (animRunning.current) spawnBranch(); }, 120 + Math.random() * 200);
        }
      };
      grow();
    };

    for (let i = 0; i < 4; i++) setTimeout(() => { if (animRunning.current) spawnBranch(); }, i * 150);

    blob.setAttribute('fill', col);
    const loop = () => {
      if (!animRunning.current) return;
      tick++;
      const pulse = 20 + Math.sin(tick * 0.06) * 6;
      blob.setAttribute('rx', pulse.toString()); 
      blob.setAttribute('ry', (pulse * 0.4).toString());
      blob.setAttribute('opacity', (0.3 + Math.sin(tick * 0.1) * 0.1).toString());
      animFrame.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const animateSpark = (col: string) => {
    let sparkArr: any[] = [];
    let tick = 0;
    const g = sparksRef.current;
    const blob = glowBlobRef.current;
    if (!g || !blob) return;

    blob.setAttribute('cx', '100'); 
    blob.setAttribute('cy', '210');

    const spawnSpark = () => {
      const x = 80 + Math.random() * 40;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 3;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('stroke', col); 
      line.setAttribute('stroke-width', '1.5');
      line.setAttribute('opacity', '0.9');
      g.appendChild(line);
      sparkArr.push({ el: line, x, y: 165, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2, life: 0, maxLife: 20 + Math.random() * 15 });
    };

    const loop = () => {
      if (!animRunning.current) return;
      tick++;
      if (tick % 4 === 0) { for (let i = 0; i < 3; i++) spawnSpark(); }
      const pulse = 35 + Math.sin(tick * 0.1) * 10;
      blob.setAttribute('rx', pulse.toString()); 
      blob.setAttribute('ry', (pulse * 0.5).toString());
      blob.setAttribute('opacity', (0.6 + Math.sin(tick * 0.15) * 0.2).toString());

      sparkArr = sparkArr.filter(s => {
        s.life++;
        const px = s.x; const py = s.y;
        s.x += s.vx; s.y += s.vy; s.vy += 0.15;
        s.el.setAttribute('x1', px.toString()); 
        s.el.setAttribute('y1', py.toString());
        s.el.setAttribute('x2', s.x.toString()); 
        s.el.setAttribute('y2', s.y.toString());
        s.el.setAttribute('opacity', Math.max(0, 1 - s.life / s.maxLife).toString());
        if (s.life >= s.maxLife) { s.el.remove(); return false; }
        return true;
      });
      animFrame.current = requestAnimationFrame(loop);
    };
    loop();
  };

  return (
    <div className="beaker-svg-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
      <svg id="beaker" viewBox="0 0 200 260" width="100%" height="100%" style={{ maxHeight: '300px' }} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="beakerClip">
            <path d="M42,40 L42,220 Q42,240 62,240 L138,240 Q158,240 158,220 L158,40 Z"/>
          </clipPath>
          <radialGradient id="glowGrad" cx="50%" cy="70%" r="50%">
            <stop offset="0%" stopColor="#ff6600" stopOpacity="0.9"/>
            <stop offset="60%" stopColor="#ff2200" stopOpacity="0.5"/>
            <stop offset="100%" stopColor="#000" stopOpacity="0"/>
          </radialGradient>
          <filter id="blur2"><feGaussianBlur stdDeviation="3"/></filter>
          <filter id="blur4"><feGaussianBlur stdDeviation="6"/></filter>
        </defs>

        {/* beaker glass body */}
        <path d="M38,30 L38,222 Q38,244 62,244 L138,244 Q162,244 162,222 L162,30 Z" fill="none" stroke="#4a6080" strokeWidth="2.5" opacity="0.7"/>
        {/* beaker rim */}
        <rect x="30" y="22" width="140" height="12" rx="4" fill="none" stroke="#4a6080" strokeWidth="2" opacity="0.7"/>
        {/* glass shine */}
        <line x1="48" y1="35" x2="48" y2="230" stroke="#7090b0" strokeWidth="1" opacity="0.15"/>

        {/* liquid layer */}
        <rect ref={liquidRef} id="liquid" x="39" y="240" width="122" height="0" clipPath="url(#beakerClip)" fill="#1a3a5a" opacity="0"/>

        {/* glow blob */}
        <ellipse ref={glowBlobRef} id="glowBlob" cx="100" cy="210" rx="0" ry="0" fill="url(#glowGrad)" filter="url(#blur4)" opacity="0" clipPath="url(#beakerClip)"/>

        {/* bubbles group */}
        <g ref={bubblesRef} id="bubbles"></g>
        {/* particles group */}
        <g ref={particlesRef} id="particles"></g>
        {/* flames group */}
        <g ref={flamesRef} id="flames"></g>
        {/* sparks group */}
        <g ref={sparksRef} id="sparks"></g>
      </svg>
    </div>
  );
}
