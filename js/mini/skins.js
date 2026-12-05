// Every minigame gets its own look: an accent pair (--sg / --sg2) and a "family" backdrop
// (fix = workshop blueprint, hack = terminal, deal = studio, work = neon, fun = arcade, street = night city, pc = desk).
// Jobs pass their company colour as opts.accent, which wins over the skin.
const F = (fam, list) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, [...v, fam]]));

export const SKINS = {
  // ---- repairs: one hue per kind of thing being fixed
  ...F('fix', {
    ph_heat: ['#ff7a3d', '#ffd166'], ph_open: ['#4da3ff', '#7c5cff'], ph_battery: ['#2ef2a0', '#4da3ff'], ph_bend: ['#5b8cff', '#9bb0c8'], ph_ultra: ['#5ad1ff', '#2ef2a0'], ph_speaker: ['#7c5cff', '#4da3ff'],
    ph_backglass: ['#8fb8ff', '#ff7ad9'], ph_lens: ['#b07bff', '#4da3ff'], ph_spk: ['#6f8cff', '#2ad4b0'],
    lt_screws: ['#5ad1ff', '#3b6cff'], lt_keys: ['#7aa2ff', '#ff7ad9'], lt_paste: ['#3fb6ff', '#c0c8d4'], lt_short: ['#ff5468', '#ffd166'], lt_hinge: ['#3b9cff', '#9bb0c8'], lt_dent: ['#6a8dff', '#a7b4c4'],
    cn_open: ['#ff4f8b', '#7c5cff'], cn_laser: ['#ff3d6e', '#5ad1ff'], cn_stick: ['#b06cff', '#ff4f8b'], cn_retro: ['#ffb020', '#ff4f8b'],
    sh_glue: ['#ff8a3d', '#ffd166'], sh_press: ['#ff6a3d', '#c9864a'], sh_steam: ['#5ad1ff', '#ff8a3d'], sh_insole: ['#e0b070', '#ff8a3d'],
    cl_stitch: ['#8b7bff', '#ff6fb1'], cl_zip: ['#6f7bff', '#ffd166'],
    bg_edge: ['#c9864a', '#ff6a3d'], bg_steam: ['#d9a066', '#5ad1ff'],
    wt_back: ['#e8c46a', '#5ad1ff'], wt_reg: ['#d4b25a', '#2ef2a0'], wt_crystal: ['#9ee6ff', '#e8c46a'], wt_clean: ['#2ec8b4', '#e8c46a'], wt_bezel: ['#e8c46a', '#ff7a3d'],
    jw_prongs: ['#ffd166', '#ff4fd8'], jw_size: ['#f0c060', '#b07bff'], jw_solder: ['#ff9a3d', '#ffd166'],
    car_lug: ['#ff5468', '#ffb020'], car_pump: ['#ff6a3d', '#5ad1ff'], car_obd: ['#2ef2a0', '#ff5468'], car_bolts: ['#ff7a3d', '#ffd166'], car_idle: ['#ff3d5a', '#ffd166'], car_fluid: ['#ff2d6e', '#ffb020'],
    car_fuse: ['#ffb020', '#ff5468'], car_pdr: ['#e0303e', '#ffb020'], car_seal: ['#7fb3d5', '#ff5468'], car_lights: ['#ffe066', '#ff5468'], car_aim: ['#fff07a', '#5ad1ff'], car_glass: ['#8fd3ff', '#ff5468'],
    bk_true: ['#2ef2a0', '#ffd166'], bk_brake: ['#5ee07a', '#ff5468'], bk_cells: ['#7dff6a', '#4da3ff'],
    in_tune: ['#d98b4a', '#ff4f8b'], in_truss: ['#c07a3a', '#5ad1ff'], in_glue: ['#e0a050', '#ff6a3d'],
    dentfix: ['#5a7dff', '#c0c8d4'], cam_lens: ['#9b7bff', '#5ad1ff'], cpu_pins: ['#2ef2a0', '#e8c46a'], hdd_glue: ['#5ad1ff', '#9bb0c8'], pf_cap: ['#ff7ad9', '#ffd166'], fix_part: ['#ffb020', '#4da3ff'],
    cm_press: ['#ff6a3d', '#ffd166'], cm_tear: ['#ff8a5a', '#8b7bff'], toy_find: ['#ff4fd8', '#ffd166'], toy_glue: ['#ff5fa8', '#5ad1ff'],
    ant_resin: ['#c9a46a', '#ff8a3d'], ant_mech: ['#b8934a', '#5ad1ff'], art_stitch: ['#e85d75', '#ffd166'], art_frame: ['#d4a84a', '#e85d75'], car_glass2: ['#8fd3ff', '#ff5468'],
    mk_label: ['#ff9a1f', '#ffd166'], mk_tags: ['#ffb84d', '#ff5468'], glass: ['#7fd8ff', '#b07bff'], assemble: ['#5ad1ff', '#2ef2a0'],
    screws: ['#4f86ff', '#9bb0c8'], solder: ['#ff9a3d', '#2ef2a0'], dent: ['#ff7a3d', '#c0c8d4'], align: ['#4da3ff', '#2ef2a0'], wires: ['#ffb020', '#7c5cff'], screen: ['#5ad1ff', '#7c5cff'],
  }),
  // ---- phone lab, code, passwords: terminal
  ...F('hack', {
    hack: ['#2ef2a0', '#5ad1ff'], code: ['#3dff9a', '#b07bff'], jb: ['#39ff88', '#ff4fd8'], flash: ['#5affc8', '#ffd166'], codelock: ['#2ef2a0', '#ffb020'], fw_flash: ['#46ffb0', '#4da3ff'],
    cardblock: ['#6f8cff', '#2ef2a0'], interview: ['#7c9cff', '#ffd166'],
  }),
  // ---- buying, selling, checking: warm studio
  ...F('deal', {
    inspect: ['#ffb020', '#ff6a3d'], legit: ['#b07bff', '#ffd166'], lshoot: ['#ffcf4a', '#ff6a3d'], lcomp: ['#c08bff', '#5ad1ff'], appraise: ['#ffd166', '#2ef2a0'],
    haggle: ['#ff8a3d', '#ffd166'], scale: ['#5ee07a', '#ffd166'], owner: ['#ff9a5a', '#7c5cff'], pickup: ['#ff7ad9', '#ffd166'], photo: ['#ff4f8b', '#ffd166'], compose: ['#ff6f9a', '#7c9cff'],
    color: ['#ff6a8a', '#5ad1ff'], scrub: ['#5ee0b0', '#ffd166'], pack: ['#d9a066', '#5ad1ff'], change: ['#2ef2a0', '#ffd166'],
  }),
  // ---- old shift games: neon
  ...F('work', {
    courier: ['#ff9a1f', '#4da3ff'], sort: ['#ff7a3d', '#2ef2a0'], cashier: ['#2ad4b0', '#ffd166'], rhythm: ['#ff4f8b', '#ffb020'], recipe: ['#c98a4a', '#ffd166'], appraise2: ['#ffd166', '#2ef2a0'],
    guard: ['#4da3ff', '#ff5468'], taxi: ['#ffd23f', '#3d3d3d'], flyers: ['#ff8a3d', '#7c5cff'], tapRace: ['#ff3d6e', '#ffd166'], timing: ['#2ef2a0', '#ff4f8b'], swipe: ['#ff9a1f', '#5ad1ff'],
    route: ['#4da3ff', '#2ef2a0'], pancake: ['#ffb84d', '#ff6a3d'],
  }),
  // ---- arcade, luck and memory
  ...F('fun', {
    memory: ['#7c5cff', '#ff4fd8'], simon: ['#ff4fd8', '#5ad1ff'], whack: ['#ffd23f', '#ff5468'], catch: ['#5ad1ff', '#ffd23f'], sheep: ['#a8b8ff', '#ffe08a'], spot: ['#7dff6a', '#ff4fd8'],
    crash: ['#ff3d5a', '#2ef2a0'], lockpick: ['#ffd23f', '#b07bff'], dig: ['#c9a46a', '#2ef2a0'],
  }),
  // ---- the street: thieves, pickpockets, taxis at night
  ...F('street', { thief: ['#ff5468', '#4da3ff'] }),
  // ---- freelance at the desk
  ...F('pc', { logo: ['#ff4fd8', '#5ad1ff'], cut: ['#ff5468', '#ffd166'], balance: ['#7dff6a', '#7c5cff'] }),
};

// Fallbacks by prefix (for games added later), then a stable hue from the name
const PREFIX = { ph_: '#4da3ff', lt_: '#5ad1ff', cn_: '#ff4f8b', sh_: '#ff8a3d', cl_: '#8b7bff', bg_: '#c9864a', wt_: '#e8c46a', jw_: '#ffd166', car_: '#ff5468', bk_: '#2ef2a0', in_: '#d98b4a' };
export function skinOf(name = '') {
  const s = SKINS[name];
  if (s) return { a: s[0], b: s[1], fam: s[2] };
  const p = Object.keys(PREFIX).find((k) => name.startsWith(k));
  if (p) return { a: PREFIX[p], b: '#7c5cff', fam: 'fix' };
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return { a: `hsl(${h} 85% 62%)`, b: `hsl(${(h + 140) % 360} 85% 62%)`, fam: 'work' };
}
