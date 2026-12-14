const paths={
  map:'<path d="M3 5L9 3 15 5 21 3V19L15 21 9 19 3 21ZM9 3V19M15 5V21"/>',
  save:'<path d="M3 4H17L21 8V21H3ZM8 4V10H15V4M8 21V15H16V21"/>',
  load:'<path d="M3 12V20H21V12M12 3V15M7 10L12 15 17 10"/>',

  sound:'<path fill="currentColor" d="M2 9Q2 7 4 7H7L12 3Q14 2 14 4V20Q14 22 12 21L7 17H4Q2 17 2 15Z" stroke="none"/><path d="M17 8Q20 12 17 16M20 5Q25 12 20 19"/>',
  mute:'<path fill="currentColor" d="M2 9Q2 7 4 7H7L12 3Q14 2 14 4V20Q14 22 12 21L7 17H4Q2 17 2 15Z" stroke="none"/><path d="m17 9 5 6m0-6-5 6"/>',
  help:'<path d="M6.8 7.2C7 1.3 17.6 1.5 17.6 7.4 17.6 11 12 11 12 15" stroke-width="3.7"/><circle fill="currentColor" stroke="none" cx="12" cy="20" r="2.2"/>',
  settings:'<path fill-rule="evenodd" fill="currentColor" stroke="none" d="M9 1H15L16 4L18 5L21 4 24 10 21 12V14L23 16 20 21 17 20 15.5 21 15 24H9L8 21 6 20 3 21 0 16 3 14V12L0 10 3 4 6 5 8 4ZM12 7.5A4.75 4.75 0 1 0 12 17A4.75 4.75 0 1 0 12 7.5"/>',
  log:'<rect x="5" y="3" width="16" height="19" rx="3"/><path d="M3 8H7M3 13H7M3 18H7M11 9H17M11 14H15"/>',
  center:'<path d="M8 3H5Q3 3 3 5V8M16 3H19Q21 3 21 5V8M8 21H5Q3 21 3 19V16M16 21H19Q21 21 21 19V16"/><circle cx="12" cy="12" r="4.3"/>',
  zoom:'<circle cx="10" cy="10" r="7"/><path d="M15.4 15.4L21 21M10 7V13M7 10H13"/>',
  flag:'<path fill="#ffd83d" stroke="none" d="M6 3Q10 0 15 3Q19 5 23 3V15Q19 17 15 15Q10 12 6 15Z"/><path d="M4 3V22" stroke="white" stroke-width="3"/>',
  close:'<path d="M5 5L19 19M19 5L5 19" stroke-width="3.6"/>',
  down:'<path d="M5 9L12 16L19 9" stroke-width="3.4"/>',
  user:'<circle cx="10" cy="6" r="5" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M0 19Q0 13 10 13Q20 13 20 19Q20 22 17 22H3Q0 22 0 19"/>',
  house:'<path fill="currentColor" stroke="none" d="M1 10L10 2Q12 0 14 2L23 10Q25 13 21 13H20V20Q20 22 18 22H14V15H10V22H6Q4 22 4 20V13H3Q-1 13 1 10"/>',
  speed:'<path d="M2 4L13 12L2 20ZM13 4L23 12L13 20Z" fill="currentColor" stroke="none"/>',
  coin:'<circle cx="12" cy="12.7" r="11" fill="#df7a0d" stroke="none"/><circle cx="12" cy="11.5" r="10" fill="#ffb410" stroke="#ffdb33" stroke-width="2"/><path d="M4 8Q6 3.7 11 3" stroke="#fff79e" stroke-width="1.8"/><path fill="#fff59b" stroke="none" d="M12 4.6L14 9L19 10L15.4 13.6L16.2 18.6L12 16L7.6 18.6L8.6 13.6L5 10L10 9Z"/>',
};
export const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ${name}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;

const pip=(x,y,r=4,c='#214875')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const diceArt=`<svg viewBox="0 0 100 100" aria-hidden="true">
<path fill="#af4c17" d="M15 22L46 10Q52 8 59 11L87 23Q94 26 94 34V68Q94 75 87 79L57 94Q51 97 45 94L12 78Q6 74 6 67V36Q6 26 15 22"/>
<path fill="#fff" d="M12 18L44 5Q50 2 57 5L88 18Q94 21 94 30V63Q94 70 87 74L56 89Q50 92 44 89L13 74Q6 70 6 63V30Q6 21 12 18"/>
<path fill="#d8e8ff" d="M54 42Q54 38 60 35L87 23Q93 21 93 30V62Q93 70 86 73L59 86Q54 88 54 82Z"/>
<path fill="#f4f7ff" d="M47 42Q47 38 41 35L14 23Q8 21 8 30V62Q8 69 15 72L42 86Q47 88 47 82Z"/>
<g transform="matrix(.94 0 0 .44 3 0)">${pip(50,45,11,'#ff4434')}</g>
<g transform="matrix(.83 .38 0 1 10 22)">${pip(12,12)}${pip(32,12)}${pip(12,33)}${pip(32,33)}${pip(22,22.5)}</g>
<g transform="matrix(.83 -.38 0 1 55 41)">${pip(11,34)}${pip(22,23)}${pip(33,12)}</g></svg>`;

const cube=`<rect x="-21" y="-20" width="42" height="45" rx="10" fill="#214275" opacity=".6"/><rect x="-21" y="-23" width="42" height="45" rx="10" fill="#b4d6fe"/><rect x="-21" y="-23" width="42" height="39" rx="10" fill="white"/>`;
export function itemIcon(type) {
  const bubble=(x,y,s,pink=false)=>`<g transform="translate(${x} ${y}) scale(${s})">
    ${pip(0,2,28,'#3d5eae')}${pip(0,0,28,'#f5faff')}${pip(0,0,25,pink?'#f397e1':'#40d8fe')}
    <path fill="${pink?'#ffcbe5':'#b3f8fc'}" d="M-23 5A23 23 0 0 1 21-8Q-10-9-23 5Z"/>
    <path fill="${pink?'#86ebff':'#ebadff'}" d="M-21 10Q1 25 23-3A23 23 0 0 1-21 10"/>
    <ellipse cx="-13" cy="-10" rx="8" ry="4.6" fill="white" transform="rotate(-43 -13 -10)"/>${pip(-2,-17,2.7,'white')}
    <path d="M10 17Q16 14 18 8" stroke="white" stroke-width="3.2" stroke-linecap="round" fill="none"/></g>`;
  const art={
    bubble:`${bubble(67,22,.58,true)}${bubble(36,47,1.04)}${bubble(71,56,.65,true)}
      ${pip(29,46,3.2)}${pip(44,46,3.2)}
      <path d="M33 53Q36 58 40 53" fill="none" stroke="#22436b" stroke-width="2.8" stroke-linecap="round"/>`,
    block:`<path d="M25 18L15 70H27L36 18M59 18L68 70H81L70 18" fill="#45507e" stroke="#37426b" stroke-width="3"/>
      ${pip(31,15,10,'#e25123')}${pip(65,15,10,'#e25123')}${pip(31,14,7,'#ffbc19')}${pip(65,14,7,'#ffbc19')}${pip(29,11,3,'#fff799')}${pip(63,11,3,'#fff799')}
      <rect x="6" y="26" width="84" height="33" rx="6" fill="#953515"/>
      <rect x="6" y="21" width="84" height="33" rx="6" fill="#ff6922" stroke="#ffbf35" stroke-width="3"/>
      <path d="M9 51L22 24H36L23 51ZM34 51L47 24H61L48 51ZM59 51L72 24H86L73 51Z" fill="#fffadd"/>
      <path d="M10 71H31M64 71H85" stroke="#293f66" stroke-width="9" stroke-linecap="round"/>`,
    guard:`<path d="M48 9Q63 19 82 21C81 46 76 66 48 80C20 66 15 46 14 21Q33 19 48 9Z" fill="#283d9d"/>
      <path d="M48 5Q63 15 82 17C81 42 76 62 48 76C20 62 15 42 14 17Q33 15 48 5Z" fill="#b2f4ff" stroke="#f2ffff" stroke-width="3"/>
      <path d="M48 13Q61 21 74 23Q72 54 48 67Q24 54 22 23Q35 21 48 13" fill="#2252c9"/>
      <path d="M48 13V67Q24 54 22 23Q35 21 48 13" fill="#3a97ff"/>
      <path d="M31 40L43 51 65 28" fill="none" stroke="#153b96" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M31 37L43 48 65 25" fill="none" stroke="#fff79c" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`,
    heal:`<g transform="rotate(-9 48 42)"><rect x="31" y="9" width="34" height="21" rx="6" fill="none" stroke="#3c5387" stroke-width="8"/>
      <rect x="10" y="26" width="76" height="50" rx="11" fill="#992d49"/>
      <rect x="10" y="20" width="76" height="50" rx="11" fill="#ff4059"/>
      <path d="M11 45H85V31Q85 22 76 22H20Q11 22 11 31Z" fill="#ff7880"/>
      <path d="M22 22V69M74 22V69" stroke="#ffe4b0" stroke-width="5"/>
      ${pip(48,45,19,'white')}<path d="M48 32V58M35 45H61" stroke="#ff4059" stroke-width="9"/></g>`,
    pardon:`<g transform="rotate(-11 48 42)">
      <rect x="9" y="21" width="78" height="49" rx="6" fill="#a8501d"/>
      <rect x="9" y="16" width="78" height="49" rx="6" fill="#ffc04a" stroke="#ffd680" stroke-width="3"/>
      <path d="M10 63L48 34 86 63Z" fill="#fff2bc"/>
      <path d="M10 21L43 46Q48 50 53 46L86 21" fill="#ffdf85" stroke="#d98418" stroke-width="4" stroke-linejoin="round"/>
      <path d="M10 17L43 39Q48 43 53 39L86 17Z" fill="#fff7cf"/>
      <path fill="#bb2550" d="M39 49L30 72 40 69 44 76 49 54 55 76 60 69 69 72 57 49Z"/>
      ${pip(49,47,16,'#ee3d36')}${pip(49,46,13,'#ffad19')}${pip(49,46,10,'#ffda4b')}
      <path fill="white" d="M49 37L52 43 59 44 54 49 55 55 49 52 43 55 44 49 39 44 46 43Z"/></g>`,
    triple:`<g transform="translate(47 23) rotate(7) scale(.79)">${cube}${pip(-10,-13)}${pip(10,6)}${pip(-10,6)}${pip(10,-13)}</g>
      <g transform="translate(27 51) rotate(-16) scale(.88)">${cube}${pip(-10,-13)}${pip(10,6)}${pip(0,-3.5)}</g>
      <g transform="translate(66 53) rotate(14) scale(.91)">${cube}${pip(-10,-13)}${pip(10,6)}${pip(-10,6)}${pip(10,-13)}${pip(0,-3.5,4,'#f34949')}</g>`,
    down:`<rect x="14" y="14" width="47" height="61" rx="4" fill="#d2e9ed"/>
      <path d="M14 70H62V76H14ZM13 14H61V22H13Z" fill="#39759b"/>
      <path d="M10 9H64V18H10Z" fill="#34a9d7"/>
      <path d="M21 26H34V37H21ZM41 26H54V37H41ZM21 42H34V53H21ZM41 42H54V53H41ZM31 59H44V75H31Z" fill="#214c84"/>
      <path d="M61 29H80V50H92L70 78 48 50H61Z" fill="#f34449" stroke="#fff8dc" stroke-width="4" stroke-linejoin="round"/>
      <path d="M64 34H69V54H64Z" fill="#ff9d95"/>`,
    swap:`<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M13 42Q19 12 53 15V6L76 21 51 35V26Q28 24 25 43Z" fill="#0e80ac" stroke="#fff" stroke-width="3"/>
      <path d="M15 40Q22 14 55 17V10L71 21 54 29V22Q29 20 24 40Z" fill="#41ecdb"/>
      <path d="M83 42Q77 72 43 69V78L20 63 45 49V58Q68 60 71 41Z" fill="#da491a" stroke="#fff" stroke-width="3"/>
      <path d="M81 44Q74 70 41 67V74L25 63 42 55V62Q67 64 72 44Z" fill="#ffbf34"/>
      ${pip(18,45,9,'#156fa7')}${pip(18,43,8,'#4fecdc')}${pip(78,39,9,'#ce3d22')}${pip(78,37,8,'#ffbd23')}
      </g>`,
    rent:`${pip(48,45,36,'#ad5115')}${pip(48,40,36,'#ffba12')}${pip(48,40,31,'#fff076')}${pip(48,40,27,'#ffab05')}
      <path d="M24 20Q30 12 44 10" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
      <path d="M27 36C27 21 47 21 47 33Q47 40 37 46L27 54H48M55 38L69 54M69 38L55 54" fill="none" stroke="#d26a14" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M27 34C27 19 47 19 47 31Q47 38 37 44L27 52H48M55 36L69 52M69 36L55 52" fill="none" stroke="white" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`,
    warp:`<g transform="rotate(15 58 42)">
      <ellipse cx="60" cy="43" rx="26" ry="39" fill="#5722be"/>
      <ellipse cx="55" cy="41" rx="26" ry="38" fill="#de8aff"/>
      <ellipse cx="55" cy="41" rx="21" ry="32" stroke="#c1fbff" stroke-width="4" fill="#413bb8"/>
      <ellipse cx="55" cy="41" rx="14" ry="25" stroke="#289de4" stroke-width="4" fill="#2844ac"/>
      <ellipse cx="55" cy="41" rx="7" ry="16" fill="#37f3fb"/></g>
      <path d="M7 55Q14 36 38 34V23L60 40 39 59V48Q22 45 11 61Z" fill="#ffab07" stroke="white" stroke-width="3" stroke-linejoin="round"/>
      <path d="M13 50Q22 38 41 37V30L52 39Q27 39 13 50" fill="#fff88a"/>`,
    sleep:`<path d="M55 9C5 8 2 72 45 78Q73 81 85 51C53 68 32 32 55 9Z" fill="#d67614"/>
      <path d="M54 6C4 5 1 69 44 75Q72 78 84 48C52 65 31 29 54 6Z" fill="#ffda31" stroke="#fff5ae" stroke-width="3"/>
      <path d="M24 42Q30 48 35 42" stroke="#5e3d52" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <ellipse cx="28" cy="52" rx="6" ry="3.6" fill="#ff9566"/>
      <path d="M50 32H60L50 42H61M64 12H79L64 28H80" fill="none" stroke="#6246b6" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M50 30H60L50 40H61M64 10H79L64 26H80" fill="none" stroke="#e5faff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`,
    clear:`<path d="M44 47L77 11" stroke="#743f36" stroke-width="12" stroke-linecap="round"/>
      <path d="M44 44L76 9" stroke="#d68240" stroke-width="8" stroke-linecap="round"/>
      <path d="M37 35Q30 48 7 49Q13 72 46 77Q48 61 57 51Z" fill="#ef9123" stroke="#aa4e25" stroke-width="3" stroke-linejoin="round"/>
      <path d="M39 39Q26 51 11 51Q25 67 42 71L54 48Z" fill="#ffd43a"/>
      <path d="M23 61L35 54M35 69L43 58" stroke="#ef9123" stroke-width="3" stroke-linecap="round"/>
      <g transform="rotate(38 48 43)"><rect x="33" y="34" width="29" height="17" rx="5" fill="#14799c"/><rect x="33" y="33" width="29" height="12" rx="4" fill="#2ddcd0"/></g>
      <path d="M74 43L78 54 88 58 78 62 74 73 70 62 60 58 70 54Z" fill="#fff7a4"/>`,
    double:`<g transform="translate(31 33) rotate(-19) scale(.86)">${cube}${pip(-10,-13)}${pip(10,6)}${pip(0,-3.5)}</g>
      <g transform="translate(62 50) rotate(17)">${cube}${pip(-10,-13)}${pip(10,6)}${pip(10,-13)}${pip(-10,6)}${pip(0,-3.5,4,'#f34949')}</g>`,
    pick:`<g transform="translate(51 40) rotate(-13) scale(1.24)">${cube}${pip(0,-3,8,'#ff4340')}</g>
      <path d="M17 52L23 37" stroke="#243665" stroke-width="4"/>${pip(24,35,5,'#ff433c')}
      <g transform="translate(23 59) rotate(-21)"><rect x="-11" y="-15" width="22" height="33" rx="6" fill="#20417b"/><rect x="-11" y="-17" width="22" height="29" rx="6" fill="#4066b9"/>${pip(0,-9,5,'#ffc32e')}<path d="M-4 3H4" stroke="#83f6ff" stroke-width="4" stroke-linecap="round"/></g>`,
    build:`<rect x="13" y="37" width="61" height="39" rx="5" fill="#cb6739"/>
      <rect x="13" y="32" width="61" height="39" rx="4" fill="#fff7cf"/>
      <path d="M7 40L43 10L81 40" fill="#fff7cf" stroke="#b93829" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M7 36L43 6L81 36" fill="none" stroke="#ff6136" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M22 71V49H39V71M46 46H64V60H46Z" fill="#3571a2"/>
      <path d="M55 46V60M46 53H64" stroke="#fff" stroke-width="2"/>
      <path d="M65 73V57H54L74 32L93 57H83V73Z" fill="#36ca78" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`,
    shield:`<path d="M49 8Q66 19 83 21 Q84 62 49 79Q14 62 15 21Q32 19 49 8" fill="#168b7c"/>
      <path d="M49 4Q66 15 83 17 Q84 58 49 75Q14 58 15 17Q32 15 49 4" fill="#ffcf29" stroke="#fff6a5" stroke-width="3"/>
      <path fill="#07b988" d="M49 14Q61 22 74 24 Q74 49 49 65Q24 49 24 24Q37 22 49 14"/><path fill="#54ebbc" d="M49 14V65Q24 49 24 24Q37 22 49 14"/>
      <path fill="white" d="M49 24L54 33 64 35 57 43 58 53 49 48 40 53 41 43 34 35 44 33Z"/>`,
  };
  return `<svg viewBox="0 0 96 84" class="itemart" aria-hidden="true">${art[type]}<path fill="white" d="M10 15L13 22 19 24 13 26 10 33 8 26 1 24 8 22ZM82 3L84 9 90 11 84 13 82 19 80 13 74 11 80 9Z"/></svg>`;
}
