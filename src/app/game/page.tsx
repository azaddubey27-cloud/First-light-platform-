'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';

type Thing = { x:number; y:number; lane:number; kind:'coin'|'obstacle'; size:number; spin:number };
const W=900, H=440, LANES=[300,450,600];

export default function RoadRunnerGame({embedded=false}:{embedded?:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const frame=useRef(0), playing=useRef(false), lane=useRef(1), things=useRef<Thing[]>([]);
  const score=useRef(0), coins=useRef(0), speed=useRef(5), last=useRef(0), spawn=useRef(0);\n  const audio=useRef<AudioContext|null>(null), muted=useRef(false);\n  const [soundOn,setSoundOn]=useState(true);\n  const sfx=useCallback((kind:'coin'|'hit'|'start')=>{if(muted.current)return;try{const A=window.AudioContext||(window as any).webkitAudioContext;if(!audio.current)audio.current=new A();const a=audio.current;if(a.state==='suspended')void a.resume();const o=a.createOscillator(),v=a.createGain();o.connect(v);v.connect(a.destination);o.type=kind==='hit'?'sawtooth':'sine';o.frequency.setValueAtTime(kind==='coin'?880:kind==='hit'?170:520,a.currentTime);o.frequency.exponentialRampToValueAtTime(kind==='coin'?1320:kind==='hit'?65:780,a.currentTime+.13);v.gain.setValueAtTime(.0001,a.currentTime);v.gain.exponentialRampToValueAtTime(.12,a.currentTime+.015);v.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.18);o.start();o.stop(a.currentTime+.19);}catch{}},[]);
  const [shownScore,setShownScore]=useState(0),[shownCoins,setShownCoins]=useState(0),[running,setRunning]=useState(false),[over,setOver]=useState(false);
  const move=useCallback((d:number)=>{lane.current=Math.max(0,Math.min(2,lane.current+d));},[]);
  const start=()=>{sfx('start');score.current=0;coins.current=0;speed.current=5;lane.current=1;things.current=[];spawn.current=0;last.current=0;playing.current=true;setShownScore(0);setShownCoins(0);setOver(false);setRunning(true);};
  useEffect(()=>{
    const c=canvas.current,ctx=c?.getContext('2d'); if(!c||!ctx)return;
    const draw=(t:number)=>{
      const dt=Math.min(2,(t-(last.current||t))/16.67);last.current=t;
      ctx.clearRect(0,0,W,H);
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#91b7a1');g.addColorStop(1,'#527b65');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#d9d3b9';ctx.fillRect(210,0,480,H);\n      ctx.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<18;i++){const y=(i*37+(t/3)%37)%H;ctx.fillRect(255,y,390,2);}
      ctx.fillStyle='#333b3d';ctx.fillRect(235,0,430,H);
      ctx.strokeStyle='#f8edc8';ctx.lineWidth=5;ctx.setLineDash([28,25]);ctx.lineDashOffset=-(t/8)%53;
      ctx.beginPath();ctx.moveTo(378,0);ctx.lineTo(378,H);ctx.moveTo(522,0);ctx.lineTo(522,H);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#f2dca1';ctx.fillRect(245,0,5,H);ctx.fillRect(655,0,5,H);
      ctx.fillStyle='#294d36';for(let i=0;i<12;i++){const y=(i*49+(t/5)%49)%H;ctx.beginPath();ctx.arc(95+(i%2)*55,y,18,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(755+(i%2)*45,y,20,0,Math.PI*2);ctx.fill();}
      if(playing.current){
        speed.current=Math.min(15,5+score.current/180);
        spawn.current+=dt;
        if(spawn.current>Math.max(24,68-speed.current*3)){spawn.current=0;const l=Math.floor(Math.random()*3);things.current.push({x:LANES[l],y:-35,lane:l,kind:Math.random()<.43?'coin':'obstacle',size:Math.min(1.65,1+score.current/1300),spin:0});}
        things.current=things.current.filter(o=>o.y<H+50);
        for(const o of things.current){o.y+=speed.current*dt;o.spin+=.08*dt;
          if(o.kind==='coin'){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.spin);ctx.fillStyle='#ffd34e';ctx.strokeStyle='#fff2b0';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#9a6514';ctx.font='bold 15px Arial';ctx.textAlign='center';ctx.fillText('$',0,5);ctx.restore();}
          else {ctx.font=`${Math.round(34*o.size)}px serif`;ctx.textAlign='center';ctx.fillText(o.size>1.2?'🪨':'🚧',o.x,o.y+12);}
          if(o.lane===lane.current&&o.y>H-118&&o.y<H-45){
            if(o.kind==='coin'){sfx('coin');coins.current++;score.current+=10;o.y=H+100;setShownCoins(coins.current);}
            else {sfx('hit');playing.current=false;setOver(true);setRunning(false);}
          }
        }
        score.current+=speed.current*dt*.12;
        setShownScore(Math.floor(score.current));
      }
      const x=LANES[lane.current];
      ctx.textAlign='center';ctx.font='54px serif';ctx.fillText('🏃',x,H-70);
      ctx.font='48px serif';ctx.fillText('🐕',x,H-15);
      ctx.fillStyle='rgba(12,25,30,.7)';ctx.fillRect(20,16,185,48);ctx.fillStyle='white';ctx.font='bold 20px Arial';ctx.textAlign='left';ctx.fillText('SCORE  '+Math.floor(score.current),34,47);
      if(!playing.current){ctx.fillStyle='rgba(8,17,25,.62)';ctx.fillRect(0,0,W,H);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 34px Arial';ctx.fillText(over?'CAUGHT! GAME OVER':'DOG DASH',W/2,H/2-10);ctx.font='18px Arial';ctx.fillText(over?'Tap PLAY AGAIN to beat your score':'Dodge barriers and collect coins',W/2,H/2+27);}
      frame.current=requestAnimationFrame(draw);
    };
    frame.current=requestAnimationFrame(draw);
    const key=(e:KeyboardEvent)=>{if(['ArrowLeft','a','A'].includes(e.key)){e.preventDefault();move(-1);}if(['ArrowRight','d','D'].includes(e.key)){e.preventDefault();move(1);}if(e.key===' '&&!playing.current){e.preventDefault();start();}};
    window.addEventListener('keydown',key);
    return()=>{cancelAnimationFrame(frame.current);window.removeEventListener('keydown',key);};
  },[move]);
  return <>{!embedded&&<Header locale="en"/>}<main className={embedded?'container game-page game-embedded':'container game-page'}>{!embedded&&<Link href="/">← Back to First Light</Link>}<div className="game-intro"><label>FIRST LIGHT ARCADE</label><h1>Dog Dash</h1><p>A cheeky dog is chasing a runner down the road. Dodge the barriers, collect coins and see how long you can survive.</p></div><div className="game-scorebar"><div><small>SCORE</small><strong>{shownScore}</strong></div><div><small>COINS</small><strong>🪙 {shownCoins}</strong></div><div><small>PACE</small><strong>{Math.min(15,5+Math.floor(shownScore/180))}</strong></div></div><div className="game-board"><canvas ref={canvas} width={W} height={H} aria-label="Dog Dash running game"/></div><div className="game-actions"><button onClick={start}>{running?'RESTART':over?'PLAY AGAIN':'START GAME'}</button><button className="sound-toggle" onClick={()=>{muted.current=!muted.current;setSoundOn(!muted.current);if(!muted.current)sfx('start');}} aria-pressed={soundOn}>{soundOn?'🔊 SOUND ON':'🔇 SOUND OFF'}</button><span>Use ← → arrow keys or A / D. On mobile, use the lane buttons.</span></div><div className="game-mobile-controls"><button onClick={()=>move(-1)} aria-label="Move left">← LEFT</button><button onClick={()=>move(1)} aria-label="Move right">RIGHT →</button></div><p className="game-tip">The game speeds up over time. Obstacles grow larger as your score rises. Every coin adds 10 points.</p></main><style jsx>{`
.game-page{padding:28px 0 60px;max-width:980px}.game-embedded{padding:8px 0 18px;max-width:100%}.game-embedded .game-intro{padding:4px 0 8px}.game-embedded .game-intro h1{font-size:30px}.game-embedded .game-scorebar{margin:8px auto}.game-embedded .game-board{border-width:3px}.game-embedded .game-tip{margin:8px 0}.game-intro{text-align:center;padding:25px 0 12px}.game-intro label{font-size:10px;letter-spacing:2px;color:#b48b4c;font-weight:800}.game-intro h1{font:800 44px Georgia;margin:8px}.game-intro p{color:#6c7785;font-size:14px;max-width:600px;margin:0 auto}.game-scorebar{display:flex;justify-content:center;gap:12px;margin:20px auto}.game-scorebar div{background:white;border:1px solid #e4e7eb;padding:10px 25px;min-width:110px;text-align:center}.game-scorebar small,.game-scorebar strong{display:block}.game-scorebar small{font-size:9px;letter-spacing:1px;color:#78828e}.game-scorebar strong{font-size:22px;margin-top:3px}.game-board{border:5px solid #172a3c;border-radius:12px;overflow:hidden;background:#243a32;box-shadow:0 12px 35px #172a3c20}.game-board canvas{width:100%;height:auto;display:block}.game-actions{display:flex;align-items:center;justify-content:center;gap:16px;margin:18px 0}.game-actions button,.game-mobile-controls button{border:0;background:#172a3c;color:white;padding:13px 22px;font-weight:800;letter-spacing:.6px;cursor:pointer;border-radius:5px}.game-actions span,.game-tip{font-size:11px;color:#78828e}.game-actions .sound-toggle{background:#e9edf1;color:#24384b;border:1px solid #d4dce4}.game-mobile-controls{display:flex;justify-content:center;gap:15px}.game-mobile-controls button{min-width:125px;background:#b48b4c}.game-tip{text-align:center;margin:18px 0}@media(max-width:600px){.game-intro h1{font-size:36px}.game-scorebar{gap:6px}.game-scorebar div{min-width:0;flex:1;padding:9px}.game-actions{flex-direction:column;gap:8px}.game-actions span{text-align:center}.game-mobile-controls button{flex:1}}`}</style></>;
}
