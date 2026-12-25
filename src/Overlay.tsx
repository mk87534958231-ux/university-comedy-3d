import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {FONT} from './textures';

export const SHOTS = [
  {from: 0, to: 495, pill: '01 · చిన్న COLLEGE'},
  {from: 495, to: 1005, pill: '02 · ACADEMIC BLOCK'},
  {from: 1005, to: 1410, pill: '03 · 38°C vs 16°C'},
  {from: 1410, to: 1815, pill: '04 · MEGA CAMPUS'},
  {from: 1815, to: 2160, pill: '05 · FINAL RESULT'},
];

/** [start frame, end frame, text]. *word* = orange highlight. Edit to match your voiceover. */
export const CAPTIONS: [number, number, string][] = [
  [0, 165, 'ఒక *చిన్న college*... కేవలం 100 seats'],
  [165, 330, 'కానీ students ఏమో *10,000* మంది!'],
  [330, 495, 'Funds అడిగితే... *ZERO budget*'],
  [495, 665, 'అయినా సరే *5 floors* Academic Block లేచింది'],
  [665, 835, 'Semester results వస్తే... అంతా *FAIL!*'],
  [835, 1005, 'Supply fees తో *₹ వర్షం* మొదలైంది'],
  [1005, 1140, 'Classroom లో *38°C* మంట, తిరగని గాలి'],
  [1140, 1275, 'మధ్యలో ఒక్క *brick wall* అంతే'],
  [1275, 1410, 'Principal cabin లో మాత్రం *16°C AC!*'],
  [1410, 1610, 'చూస్తుండగానే *MEGA UNIVERSITY* అయింది'],
  [1610, 1815, 'పెద్ద *gate*, college *bus*, పెద్ద campus'],
  [1815, 1980, 'మరి student కి చివరికి ఏం దొరికింది?'],
  [1980, 2160, 'చేతిలో *TC*... ఇంకా *4 supplies* pending!'],
];

const pill: React.CSSProperties = {fontFamily: FONT, fontWeight: 800, borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(0,0,0,0.28)'};

export const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const shot = SHOTS.find((s) => f >= s.from && f < s.to)!;
  const cap = CAPTIONS.find((c) => f >= c[0] && f < c[1]);
  const count = Math.round(interpolate(f, [30, 390], [100, 10000], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{...pill, marginTop: 70, background: 'rgba(28,22,18,0.86)', color: '#fff', fontSize: 38, padding: '10px 38px'}}>{shot.pill}</div>
      {f < 495 && (
        <>
          <div style={{...pill, marginTop: 30, background: '#fff8ea', color: '#2b1d10', fontSize: 58, padding: '10px 44px'}}>{count.toLocaleString('en-US')} STUDENTS</div>
          {f > 300 && <div style={{...pill, marginTop: 28, background: '#c3242b', color: '#fff', fontSize: 40, padding: '10px 36px'}}>FUNDS: ₹0 • NO BUDGET</div>}
        </>
      )}
      {cap && (
        <div style={{position: 'absolute', bottom: 190, left: 60, right: 60, display: 'flex', justifyContent: 'center'}}>
          <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 54, lineHeight: 1.7, textAlign: 'center', color: '#fff', background: 'rgba(22,16,12,0.8)', borderRadius: 32, padding: '16px 40px', transform: `translateY(${interpolate(f - cap[0], [0, 7], [18, 0], {extrapolateRight: 'clamp'})}px)`}}>
            {cap[2].split('*').map((s, i) => <span key={i} style={{color: i % 2 ? '#ff9b2f' : '#fff'}}>{s}</span>)}
          </div>
        </div>
      )}
    </div>
  );
};
