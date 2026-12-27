// La nave vista di profilo, nei colori scelti: grande per la schermata di scelta, piccola per la regata.
import { disegnoStendardo } from './bandiere.js';

export const scuro = (h, k = .72) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** Scena grande: la corazzata del manifesto ridipinta, con la bandiera sull'albero. */
export const scena = (colore, bandiera) => `<svg viewBox="6 70 388 296" preserveAspectRatio="xMidYMax meet" role="img" aria-label="La tua nave">
  <defs>
    <clipPath id="l-scafo"><path d="M30 325L375 311Q366 346 348 384H66Q42 352 30 325Z"/></clipPath>
    <clipPath id="l-telo"><path d="M0 3Q17 -7 35 3T70 3T105 3V73Q88 83 70 73T35 73T0 73Z"/></clipPath>
    <linearGradient id="l-pieghe" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".16" stop-color="#fff" stop-opacity=".22"/><stop offset=".34" stop-color="#000" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset=".68" stop-color="#000" stop-opacity=".16"/><stop offset=".84" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  </defs>
  <rect x="-900" y="-900" width="2200" height="1300" fill="#ffcf3f"/><circle cx="318" cy="196" r="74" fill="#fff0bd"/>
  <path d="M-900 372V316Q-60 308 24 262Q60 238 84 246Q104 254 128 278Q190 316 420 322L1300 330V372Z" fill="#f29a3e"/><path d="M84 246Q104 254 128 278Q190 316 420 322L1300 330V372H126Q104 300 84 262Z" fill="#dc7430"/>
  <rect x="-900" y="346" width="2200" height="120" fill="#18a3a5"/>
  <g class="beccheggia">
    <path d="M252 226V84" stroke="#16262c" stroke-width="4"/><circle cx="252" cy="83" r="4" fill="#16262c"/><path d="M238 180H266M242 194H262" stroke="#16262c" stroke-width="2.5"/>
    <g transform="translate(145 88)"><g class="sventola"><g clip-path="url(#l-telo)"><g transform="translate(0 -5) scale(4.375 5.35)">${disegnoStendardo(bandiera)}</g><rect y="-10" width="105" height="100" fill="url(#l-pieghe)"/></g></g></g>
    <path d="M112 320V286H292V314Z" fill="#dfe4dc"/><path d="M112 320V304H292V314Z" fill="#aebbb7"/>
    <path d="M222 290L230 236H270L280 290Z" fill="#f3f1e7"/><path d="M256 236H270L280 290H262Z" fill="#b8c4c0"/><path d="M226 236H276V224H234Z" fill="#16262c"/><path d="M236 246h30v6h-30z" fill="#16262c"/>
    <path d="M164 290L168 240H204L208 290Z" fill="${colore}"/><path d="M190 240H204L208 290H193Z" fill="${scuro(colore)}"/><path d="M167 250L168 236H204L205 250Z" fill="#16262c"/>
    <path d="M126 290L130 258H152L156 290Z" fill="#f3f1e7"/><path d="M143 258H152L156 290H146Z" fill="#b8c4c0"/>
    <g stroke="#16262c" stroke-width="4" stroke-linecap="round"><path d="M322 292L378 278M322 299L380 286M296 274L346 260M84 302L26 294M84 308L26 301"/></g>
    <path d="M290 314V296Q292 285 306 285H320Q330 288 330 300V313Z" fill="#f3f1e7"/><path d="M290 314V304H330V313Z" fill="#b8c4c0"/><path d="M270 288V276Q272 266 284 266H294Q302 268 302 280V288Z" fill="#f3f1e7"/><path d="M270 288V280H302V288Z" fill="#b8c4c0"/><path d="M78 322V308Q80 296 92 296H104Q114 298 114 308V320Z" fill="#f3f1e7"/><path d="M78 322V312H114V320Z" fill="#b8c4c0"/>
    <g clip-path="url(#l-scafo)"><rect x="20" y="300" width="370" height="90" fill="#f3f1e7"/><path d="M20 300H70L118 390H52ZM120 300H146L104 390H92ZM170 300H214L262 390H196ZM246 300H262L300 390H288ZM290 300H330L292 390H266ZM352 300H390V340L336 390H322Z" fill="#16262c"/><path d="M70 300H92L140 390H118ZM146 300H170L134 390H104ZM214 300H232L280 390H262ZM330 300H352L322 390H292Z" fill="${colore}"/><path d="M20 352Q200 366 380 340V400H20Z" fill="#062e38" opacity=".28"/></g>
  </g>
  <path d="M-900 356Q-30 346 20 356T80 356T140 356T200 356T260 356T320 356T380 356T440 356Q800 346 1300 356V480H-900Z" fill="#0c6f78"/>
</svg>`;

/** Navicella per la regata: prua a destra, bandiera a poppa. */
export const barchetta = (colore, bandiera) => `<svg viewBox="0 0 54 26" aria-hidden="true">
  <path d="M7 20V2.5" stroke="#e9fbf6" stroke-width="1.3"/><g transform="translate(7.4 2.2) scale(.66)">${disegnoStendardo(bandiera)}</g>
  <path d="M15 18V14.5H37V18Z" fill="#c9d3ce"/><path d="M27 15L28.5 7.5H34.5L36.5 15Z" fill="#f3f1e7"/><rect x="29.4" y="9" width="5" height="1.6" fill="#16262c"/><path d="M37 15.4L45 13" stroke="#e9fbf6" stroke-width="1.7" stroke-linecap="round"/>
  <path d="M2 17.5L53 16.5Q51 21.5 48 25H9Q4 22 2 17.5Z" fill="${colore}"/><path d="M12 17.3H17L22 25H15ZM27 17H32L27 25H21ZM40 16.8H45L41 25H36Z" fill="#16262c"/><path d="M2 17.5L53 16.5L52.5 18L2.6 19Z" fill="#fff" opacity=".45"/>
</svg>`;
