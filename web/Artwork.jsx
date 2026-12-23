import React from "react";

const symbols = {
  find:"M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5",
  trends:"M3 3v18h18M8 17v-4m5 4V8m5 9V4",
  map:"M5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm14 4a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 7l8 2M6 9l1 6m4 1 5-4",
  lab:"M9 3h6M10 3v7l-6 9a1.4 1.4 0 0 0 1 2h14a1.4 1.4 0 0 0 1-2l-6-9V3M7 15h10",
  school:"M2 9l10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20",
  people:"M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm4-3a3.5 3.5 0 0 1 0 6.5m1 4a5 5 0 0 1 5 5V21",
  folder:"M2 8V5a1 1 0 0 1 1-1h6l2 3h10a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8Zm1 2h18",
  book:"M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  plant:"M12 21v-7q0-10 9-11 1 10-9 11ZM12 18Q12 8 3 9q-1 9 9 9Zm-5 3h10",
  grade:"M2 9l10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v7",
  shield:"M12 2Q8 5 4 5v6q0 7 8 11 8-4 8-11V5q-4 0-8-3ZM9 12l2 2 4-5",
  arrow:"M4 12h16m-6-6 6 6-6 6",
  diagonal:"M5 19 19 5M6 5h13v13",
  save:"M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z",
  printer:"M6 8V3h12v5M6 17H3V9h18v8h-3m-12-3h12v7H6Zm11-3h1",
  reset:"M3 4v6h6M4 9a9 9 0 1 1 0 7",
  sliders:"M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8Zm5 10h4v4h-4Z",
  down:"m6 9 6 6 6-6"
};

export function Icon({name,size=18}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={symbols[name]}/>
  </svg>;
}

export function Brand() {
  return <svg width="39" height="38" viewBox="0 0 40 39" aria-hidden="true">
    <path fill="#1955c7" d="M0 10 20 1l20 9-20 9zM4 15l14 6.5v15L4 30z"/>
    <path fill="#397afa" d="M36 15 22 21.5v15L36 30Z"/>
    <path d="M39 10v12" stroke="#1955c7" strokeWidth="2"/>
  </svg>;
}

// A stylized campus in the Abbottabad hills. Keep repeated architectural details
// and tree silhouettes in the SVG so the panorama scales cleanly on large screens.
const repeat = (count,draw) => Array.from({length:count},(_,i)=>draw(i));
function Wing({x,scale=1}) {
  return <g transform={`translate(${x} 0) scale(${scale} 1)`}>
    <path fill="#c0daef" d="M0 180h162v90H0z"/>
    <path fill="#467bb1" d="M0 176h153l13 9H0z"/>
    <path fill="#eff7ff" d="M0 185h164v4H0zm0 31h163v4H0zm0 31h163v4H0z"/>
    {repeat(8,i=><g key={i} transform={`translate(${20*i+4} 0)`}>
      <path fill="#f2f8ff" d="M0 189h3v80H0z"/>
      <path fill="#4675a6" d="M5 196h11v17H5zm0 31h11v17H5zm0 31h11v10H5z"/>
      <path fill="#a1c9e8" d="M10 196h1v17h-1zm0 31h1v17h-1z"/>
    </g>)}
  </g>;
}

function Campus() {
  return <g>
    <Wing x={453} scale={-1}/><Wing x={525} scale={0.8}/>
    <path d="M469 154h47v106h-47z" fill="#97bfe1"/>
    <path d="M462 64V25" stroke="#255b92" strokeWidth="2"/>
    <path d="M463 26q8-4 17 0t17 0v17q-9 4-17 0t-17 0Z" fill="#216984"/>
    <path d="M463 26l5-1v17l-5 1Z" fill="white"/>
    <path d="M486 33a5 5 0 1 1-7-1 4.4 4.4 0 0 0 7 1" fill="white"/>
    <path d="M432 93h80v166h-80Z" fill="#eaf5fe"/>
    <path d="M491 93h21v166h-21Z" fill="#80acd3"/>
    <path d="M427 91l35-34 35 34Z" fill="#4d81b8"/>
    <path d="M462 57l24 6 31 28h-20Z" fill="#275b98"/>
    <path fill="#2c619e" d="M425 92h94v5h-94zm0 61h94v6h-94z"/>
    <path fill="#fff" d="M426 97h70v4h-70zm0 62h70v4h-70z"/>
    <path fill="#507ead" d="M496 108h10v37h-10zm0 59h10v51h-10z"/>
    <circle cx="461" cy="126" r="20" fill="#396faa"/>
    <circle cx="461" cy="126" r="16.7" fill="#f7fbff"/>
    {repeat(12,i=><path key={i} transform={`rotate(${i*30} 461 126)`} d="M461 111v2.8" stroke="#286297" strokeWidth="1.3"/>)}
    <path d="M452 121l9 5 6-10" stroke="#174979" strokeWidth="2" fill="none"/>
    {repeat(3,i=><path key={i} transform={`translate(${i*16} 0)`} d="M440 204v-31a5 5 0 0 1 10 0v31Z" fill="#457ab1"/>)}
    <path d="M400 220h154l-28-20h-72Z" fill="#376ea9"/>
    <path d="M400 220h124v46H400Z" fill="#f4faff"/>
    <path d="M524 220h30v46h-30Z" fill="#719fcc"/>
    <path d="M393 220l68-31 68 31Z" fill="#f6fbff" stroke="#36679d" strokeWidth="4"/>
    <path d="M424 214l37-17 37 17Z" fill="#add0ea"/>
    {repeat(5,i=><path key={i} transform={`translate(${i*23} 0)`} d="M406 268v-30a9 9 0 0 1 18 0v30Z" fill="#34669d"/>)}
  </g>;
}

function Grove({start,count,step,height,base,tone}) {
  return <g fill={tone}>
    {repeat(count,i=>{
      const x = start+i*step, h = height*(.4+.6*Math.cos(i*4.8+x)**2);
      return <use key={i} href="#fir" transform={`translate(${x} ${base}) scale(${h/100})`}/>;
    })}
  </g>;
}

export const Landscape = React.memo(function Landscape() {
  return <svg className="landscape" viewBox="0 0 850 320" aria-hidden="true">
    <defs>
      <path id="fir" d="M-1 0v-11l-18 4 5-7-10 3 12-14-7 2 8-10-9 3 11-15-8 3 10-15-7 3 9-16-6 3 7-12-4 1 6-12-2 1 4-11 5 17-2-1 6 14-4-2 8 16-6-3 9 16-6-1 8 13-8-3 11 16-7-3 11 15-9-2 8 10-10-2 4 5-16-3V0Z"/>
      <linearGradient id="mist"><stop stopColor="#eef5ff"/><stop offset=".35" stopColor="#eef5ff" stopOpacity="0"/></linearGradient>
    </defs>
    <circle cx="323" cy="96" r="42" fill="#ffd893"/>
    <path d="M169 71h138l-18-3q-8-12-21-6-12-25-38-4-22-3-26 8Zm347-17h164l-29-4q-8-11-23-6-20-31-46-4-17-5-22 8Z" fill="#fff" opacity=".84"/>
    <path d="M0 208 47 169 83 151 113 132 145 123 194 94 229 112 253 116 300 143 339 129 370 114 414 125 533 91 567 100 629 68 664 75 706 51 752 72 850 44V320H0Z" fill="#c2dcf6"/>
    <path d="m122 145 72-51-15 24 14-5-31 29Zm455-40 52-37-12 16 17-3-17 16Zm78-21 51-33-12 17 19-2-37 32Z" fill="#deedfc"/>
    <path d="M0 186 88 143l77 33 40-18 34-6 38-15 18-1 36-17 22 11 37 3 43 12 131-15 68-24 32 2 70-19 57 15 59-13V320H0Z" fill="#a1c6ee"/>
    <path d="M0 160 76 176 123 159 149 162 191 146 216 151 269 179 313 190 393 168 456 181 546 155 573 151 620 128 699 142 788 118 850 150V320H0Z" fill="#84b0dd"/>
    <Grove start={185} count={95} step={6} base={233} height={67} tone="#6c9dcd"/>
    <Grove start={552} count={38} step={9} base={224} height={112} tone="#558abf"/>
    <path d="M0 236q167-53 331-25l519-12v121H0Z" fill="#568bbf"/>
    <Campus/>
    <Grove start={97} count={26} step={9} base={277} height={85} tone="#487eb4"/>
    <Grove start={610} count={24} step={12} base={284} height={145} tone="#31659e"/>
    <Grove start={239} count={6} step={14} base={282} height={135} tone="#32679e"/>
    <path d="M0 260Q160 233 280 249t322-4l248-38v113H0Z" fill="#2e6096"/>
    <Grove start={648} count={13} step={16} base={300} height={211} tone="#204c84"/>
    <Grove start={318} count={9} step={10} base={285} height={68} tone="#24588c"/>
    <path d="M356 71q7-1 10 5 3-8 10-8m-1-18q6-1 8 4 3-6 8-6m-67-6q5-1 8 4 2-6 7-6" fill="none" stroke="#4974a8" strokeWidth="1.8" strokeLinecap="round"/>
    <path fill="url(#mist)" d="M0 0h850v320H0z"/>
  </svg>;
});
