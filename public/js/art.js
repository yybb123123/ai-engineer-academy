/**
 * Original inline SVG art: a consistent comic-engineer cast, scene cards, and
 * technical-card icons. No external images, fonts, or copyrighted character art.
 */

const CHARACTERS = {
  mira: {
    name: 'Mira Solis', role: 'Program manager', skin: '#C78B63', hair: '#2C211D',
    jacket: '#D9552F', shirt: '#F4E7C5', accent: '#F2BF4B', hairStyle: 'short', accessory: 'headset'
  },
  ward: {
    name: 'Dr. Elias Ward', role: 'Senior engineer', skin: '#D4A27D', hair: '#D7D2C4',
    jacket: '#3F5A4D', shirt: '#F2E9D7', accent: '#E7B84B', hairStyle: 'side', accessory: 'glasses'
  },
  devon: {
    name: 'Devon Hale', role: 'Operations lead', skin: '#8D5D42', hair: '#1F1816',
    jacket: '#284D70', shirt: '#F0E1BF', accent: '#E9A23B', hairStyle: 'short', accessory: 'badge'
  },
  priya: {
    name: 'Priya Nandakumar', role: 'Legal aid operations', skin: '#B77652', hair: '#241917',
    jacket: '#316C68', shirt: '#F0DFC4', accent: '#E9B34B', hairStyle: 'long', accessory: 'none'
  },
  luis: {
    name: 'Luis Ortega', role: 'Scheduling lead', skin: '#CA936A', hair: '#39261E',
    jacket: '#A66A35', shirt: '#F5E8CE', accent: '#567D62', hairStyle: 'moustache', accessory: 'none'
  },
  aiko: {
    name: 'Aiko Tanabe', role: 'Support lead', skin: '#E2B28F', hair: '#201C1B',
    jacket: '#637445', shirt: '#F3E8D0', accent: '#D0A24C', hairStyle: 'bob', accessory: 'none'
  },
  wen: {
    name: 'Wen Zhou', role: 'QA lead', skin: '#DDB08B', hair: '#292020',
    jacket: '#3D756D', shirt: '#F5E8CE', accent: '#E7B84B', hairStyle: 'short', accessory: 'glasses'
  },
  sasha: {
    name: 'Sasha Miller', role: 'Operations lead', skin: '#E8C4A2', hair: '#D8B76A',
    jacket: '#983E32', shirt: '#F2E5CC', accent: '#2F5B73', hairStyle: 'short', accessory: 'badge'
  },
  amara: {
    name: 'Amara Osei', role: 'Security lead', skin: '#80553E', hair: '#1C1614',
    jacket: '#6C5B4A', shirt: '#EEDDBD', accent: '#D55435', hairStyle: 'curly', accessory: 'none'
  },
  jonah: {
    name: 'Jonah Reyes', role: 'Bookshop owner', skin: '#C8956B', hair: '#3E2B20',
    jacket: '#A18435', shirt: '#F1E4C7', accent: '#4E6B5B', hairStyle: 'curly', accessory: 'apron'
  },
  elaine: {
    name: 'Principal Elaine Brooks', role: 'Program principal', skin: '#9C6A4C', hair: '#D8D1C3',
    jacket: '#8C3F2C', shirt: '#F1E1C1', accent: '#E4B54C', hairStyle: 'bun', accessory: 'glasses'
  },
  kilo: {
    name: 'Kilo', role: 'Bench bot', skin: '#D9D2C1', hair: '#24332F',
    jacket: '#D9D2C1', shirt: '#24332F', accent: '#5CB6AD', hairStyle: 'robot', accessory: 'antenna'
  }
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

export function characterInfo(id) {
  return CHARACTERS[id] || CHARACTERS.mira;
}

export function portrait(id, { accent = '#D9552F', label = '' } = {}) {
  const c = characterInfo(id);
  const isRobot = c.hairStyle === 'robot';
  const hairPath = (() => {
    if (isRobot) return '';
    switch (c.hairStyle) {
      case 'long':
        return `<path d="M70 135 Q64 68 118 56 Q178 55 178 132 L190 226 Q165 244 145 219 L141 128 L82 138 Q72 200 60 225 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      case 'bob':
        return `<path d="M70 141 Q62 70 119 55 Q176 57 176 135 L178 190 Q144 206 120 184 L118 130 L83 140 L76 196 Q64 180 70 141 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      case 'curly':
        return `<path d="M66 142 Q44 102 76 76 Q74 45 110 54 Q140 35 164 60 Q201 68 186 106 Q197 139 173 153 Q166 112 144 99 Q117 117 90 109 Q78 138 66 142 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      case 'bun':
        return `<path d="M73 142 Q63 76 119 54 Q174 57 177 128 L173 151 Q152 134 145 105 Q119 127 90 119 Q82 140 73 142 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/><circle cx="168" cy="73" r="25" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      case 'moustache':
        return `<path d="M69 137 Q65 78 112 57 Q162 52 180 100 Q183 125 171 146 Q151 119 141 106 Q112 126 88 119 Q76 131 69 137 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      case 'side':
        return `<path d="M72 138 Q65 82 120 58 Q173 59 179 111 L171 145 Q150 113 137 102 Q105 119 86 116 Q75 131 72 138 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
      default:
        return `<path d="M71 137 Q61 78 118 56 Q176 58 178 127 L171 147 Q151 118 137 105 Q104 120 85 114 Q75 131 71 137 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="3"/>`;
    }
  })();

  const glasses = c.accessory === 'glasses'
    ? `<g fill="none" stroke="#1C1715" stroke-width="3.5"><rect x="91" y="124" width="46" height="31" rx="8"/><rect x="146" y="124" width="40" height="31" rx="8"/><path d="M137 137 Q142 133 146 137"/><path d="M91 136 L73 131"/><path d="M186 136 L202 129"/></g>`
    : '';
  const headset = c.accessory === 'headset'
    ? `<g fill="none" stroke="#E7B84B" stroke-width="5" stroke-linecap="round"><path d="M77 141 Q73 78 116 67"/><path d="M114 66 Q166 64 187 113"/><rect x="67" y="135" width="15" height="34" rx="7" fill="#E7B84B" stroke="#1C1715" stroke-width="2.5"/></g><path d="M174 160 Q168 198 144 209" fill="none" stroke="#1C1715" stroke-width="4" stroke-linecap="round"/><circle cx="141" cy="211" r="7" fill="#1C1715"/>`
    : '';
  const robotEye = isRobot
    ? `<rect x="80" y="91" width="80" height="90" rx="20" fill="#D9D2C1" stroke="#1C1715" stroke-width="4"/><rect x="100" y="116" width="40" height="16" rx="8" fill="#253633"/><circle cx="121" cy="124" r="5" fill="#5CB6AD"/><path d="M106 161 Q121 170 137 161" fill="none" stroke="#1C1715" stroke-width="4" stroke-linecap="round"/><path d="M121 70 L121 44" stroke="#1C1715" stroke-width="4"/><circle cx="121" cy="38" r="7" fill="#E7B84B" stroke="#1C1715" stroke-width="3"/>`
    : '';
  const eyes = isRobot
    ? robotEye
    : `<g><ellipse cx="113" cy="139" rx="5.5" ry="7" fill="#1C1715"/><ellipse cx="163" cy="139" rx="5.5" ry="7" fill="#1C1715"/><path d="M99 126 Q111 119 126 125" fill="none" stroke="#1C1715" stroke-width="3.5" stroke-linecap="round"/><path d="M151 124 Q164 118 177 124" fill="none" stroke="#1C1715" stroke-width="3.5" stroke-linecap="round"/><path d="M137 148 Q131 162 139 164" fill="none" stroke="#1C1715" stroke-width="3" stroke-linecap="round"/><path d="M119 183 Q137 192 156 181" fill="none" stroke="#1C1715" stroke-width="4" stroke-linecap="round"/></g>`;
  const facialHair = c.hairStyle === 'moustache'
    ? `<path d="M116 177 Q137 168 158 177 Q149 190 137 185 Q125 190 116 177 Z" fill="${c.hair}" stroke="#1C1715" stroke-width="2.5"/>`
    : '';

  const body = isRobot
    ? `<rect x="55" y="208" width="130" height="112" rx="16" fill="${c.jacket}" stroke="#1C1715" stroke-width="4"/><rect x="82" y="231" width="76" height="34" rx="8" fill="#F4E7C5" stroke="#1C1715" stroke-width="3"/><path d="M101 248 L116 241 L131 248 L116 256 Z" fill="#5CB6AD"/><path d="M181 238 Q214 230 225 256" fill="none" stroke="#1C1715" stroke-width="5" stroke-linecap="round"/><circle cx="228" cy="259" r="9" fill="${c.jacket}" stroke="#1C1715" stroke-width="3"/>`
    : `<path d="M58 300 Q55 222 105 207 L137 228 L166 207 Q220 222 216 300 Z" fill="${c.jacket}" stroke="#1C1715" stroke-width="4"/><path d="M109 207 L137 245 L166 207 L155 300 L115 300 Z" fill="${c.shirt}" stroke="#1C1715" stroke-width="3"/><path d="M105 207 L137 228 L166 207" fill="none" stroke="#1C1715" stroke-width="4"/><path d="M137 245 L137 300" stroke="#1C1715" stroke-width="2.5" stroke-dasharray="5 5"/>${c.accessory === 'badge' ? '<rect x="168" y="233" width="30" height="38" rx="4" fill="#F4E7C5" stroke="#1C1715" stroke-width="2.5"/><path d="M174 244 L191 244 M174 252 L188 252" stroke="#1C1715" stroke-width="2"/>' : ''}${c.accessory === 'apron' ? '<path d="M93 211 L99 300 L180 300 L177 211 L160 223 L116 223 Z" fill="#F0D99A" stroke="#1C1715" stroke-width="3"/>' : ''}`;

  return `<svg class="portrait-svg" viewBox="0 0 240 300" role="img" aria-label="${esc(label || c.name + ' illustration')}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="dots-${esc(id)}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
        <circle cx="2" cy="2" r="1.2" fill="#1c1715" opacity="0.22"/>
      </pattern>
      <clipPath id="frame-${esc(id)}"><rect x="0" y="0" width="240" height="300" rx="0"/></clipPath>
    </defs>
    <g clip-path="url(#frame-${esc(id)})">
      <rect width="240" height="300" fill="${accent}"/>
      <rect width="240" height="300" fill="url(#dots-${esc(id)})"/>
      <path d="M0 246 Q58 216 122 239 Q179 258 240 225 L240 300 L0 300 Z" fill="#F2E4C7" opacity="0.72"/>
      <circle cx="204" cy="54" r="32" fill="#F2E4C7" opacity="0.8"/>
      ${hairPath}
      ${isRobot ? '' : `<path d="M91 191 Q137 208 184 188 L183 224 Q137 242 92 222 Z" fill="${c.skin}" stroke="#1C1715" stroke-width="3.5"/><ellipse cx="137" cy="144" rx="56" ry="68" fill="${c.skin}" stroke="#1C1715" stroke-width="4"/>`}
      ${eyes}
      ${facialHair}
      ${glasses}
      ${headset}
      ${body}
      ${isRobot ? '' : `<path d="M77 145 Q58 142 70 174 L91 184" fill="${c.skin}" stroke="#1C1715" stroke-width="3.5"/><path d="M197 145 Q214 143 203 174 L184 184" fill="${c.skin}" stroke="#1C1715" stroke-width="3.5"/>`}
      <rect x="0" y="0" width="240" height="300" fill="none" stroke="#1C1715" stroke-width="5"/>
      <g transform="translate(14 16)"><rect width="90" height="28" fill="#F2E4C7" stroke="#1C1715" stroke-width="2.5"/><text x="45" y="19" text-anchor="middle" fill="#1C1715" font-family="Arial, sans-serif" font-weight="700" font-size="11">${esc(isRobot ? 'BENCH BOT' : 'ACADEMY')}</text></g>
    </g>
  </svg>`;
}

export function sceneStamp(scene) {
  const labels = {
    coop: 'LEARNING CO-OP', studio: 'STUDIO', bench: 'BENCH', transit: 'TRANSIT CONTROL',
    market: 'MODEL MARKET', fieldnote: 'FIELD OFFICE', claims: 'CLAIMS DESK', lab: 'QUALITY LAB',
    mission: 'MISSION CONTROL', soc: 'SECURITY OPS', bookshop: 'BOOKSHOP', afterschool: 'AFTERSCHOOL'
  };
  return labels[scene] || 'ACADEMY';
}

export function logoMark() {
  return `<svg class="brand-mark" viewBox="0 0 54 54" width="54" height="54" role="img" aria-label="AI Engineer Academy logo" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="48" height="48" fill="#F2E4C7" stroke="#1C1715" stroke-width="3"/>
    <path d="M12 39 L22 15 L31 34 L39 20" fill="none" stroke="#D9552F" stroke-width="5" stroke-linejoin="round" stroke-linecap="square"/>
    <rect x="34" y="30" width="12" height="12" fill="#E7B84B" stroke="#1C1715" stroke-width="2"/>
    <circle cx="12" cy="12" r="4" fill="#2E6C71" stroke="#1C1715" stroke-width="2"/>
  </svg>`;
}

const ICONS = {
  bolt: '<path d="M31 6 L12 29 H25 L21 47 L43 22 H30 Z"/>',
  scale: '<path d="M27 8 V45 M12 16 H42 M12 16 L6 31 H18 Z M42 16 L36 31 H48 Z M18 45 H36"/>',
  brain: '<path d="M25 12 C15 9 9 17 11 24 C7 28 10 36 16 37 C16 44 25 46 27 40 C30 46 39 44 38 37 C45 35 47 27 42 24 C44 16 36 9 29 12 C28 9 26 10 25 12 Z M27 13 V41"/>',
  route: '<circle cx="10" cy="12" r="4"/><circle cx="44" cy="15" r="4"/><circle cx="25" cy="42" r="4"/><path d="M14 12 H28 C40 12 40 15 40 15 M39 18 C34 27 28 28 27 37 M22 38 C17 28 14 24 14 16"/>',
  book: '<path d="M8 11 H24 C25 11 27 13 27 15 V44 C25 42 22 42 19 43 H8 Z M46 11 H30 C29 11 27 13 27 15 V44 C29 42 32 42 35 43 H46 Z"/>',
  file: '<path d="M12 7 H31 L42 18 V47 H12 Z M31 7 V18 H42 M19 28 H35 M19 35 H35"/>',
  pin: '<path d="M27 6 C17 6 11 14 11 22 C11 33 27 48 27 48 C27 48 43 33 43 22 C43 14 37 6 27 6 Z"/><circle cx="27" cy="22" r="5"/>',
  calendar: '<rect x="8" y="11" width="38" height="35" rx="0"/><path d="M8 21 H46 M18 6 V15 M36 6 V15 M17 29 H21 M27 29 H31 M37 29 H41 M17 37 H21 M27 37 H31"/>',
  'calendar-plus': '<rect x="8" y="11" width="38" height="35"/><path d="M8 21 H46 M18 6 V15 M36 6 V15 M27 28 V40 M21 34 H33"/>',
  mail: '<rect x="7" y="12" width="40" height="30"/><path d="M8 14 L27 30 L46 14"/>',
  database: '<ellipse cx="27" cy="12" rx="18" ry="7"/><path d="M9 12 V24 C9 33 45 33 45 24 V12 M9 24 V36 C9 45 45 45 45 36 V24"/>',
  trash: '<path d="M13 17 H41 M19 17 V11 H35 V17 M16 17 L18 47 H36 L38 17 M24 25 V39 M30 25 V39"/>',
  chat: '<path d="M8 10 H46 V35 H26 L16 45 V35 H8 Z M17 21 H37 M17 28 H31"/>',
  archive: '<rect x="7" y="12" width="40" height="12"/><rect x="10" y="24" width="34" height="22"/><path d="M21 31 H33 M19 12 V24 M35 12 V24"/>',
  compress: '<path d="M10 12 H44 M27 12 V24 M19 20 L27 28 L35 20 M27 28 V44 M10 36 H44 M19 42 L27 34 L35 42"/>',
  search: '<circle cx="23" cy="23" r="14"/><path d="M33 33 L46 46"/>',
  loop: '<path d="M14 18 C18 7 39 8 43 19 M43 19 L36 16 M43 19 L46 11 M40 37 C35 48 15 47 11 36 M11 36 L18 39 M11 36 L8 44"/>',
  flow: '<rect x="6" y="18" width="12" height="12"/><rect x="34" y="6" width="12" height="12"/><rect x="34" y="34" width="12" height="12"/><path d="M18 24 H27 V12 H34 M27 24 V40 H34"/>',
  orchestrate: '<circle cx="27" cy="27" r="7"/><circle cx="10" cy="10" r="4"/><circle cx="44" cy="10" r="4"/><circle cx="10" cy="44" r="4"/><circle cx="44" cy="44" r="4"/><path d="M13 13 L21 21 M41 13 L33 21 M13 41 L21 33 M41 41 L33 33"/>',
  worker: '<rect x="13" y="15" width="20" height="16"/><rect x="35" y="30" width="12" height="12"/><path d="M23 15 V8 M18 8 H28 M23 31 V38 M8 45 H46"/>',
  review: '<rect x="8" y="8" width="38" height="38"/><path d="M16 20 H38 M16 28 H32 M16 36 H28"/><path d="M34 39 L40 45 L49 34"/>',
  check: '<path d="M9 28 L21 40 L46 11"/>',
  gavel: '<path d="M21 10 L35 24 M31 6 L41 16 M11 16 L36 42 M10 43 L26 55"/>',
  'folder-check': '<path d="M6 14 H22 L27 19 H48 V44 H6 Z"/><path d="M17 32 L25 40 L39 25"/>',
  repeat: '<path d="M11 20 C20 6 41 9 45 22 M45 22 L38 19 M45 22 L48 14 M43 36 C34 50 13 47 9 34 M9 34 L16 37 M9 34 L6 42"/>',
  key: '<circle cx="15" cy="27" r="9"/><path d="M24 27 H47 M38 27 V36 M44 27 V33"/>',
  box: '<path d="M27 7 L47 17 V38 L27 49 L7 38 V17 Z M7 17 L27 27 L47 17 M27 27 V49"/>',
  'shield-check': '<path d="M27 7 L44 14 V28 C44 39 36 46 27 50 C18 46 10 39 10 28 V14 Z M18 27 L25 34 L37 20"/>',
  log: '<path d="M13 9 H42 V46 H13 Z M20 19 H35 M20 27 H35 M20 35 H29"/>',
  gate: '<path d="M10 47 V10 H44 V47 M16 47 V16 H38 V47 M25 25 V38"/>',
  question: '<circle cx="27" cy="27" r="18"/><path d="M20 20 C20 12 35 12 35 21 C35 27 27 27 27 33 M27 41 V42"/>',
  overflow: '<path d="M7 39 H47 M11 39 V12 H39 V39 M15 20 H35 M15 27 H35 M15 34 H31"/><path d="M44 8 L50 2 M50 8 L44 2"/>',
  injection: '<path d="M9 24 H41 M33 16 L41 24 L33 32 M7 15 H15 M7 33 H15"/><path d="M32 9 L40 4 M38 12 L44 6"/>',
  coins: '<ellipse cx="21" cy="17" rx="13" ry="7"/><path d="M8 17 V29 C8 38 34 38 34 29 V17 M8 29 V40 C8 49 34 49 34 40 V29"/><circle cx="40" cy="34" r="7"/><path d="M37 34 H43"/>',
  hand: '<path d="M18 47 V25 C18 18 26 18 26 25 V10 C26 3 34 3 34 10 V23 C34 17 42 17 42 23 V25 C42 20 49 20 49 27 V37 C49 44 43 50 36 50 H25 C21 50 19 49 18 47 Z"/>',
  timer: '<circle cx="27" cy="29" r="17"/><path d="M27 20 V30 L34 35 M20 5 H34 M27 5 V12"/>',
  filter: '<path d="M7 10 H47 L31 29 V46 L23 42 V29 Z"/>',
  trace: '<path d="M8 12 H40 M8 22 H32 M8 32 H40 M8 42 H30"/><circle cx="40" cy="12" r="3"/><circle cx="32" cy="22" r="3"/><circle cx="40" cy="32" r="3"/>',
  clipboard: '<rect x="11" y="10" width="32" height="40"/><rect x="20" y="5" width="14" height="10"/><path d="M18 22 H36 M18 30 H36 M18 38 H30"/>',
  bell: '<path d="M14 38 H40 L36 31 V20 C36 10 18 10 18 20 V31 Z M22 38 C22 48 32 48 32 38 M27 6 V10"/>',
  folder: '<path d="M6 14 H22 L27 19 H48 V44 H6 Z"/>',
  shield: '<path d="M27 7 L44 14 V28 C44 39 36 46 27 50 C18 46 10 39 10 28 V14 Z"/>',
  spark: '<path d="M27 4 L32 21 L49 27 L32 32 L27 50 L21 33 L4 27 L21 21 Z"/>'
};

export function icon(name, { size = 24, className = '' } = {}) {
  const body = ICONS[name] || ICONS.spark;
  return `<svg class="ui-icon ${esc(className)}" viewBox="0 0 54 54" width="${size}" height="${size}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

export function characterChip(id) {
  const c = characterInfo(id);
  return `<span class="character-chip"><span class="chip-dot" style="background:${c.jacket}"></span>${esc(c.name)}</span>`;
}

export function halftoneRule() {
  return `<svg class="halftone-rule" viewBox="0 0 600 18" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="rule-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="currentColor"/></pattern></defs><rect width="600" height="18" fill="url(#rule-dots)"/></svg>`;
}
