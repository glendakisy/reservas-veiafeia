/* Planta vista de cima: mesas e desenho de cada área */
const T=[];
const add=(a,n,x,y,o={})=>T.push({id:String(n),a,x,y,...o});
/* área interna (foto 1) */
add('interna',3,135,64,{noT:1});add('interna',2,195,64,{noT:1});add('interna',1,255,64,{noT:1});
add('interna',4,118,150,{noR:1});add('interna',5,152,150,{noL:1});
add('interna',6,50,190);add('interna',7,225,195);add('interna',8,325,245);
/* casa de vidro: bistrô (foto 2) e sofá (foto 3) */
[14,13,12,11,10,9].forEach((n,i)=>add('vidro',n,45+i*62,110,{bis:1,cap:2,round:1,noT:1,noB:1,zona:'Corredor mesa bistrô'}));
[22,21,20,19,18,17].forEach((n,i)=>add('vidro',n,45+i*62,216,{noB:1}));
/* área externa (foto 4) */
[[23,100],[24,165],[29,230],[30,300]].forEach(([n,x])=>add('externa',n,x,62));
[[25,150],[28,215],[31,280]].forEach(([n,x])=>add('externa',n,x,150));
[[26,165],[27,230]].forEach(([n,x])=>add('externa',n,x,222));
add('externa',16,300,222,{bis:1});add('externa',15,362,222,{bis:1});
const DECOR={
 interna:`<rect class="wall" x="6" y="6" width="388" height="288" rx="4"/>
  <rect x="100" y="12" width="190" height="20" rx="6" fill="#4a2a26"/><text class="zt2" x="195" y="22" style="fill:#e0c9b5">Sofá estofado · TV</text>
  <path d="M300 12h88v150h-34V46h-54z" class="zone"/><text class="zt" x="371" y="110" transform="rotate(90 371 110)">Balcão do bar</text>
  <rect x="2" y="40" width="10" height="80" fill="#8fd3ff" opacity=".8"/><text class="zt2" x="24" y="80" transform="rotate(-90 24 80)">Vidro</text>
  <rect x="18" y="232" width="26" height="26" fill="#3a3f4b"/><text class="zt2" x="31" y="270">Pilar</text>
  <rect x="140" y="288" width="80" height="12" fill="#141821"/><text class="zt2" x="180" y="292">Entrada</text>`,
 vidro:`<rect class="wall" x="8" y="8" width="384" height="268" rx="8"/>
  <rect x="10" y="10" width="380" height="58" fill="#1d212b"/><text class="zt" x="130" y="39">Entrada Véia Feia</text><image href="logo-bege.png" x="250" y="14" width="86" height="51" preserveAspectRatio="xMidYMid meet"/>
  <text class="zt2" x="200" y="148">Corredor · mesas bistrô pra 2 pessoas</text>
  <path d="M30 162h340" stroke="#4a5263" stroke-dasharray="4 4"/>
  <text class="zt2" x="200" y="176">Mesas no sofá</text>
  <rect x="10" y="246" width="380" height="20" rx="6" fill="#4a2a26"/><text class="zt2" x="200" y="256" style="fill:#e0c9b5">Sofá estofado</text>
  <text class="zt2" x="200" y="289">Rua</text>`,
 externa:`<rect x="0" y="0" width="400" height="22" fill="#3b2414"/><text class="zt2" x="230" y="11" style="fill:#ddc19c">Fachada da Véia Feia</text>
  <rect x="0" y="22" width="400" height="88" fill="#2b2226"/><rect x="0" y="110" width="400" height="148" fill="#23262c"/>
  <path d="M0 110h400" stroke="#e8e8e8" stroke-width="2"/>
  <rect x="0" y="258" width="400" height="42" fill="#0e1014"/><path d="M0 280h400" stroke="#f2c14e" stroke-width="2" stroke-dasharray="14 10"/><text class="zt2" x="200" y="268">Rua</text>
  <rect x="8" y="122" width="62" height="118" rx="8" fill="#6e2a2a"/><text class="zt" x="39" y="181" transform="rotate(-90 39 181)">Palco · show</text>
  <text class="zt2" x="360" y="34">Calçada</text><text class="zt2" x="360" y="122">Área do show</text>`
};
const HOR={0:'16h às 23h',1:'',2:'17h às 0h',3:'17h às 0h',4:'17h às 0h',5:'16h às 0h30',6:'16h às 0h30'};
