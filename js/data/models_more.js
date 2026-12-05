// A big batch of extra goods so the markets feel full: ~60 more cars (budget runners, family crossovers, Chinese
// newcomers, premium, exotics and Japanese/Soviet classics), more bikes and scooters, laptops, tablets, cameras,
// drones, consoles, audio, sneakers, streetwear, bags, watches, jewellery, perfume, cards, comics, toys, antiques,
// art, collectibles and instruments. Same parody brands as the rest of the catalogue.
const GB = (arr) => arr.map((g, i) => [g >= 1024 ? `${g / 1024} ТБ` : `${g} ГБ`, 1 + i * 0.11]);
const one = [['', 1]];
export function buildMore(add0) {
  // the photo generator reads m.noun when the category's default noun would picture the wrong thing
  const add = (...a) => { const m = add0(...a); const n = NOUN_FIX[m.name]; if (n) m.noun = n; return m; };
  // ------------------------------------------------------------------ CARS
  const car = (brand, list, def = {}) => {
    for (const [name, price, y0, y1, body, o = {}] of list) {
      add('cars', brand, name, price, y0, { body, ...def.art, ...(o.art || {}) }, {
        years: [y0, y1], colors: o.colors || def.colors, engine: o.engine || def.engine || ['1.6', '2.0'],
        trans: o.trans || def.trans || ['MT', 'AT'], drive: o.drive || def.drive || 'FWD', hp: o.hp || def.hp || 120,
        retro: o.retro ?? def.retro ?? 25, hype: o.hype || 1, rare: o.rare || 0, fixed: o.fixed, tier: o.tier || def.tier,
        floor: o.floor ?? def.floor, dep: o.dep ?? def.dep,
      });
    }
  };
  const CW = ['c_white', 'c_black', 'c_silver', 'c_asphalt', 'c_red', 'c_blue', 'c_gray', 'c_beige', 'c_cherry', 'c_navy'];
  const OLD = ['c_white', 'c_cherry', 'c_aubergine', 'c_beige', 'c_green', 'c_blue', 'c_red', 'c_sky', 'c_brown', 'c_yellow'];
  const SPORT = ['c_red', 'c_yellow', 'c_orange', 'c_black', 'c_white', 'c_lime', 'c_blue', 'c_purple', 'c_matte'];
  const LUX = ['c_black', 'c_white', 'c_silver', 'c_navy', 'c_gray', 'c_green'];
  // budget everyday cars — the bulk of any real used-car market
  car('Ладда', [
    ['2110', 7000, 1995, 2014, 'sedan', { colors: CW, engine: ['1.5', '1.6'], trans: ['MT'], hp: 80 }],
    ['Калинна', 8000, 2004, 2018, 'hatch', { colors: CW, engine: ['1.6'], trans: ['MT', 'AT'], hp: 87 }],
    ['Ларгус', 11000, 2012, 2026, 'wagon', { colors: CW, engine: ['1.6'], trans: ['MT'], hp: 102 }],
    ['Нива Тревел', 13000, 2021, 2026, 'suv', { colors: [...CW, 'c_khaki', 'c_orange'], engine: ['1.7'], trans: ['MT'], drive: '4WD', hp: 80 }],
  ], { tier: 'cheap', floor: 0.27 });
  car('Deo', [['Ланос', 7000, 1997, 2017, 'sedan', { colors: CW, engine: ['1.5'], trans: ['MT'], hp: 86 }], ['Джентра', 9000, 2013, 2016, 'sedan', { colors: CW, engine: ['1.5'], trans: ['MT', 'AT'], hp: 107 }]], { tier: 'cheap' });
  car('Chevi', [['Aveo T300', 13000, 2011, 2020, 'sedan', { colors: CW, engine: ['1.6'], trans: ['MT', 'AT'], hp: 115 }]], { tier: 'cheap' });
  car('Suzuky', [['Swiftt', 14000, 2010, 2026, 'hatch', { colors: [...CW, 'c_yellow', 'c_orange'], engine: ['1.2'], trans: ['MT', 'CVT'], hp: 90 }], ['Vitarra', 22000, 2015, 2026, 'suv', { colors: [...CW, 'c_teal'], engine: ['1.4', '1.6'], trans: ['MT', 'AT'], drive: 'AWD', hp: 140 }], ['Jimmy', 24000, 2018, 2026, 'jeep', { colors: ['c_khaki', 'c_yellow', 'c_white', 'c_black', 'c_gray'], engine: ['1.5'], trans: ['MT', 'AT'], drive: '4WD', hp: 102, hype: 1.15, art: { lights: 'round' } }]], { tier: 'cheap' });
  car('Sitroen', [['C4', 20000, 2010, 2026, 'hatch', { colors: CW, engine: ['1.6', '1.2'], trans: ['MT', 'AT'], hp: 130 }], ['Berlingoo', 19000, 2008, 2026, 'van', { colors: CW, engine: ['1.6d'], trans: ['MT'], hp: 92 }]], { tier: 'cheap' });
  car('Shkoda', [['Fabbia', 14000, 2007, 2026, 'hatch', { colors: CW, engine: ['1.0', '1.4'], trans: ['MT', 'AT'], hp: 95 }], ['Kodiak', 35000, 2016, 2026, 'suv', { colors: CW, engine: ['2.0', '1.4'], trans: ['DSG'], drive: 'AWD', hp: 190 }], ['Superbb', 32000, 2015, 2026, 'sedan', { colors: CW, engine: ['2.0'], trans: ['DSG'], hp: 220 }]], { tier: 'mid' });
  car('Reno', [['Megann 3', 18000, 2008, 2016, 'hatch', { colors: CW, engine: ['1.5d', '1.6'], trans: ['MT', 'AT'], hp: 110 }], ['Ардана', 17000, 2019, 2026, 'suv', { colors: [...CW, 'c_orange'], engine: ['1.3'], trans: ['CVT'], hp: 150 }]], { tier: 'cheap' });
  car('Volksvagon', [['Jettta', 22000, 2011, 2026, 'sedan', { colors: CW, engine: ['1.4', '1.6'], trans: ['MT', 'DSG'], hp: 150 }], ['Caddy', 24000, 2010, 2026, 'van', { colors: CW, engine: ['1.6d', '2.0d'], trans: ['MT', 'DSG'], hp: 102 }], ['ID.4', 45000, 2021, 2026, 'suv', { colors: CW, engine: ['EV'], trans: ['EV'], drive: 'RWD', hp: 204, dep: 0.17, art: { ev: true } }], ['Multivan T6', 55000, 2015, 2024, 'van', { colors: [...CW, 'c_orange'], engine: ['2.0d'], trans: ['DSG'], hp: 150, floor: 0.3 }]], { tier: 'mid' });
  car('Toyoda', [['Yariss', 16000, 2006, 2026, 'hatch', { colors: [...CW, 'c_yellow'], engine: ['1.3', '1.5'], trans: ['MT', 'CVT'], hp: 99, floor: 0.3 }], ['Avensiss', 24000, 2003, 2018, 'sedan', { colors: CW, engine: ['1.8', '2.0'], trans: ['MT', 'AT'], hp: 147, floor: 0.28 }], ['C‑HRR', 26000, 2017, 2026, 'suv', { colors: [...CW, 'c_teal'], engine: ['1.8h', '2.0'], trans: ['CVT'], hp: 140 }], ['GR86', 30000, 2021, 2026, 'coupe', { colors: SPORT, engine: ['2.4'], trans: ['MT', 'AT'], drive: 'RWD', hp: 234, floor: 0.4 }], ['Sekvoya', 65000, 2022, 2026, 'suv', { colors: CW, engine: ['3.4h'], trans: ['AT'], drive: '4WD', hp: 437 }]], { tier: 'mid', dep: 0.09 });
  car('Nissen', [['Kashkai', 22000, 2007, 2026, 'suv', { colors: CW, engine: ['1.6', '2.0'], trans: ['MT', 'CVT'], drive: 'AWD', hp: 144 }], ['Note', 13000, 2005, 2020, 'hatch', { colors: CW, engine: ['1.4', '1.6'], trans: ['MT', 'AT'], hp: 88 }], ['Leaff', 32000, 2011, 2026, 'hatch', { colors: CW, engine: ['EV'], trans: ['EV'], hp: 150, dep: 0.2, floor: 0.12, art: { ev: true } }], ['Z (RZ34)', 42000, 2022, 2026, 'coupe', { colors: SPORT, engine: ['3.0'], trans: ['MT', 'AT'], drive: 'RWD', hp: 400 }]], { tier: 'mid' });
  car('Hondo', [['Jazzz', 15000, 2008, 2026, 'hatch', { colors: CW, engine: ['1.3', '1.5'], trans: ['MT', 'CVT'], hp: 102, floor: 0.3 }], ['Civik 8 «5D»', 18000, 2006, 2011, 'hatch', { colors: CW, engine: ['1.8'], trans: ['MT', 'AMT'], hp: 140 }], ['S2000', 32000, 1999, 2009, 'roadster', { colors: ['c_silver', 'c_red', 'c_yellow', 'c_black', 'c_white'], engine: ['2.0'], trans: ['MT'], drive: 'RWD', hp: 240, retro: 15, hype: 1.6, rare: 1 }]], { tier: 'mid' });
  car('Mazdo', [['3', 20000, 2009, 2026, 'hatch', { colors: [...CW, 'c_red'], engine: ['1.6', '2.0'], trans: ['MT', 'AT'], hp: 150 }], ['CX‑60', 45000, 2022, 2026, 'suv', { colors: CW, engine: ['2.5h', '3.3d'], trans: ['AT'], drive: 'AWD', hp: 327 }]], { tier: 'mid' });
  car('Mitsubishy', [['ASXX', 20000, 2010, 2026, 'suv', { colors: CW, engine: ['1.6', '2.0'], trans: ['MT', 'CVT'], drive: 'AWD', hp: 150 }], ['L200', 30000, 2006, 2026, 'pickup', { colors: CW, engine: ['2.4d'], trans: ['MT', 'AT'], drive: '4WD', hp: 181 }], ['3000GT VR‑4', 40000, 1990, 2000, 'coupe', { colors: ['c_red', 'c_black', 'c_white', 'c_yellow'], engine: ['3.0'], trans: ['MT'], drive: 'AWD', hp: 320, retro: 20, hype: 1.4 }]], { tier: 'mid' });
  car('Subaro', [['BRZZ', 30000, 2012, 2026, 'coupe', { colors: [...SPORT, 'c_blue'], engine: ['2.0', '2.4'], trans: ['MT', 'AT'], drive: 'RWD', hp: 228 }], ['Legasy B4', 28000, 2003, 2014, 'sedan', { colors: CW, engine: ['2.0', '2.5'], trans: ['MT', 'AT'], drive: 'AWD', hp: 260 }]], { tier: 'mid' });
  car('Hyondai', [['i30', 18000, 2007, 2026, 'hatch', { colors: CW, engine: ['1.4', '1.6'], trans: ['MT', 'AT'], hp: 130 }], ['Ioniq 5', 45000, 2021, 2026, 'suv', { colors: ['c_white', 'c_gray', 'c_teal', 'c_black', 'c_matte'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 325, dep: 0.17, art: { ev: true } }], ['Staria', 40000, 2021, 2026, 'van', { colors: CW, engine: ['2.2d', '3.5'], trans: ['AT'], hp: 177 }]], { tier: 'mid' });
  car('Kio', [['Ceedd', 18000, 2007, 2026, 'hatch', { colors: CW, engine: ['1.4', '1.6'], trans: ['MT', 'AT'], hp: 128 }], ['Sorrento', 35000, 2009, 2026, 'suv', { colors: CW, engine: ['2.2d', '2.5'], trans: ['AT'], drive: 'AWD', hp: 199 }], ['Carnivall', 40000, 2014, 2026, 'van', { colors: CW, engine: ['2.2d', '3.5'], trans: ['AT'], hp: 199 }], ['EV9', 60000, 2023, 2026, 'suv', { colors: ['c_white', 'c_black', 'c_gray', 'c_green'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 384, dep: 0.17, art: { ev: true } }]], { tier: 'mid' });
  car('Fard', [['Fiesto', 14000, 2008, 2019, 'hatch', { colors: CW, engine: ['1.0', '1.6'], trans: ['MT', 'AT'], hp: 100 }], ['Mondeo 4', 24000, 2007, 2014, 'sedan', { colors: CW, engine: ['2.0', '2.3'], trans: ['MT', 'AT'], hp: 145 }], ['Kuga', 28000, 2012, 2026, 'suv', { colors: CW, engine: ['1.5', '2.0d'], trans: ['AT'], drive: 'AWD', hp: 150 }], ['Ford GT (2017)', 450000, 2017, 2022, 'super', { colors: ['c_blue', 'c_white', 'c_black', 'c_red'], engine: ['3.5'], trans: ['AT'], drive: 'RWD', hp: 660, rare: 2, hype: 1.6, dep: 0, fixed: true, art: { stripes: true, wing: true } }]], { tier: 'mid' });
  car('Opal', [['Vektra C', 20000, 2002, 2008, 'sedan', { colors: CW, engine: ['1.8', '2.2'], trans: ['MT', 'AT'], hp: 140 }], ['Insignio', 28000, 2008, 2022, 'sedan', { colors: CW, engine: ['1.6', '2.0'], trans: ['MT', 'AT'], hp: 170 }], ['Zafiro', 20000, 2005, 2019, 'van', { colors: CW, engine: ['1.8'], trans: ['MT', 'AT'], hp: 140 }]], { tier: 'cheap' });
  car('Pejo', [['3008', 30000, 2016, 2026, 'suv', { colors: CW, engine: ['1.6', '1.2'], trans: ['AT'], hp: 150 }], ['Partnerr', 17000, 2008, 2026, 'van', { colors: CW, engine: ['1.6d'], trans: ['MT'], hp: 90 }]], { tier: 'cheap' });
  // Chinese newcomers that fill every lot now
  car('Gilly', [['Atlass Pro', 25000, 2021, 2026, 'suv', { colors: CW, engine: ['1.5'], trans: ['DCT'], drive: 'AWD', hp: 177 }], ['Emgrandd', 15000, 2021, 2026, 'sedan', { colors: CW, engine: ['1.5'], trans: ['MT', 'CVT'], hp: 122 }]], { tier: 'cheap', dep: 0.15 });
  car('Cheri', [['Arrizo 8', 22000, 2022, 2026, 'sedan', { colors: CW, engine: ['1.6'], trans: ['DCT'], hp: 186 }]], { tier: 'cheap', dep: 0.16 });
  car('Exiid', [['TXL', 30000, 2020, 2026, 'suv', { colors: CW, engine: ['1.6', '2.0'], trans: ['DCT'], drive: 'AWD', hp: 197 }], ['RX', 36000, 2023, 2026, 'suv', { colors: CW, engine: ['2.0'], trans: ['DCT'], drive: 'AWD', hp: 249 }]], { tier: 'mid', dep: 0.16 });
  car('Tenk', [['300', 38000, 2021, 2026, 'jeep', { colors: ['c_khaki', 'c_black', 'c_white', 'c_gray', 'c_green'], engine: ['2.0'], trans: ['AT'], drive: '4WD', hp: 220 }], ['500', 52000, 2022, 2026, 'suv', { colors: LUX, engine: ['2.0h'], trans: ['AT'], drive: '4WD', hp: 354 }]], { tier: 'mid', dep: 0.15 });
  car('Changann', [['UNI‑K', 30000, 2021, 2026, 'suv', { colors: CW, engine: ['2.0'], trans: ['AT'], drive: 'AWD', hp: 226 }], ['CS55 Plus', 21000, 2021, 2026, 'suv', { colors: CW, engine: ['1.5'], trans: ['DCT'], hp: 181 }]], { tier: 'cheap', dep: 0.16 });
  car('Джетур', [['Dashing', 25000, 2022, 2026, 'suv', { colors: [...CW, 'c_teal'], engine: ['1.5', '1.6'], trans: ['DCT'], hp: 197 }], ['T2', 35000, 2023, 2026, 'jeep', { colors: ['c_khaki', 'c_gray', 'c_black', 'c_white'], engine: ['2.0'], trans: ['DCT'], drive: '4WD', hp: 254 }]], { tier: 'cheap', dep: 0.16 });
  car('Вояж', [['Free', 50000, 2021, 2026, 'suv', { colors: LUX, engine: ['1.5h'], trans: ['EV'], drive: 'AWD', hp: 490, dep: 0.17, art: { ev: true } }], ['Dreamer', 60000, 2022, 2026, 'van', { colors: LUX, engine: ['1.5h'], trans: ['EV'], drive: 'AWD', hp: 435, dep: 0.17, art: { ev: true } }]], { tier: 'premium', dep: 0.17 });
  car('BYT', [['Song Plus', 30000, 2020, 2026, 'suv', { colors: CW, engine: ['1.5h'], trans: ['EV'], hp: 218, art: { ev: true } }], ['Dolfin', 22000, 2021, 2026, 'hatch', { colors: ['c_white', 'c_pink', 'c_teal', 'c_gray'], engine: ['EV'], trans: ['EV'], hp: 204, art: { ev: true } }]], { tier: 'mid', dep: 0.16 });
  car('Xiaomo', [['SU7', 35000, 2024, 2026, 'sedan', { colors: ['c_teal', 'c_gray', 'c_purple', 'c_white', 'c_black', 'c_yellow'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 673, hype: 1.15, art: { ev: true } }], ['YU7', 38000, 2025, 2026, 'suv', { colors: ['c_teal', 'c_gray', 'c_white', 'c_black', 'c_orange'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 690, hype: 1.1, art: { ev: true } }]], { tier: 'premium', dep: 0.15 });
  // premium
  car('BMV', [['1 F20', 28000, 2011, 2019, 'hatch', { colors: CW, engine: ['1.6', '2.0'], trans: ['AT'], drive: 'RWD', hp: 136 }], ['X3 G01', 50000, 2017, 2026, 'suv', { colors: CW, engine: ['2.0', '3.0d'], trans: ['AT'], drive: 'AWD', hp: 252 }], ['X6 F16', 75000, 2014, 2019, 'suv', { colors: CW, engine: ['3.0d', '4.4'], trans: ['AT'], drive: 'AWD', hp: 381 }], ['Z4', 55000, 2019, 2026, 'roadster', { colors: SPORT, engine: ['2.0', '3.0'], trans: ['AT', 'MT'], drive: 'RWD', hp: 340 }], ['i4', 55000, 2021, 2026, 'sedan', { colors: CW, engine: ['EV'], trans: ['EV'], drive: 'RWD', hp: 340, dep: 0.17, art: { ev: true } }]], { tier: 'premium', dep: 0.12 });
  car('Merzedes', [['A‑класс W177', 35000, 2018, 2026, 'hatch', { colors: CW, engine: ['1.3', '2.0'], trans: ['AT'], hp: 163 }], ['GLE W167', 75000, 2019, 2026, 'suv', { colors: CW, engine: ['2.0', '3.0'], trans: ['AT'], drive: 'AWD', hp: 367 }], ['CLS W219', 70000, 2004, 2010, 'sedan', { colors: CW, engine: ['3.5', '5.5'], trans: ['AT'], drive: 'RWD', hp: 272 }], ['Vito', 40000, 2014, 2026, 'van', { colors: CW, engine: ['2.1d'], trans: ['MT', 'AT'], drive: 'RWD', hp: 163 }], ['G 63 AMG', 180000, 2018, 2026, 'jeep', { colors: ['c_black', 'c_white', 'c_matte', 'c_green', 'c_gray'], engine: ['4.0'], trans: ['AT'], drive: '4WD', hp: 585, dep: 0.06, floor: 0.4, art: { lights: 'round' } }]], { tier: 'premium', dep: 0.12 });
  car('Audy', [['A3 8V', 28000, 2012, 2020, 'hatch', { colors: CW, engine: ['1.4', '2.0'], trans: ['DSG'], hp: 150 }], ['Q5', 50000, 2008, 2026, 'suv', { colors: CW, engine: ['2.0', '3.0'], trans: ['AT'], drive: 'AWD', hp: 249 }], ['e‑tron GT', 105000, 2021, 2026, 'sedan', { colors: ['c_gray', 'c_blue', 'c_red', 'c_white', 'c_black'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 598, dep: 0.2, art: { ev: true } }]], { tier: 'premium', dep: 0.12 });
  car('Volvoo', [['S60', 40000, 2010, 2026, 'sedan', { colors: CW, engine: ['2.0'], trans: ['AT'], hp: 250 }], ['XC60', 48000, 2008, 2026, 'suv', { colors: CW, engine: ['2.0', '2.0h'], trans: ['AT'], drive: 'AWD', hp: 250 }]], { tier: 'premium', dep: 0.12 });
  car('Infinitti', [['QX80', 75000, 2010, 2026, 'suv', { colors: LUX, engine: ['5.6'], trans: ['AT'], drive: '4WD', hp: 400 }], ['Q50', 40000, 2013, 2024, 'sedan', { colors: CW, engine: ['2.0', '3.0'], trans: ['AT'], drive: 'AWD', hp: 300 }]], { tier: 'premium', dep: 0.13 });
  car('Kadillak', [['Escalade', 85000, 2015, 2026, 'suv', { colors: LUX, engine: ['6.2'], trans: ['AT'], drive: '4WD', hp: 420 }], ['CT6', 60000, 2016, 2020, 'sedan', { colors: LUX, engine: ['3.0'], trans: ['AT'], drive: 'AWD', hp: 404 }]], { tier: 'premium', dep: 0.13 });
  car('Genezis', [['G80', 55000, 2016, 2026, 'sedan', { colors: LUX, engine: ['2.5', '3.5'], trans: ['AT'], drive: 'AWD', hp: 380 }], ['GV80', 60000, 2020, 2026, 'suv', { colors: LUX, engine: ['2.5', '3.5'], trans: ['AT'], drive: 'AWD', hp: 380 }]], { tier: 'premium', dep: 0.13 });
  car('Lexsus', [['IS 250', 38000, 2005, 2013, 'sedan', { colors: CW, engine: ['2.5'], trans: ['AT'], drive: 'RWD', hp: 208, floor: 0.25 }], ['ES 250', 42000, 2018, 2026, 'sedan', { colors: CW, engine: ['2.5', '2.5h'], trans: ['AT'], hp: 200 }]], { tier: 'premium', dep: 0.1 });
  car('Jeepp', [['Wrangler', 40000, 2007, 2026, 'jeep', { colors: ['c_black', 'c_white', 'c_red', 'c_khaki', 'c_orange', 'c_blue'], engine: ['2.0', '3.6'], trans: ['MT', 'AT'], drive: '4WD', hp: 285, art: { lights: 'round' } }], ['Grand Cherokii', 45000, 2011, 2026, 'suv', { colors: CW, engine: ['3.6', '3.0d'], trans: ['AT'], drive: '4WD', hp: 286 }]], { tier: 'mid', dep: 0.12 });
  car('Hammer', [['H2', 55000, 2002, 2009, 'jeep', { colors: ['c_black', 'c_yellow', 'c_white', 'c_red'], engine: ['6.0'], trans: ['AT'], drive: '4WD', hp: 325, retro: 20, hype: 1.15 }], ['EV', 110000, 2022, 2026, 'pickup', { colors: ['c_white', 'c_black', 'c_gray'], engine: ['EV'], trans: ['EV'], drive: 'AWD', hp: 1000, dep: 0.17, art: { ev: true } }]], { tier: 'premium' });
  // exotics
  car('Мазерати', [['Ghibli', 75000, 2013, 2023, 'sedan', { colors: LUX, engine: ['3.0'], trans: ['AT'], drive: 'RWD', hp: 350, dep: 0.17 }], ['MC20', 220000, 2021, 2026, 'super', { colors: ['c_white', 'c_blue', 'c_black', 'c_yellow'], engine: ['3.0'], trans: ['AT'], drive: 'RWD', hp: 630 }]], { tier: 'lux', dep: 0.14, floor: 0.25 });
  car('Астон Мартынн', [['DB11', 205000, 2016, 2023, 'coupe', { colors: ['c_green', 'c_silver', 'c_black', 'c_white', 'c_navy'], engine: ['5.2', '4.0'], trans: ['AT'], drive: 'RWD', hp: 630 }], ['DB5 (1964)', 13000, 1963, 1965, 'classic', { colors: ['c_silver', 'c_green', 'c_navy'], engine: ['4.0'], trans: ['MT'], drive: 'RWD', hp: 282, retro: 15, hype: 50, rare: 4, art: { chrome: true } }]], { tier: 'lux', dep: 0.12 });
  car('МакЛарренн', [['720S', 300000, 2017, 2023, 'super', { colors: ['c_orange', 'c_white', 'c_black', 'c_blue', 'c_lime'], engine: ['4.0'], trans: ['AT'], drive: 'RWD', hp: 720, art: { wedge: true } }], ['F1 (1994)', 815000, 1993, 1998, 'super', { colors: ['c_silver', 'c_orange', 'c_black'], engine: ['6.1'], trans: ['MT'], drive: 'RWD', hp: 627, retro: 10, hype: 25, rare: 5, dep: 0, fixed: true, art: { wedge: true } }]], { tier: 'lux', dep: 0.1, floor: 0.35 });
  car('Бугатте', [['Veyron', 1700000, 2005, 2015, 'super', { colors: ['c_black', 'c_blue', 'c_red', 'c_silver'], engine: ['8.0'], trans: ['AT'], drive: 'AWD', hp: 1001, rare: 3, hype: 1.0, dep: 0.03, floor: 0.6 }], ['Chiron', 3000000, 2016, 2024, 'super', { colors: ['c_blue', 'c_black', 'c_white'], engine: ['8.0'], trans: ['AT'], drive: 'AWD', hp: 1500, rare: 4, dep: 0.01, floor: 0.8 }]], { tier: 'lux' });
  car('Пагани', [['Huayra', 2600000, 2012, 2018, 'super', { colors: ['c_silver', 'c_black', 'c_blue', 'c_white'], engine: ['6.0'], trans: ['AT'], drive: 'RWD', hp: 730, rare: 4, dep: 0, fixed: true, art: { wedge: true, wing: true } }]], { tier: 'lux' });
  car('Ferrara', [['California T', 200000, 2014, 2017, 'coupe', { colors: ['c_red', 'c_white', 'c_black', 'c_gray'], engine: ['3.9'], trans: ['AT'], drive: 'RWD', hp: 560 }], ['Purosangue', 400000, 2023, 2026, 'suv', { colors: ['c_red', 'c_black', 'c_gray', 'c_white'], engine: ['6.5'], trans: ['AT'], drive: 'AWD', hp: 725, dep: 0.03 }]], { tier: 'lux', dep: 0.08, floor: 0.35 });
  car('Lamborjini', [['Revuelto', 600000, 2024, 2026, 'super', { colors: ['c_lime', 'c_orange', 'c_matte', 'c_white', 'c_blue'], engine: ['6.5h'], trans: ['AT'], drive: 'AWD', hp: 1015, dep: 0.03, art: { wedge: true } }], ['Миура (1967)', 20000, 1966, 1973, 'super', { colors: ['c_orange', 'c_lime', 'c_red', 'c_yellow'], engine: ['3.9'], trans: ['MT'], drive: 'RWD', hp: 350, retro: 10, hype: 100, rare: 4, art: { wedge: true } }]], { tier: 'lux', dep: 0.08, floor: 0.35 });
  car('Rols‑Roys', [['Ghostt', 330000, 2010, 2026, 'limo', { colors: LUX, engine: ['6.75'], trans: ['AT'], drive: 'AWD', hp: 563, art: { twotone: 'c_silver' } }]], { tier: 'lux', dep: 0.12 });
  car('Bentlee', [['Flying Spurr', 210000, 2013, 2026, 'sedan', { colors: LUX, engine: ['4.0', '6.0'], trans: ['AT'], drive: 'AWD', hp: 626 }]], { tier: 'lux', dep: 0.14 });
  // Japanese and Soviet classics, bought by collectors
  car('Toyoda', [['AE86 Трено', 9000, 1983, 1987, 'hatch', { colors: ['c_white', 'c_black', 'c_red'], engine: ['1.6'], trans: ['MT'], drive: 'RWD', hp: 130, retro: 15, hype: 3.5, rare: 2 }], ['Land Kruzer 70', 40000, 1984, 2026, 'jeep', { colors: ['c_white', 'c_beige', 'c_khaki', 'c_gray'], engine: ['4.5d'], trans: ['MT'], drive: '4WD', hp: 205, floor: 0.5, art: { lights: 'round' } }]], { tier: 'mid' });
  car('Nissen', [['Skylane GT‑R R32', 30000, 1989, 1994, 'coupe', { colors: ['c_gray', 'c_white', 'c_black', 'c_red'], engine: ['2.6'], trans: ['MT'], drive: 'AWD', hp: 280, retro: 15, hype: 2.2, rare: 2 }]], { tier: 'mid' });
  car('Mazdo', [['RX‑7 FC', 18000, 1985, 1992, 'coupe', { colors: ['c_red', 'c_white', 'c_black', 'c_silver'], engine: ['1.3R'], trans: ['MT'], drive: 'RWD', hp: 185, retro: 15, hype: 1.8, rare: 1 }]], { tier: 'mid' });
  car('Волго', [['ГАЗ‑3110', 9000, 1997, 2005, 'sedan', { colors: OLD, engine: ['2.3', '2.4'], trans: ['MT'], drive: 'RWD', hp: 131, retro: 30 }], ['ГАЗ‑13 «Чайка»', 15000, 1959, 1981, 'limo', { colors: ['c_black'], engine: ['5.5'], trans: ['AT'], drive: 'RWD', hp: 195, retro: 15, hype: 6, rare: 3, art: { chrome: true, long: true } }]], { tier: 'cheap', floor: 0.3 });
  car('ЗИЛок', [['111 «Членовоз»', 25000, 1958, 1967, 'limo', { colors: ['c_black'], engine: ['6.0'], trans: ['AT'], drive: 'RWD', hp: 200, retro: 15, hype: 8, rare: 4, art: { chrome: true, long: true } }]], { tier: 'lux' });
  car('ИЖик', [['2715 «Каблук»', 3500, 1972, 2001, 'van', { colors: OLD, engine: ['1.5'], trans: ['MT'], drive: 'RWD', hp: 75, retro: 30, hype: 1.1 }], ['Ода', 5000, 1999, 2005, 'van', { colors: CW, engine: ['1.7'], trans: ['MT'], drive: 'RWD', hp: 85 }]], { tier: 'cheap', floor: 0.3 });
  car('Газелька', [['Бизнес', 15000, 2010, 2026, 'van', { colors: ['c_white', 'c_silver', 'c_blue', 'c_yellow'], engine: ['2.7', '2.8d'], trans: ['MT'], drive: 'RWD', hp: 120, floor: 0.3 }], ['Next', 22000, 2013, 2026, 'van', { colors: ['c_white', 'c_silver', 'c_blue'], engine: ['2.8d'], trans: ['MT'], drive: 'RWD', hp: 150 }]], { tier: 'cheap' });

  // ------------------------------------------------------------------ BIKES
  const bike = (brand, name, price, year, t, colors, o = {}) => add('bikes', brand, name, price, year, { t }, { colors, vars: [['', 1]], ...o });
  bike('Мерида', 'Big.Nine 300', 900, 2023, 'mtb', ['black', 'green', 'red']);
  bike('Скотт', 'Spark RC 900', 6500, 2023, 'mtb', ['black', 'red', 'white'], { dep: 0.12 });
  bike('Кьюб', 'Attention SL', 1300, 2023, 'mtb', ['grey', 'blue', 'green']);
  bike('Форвард', 'Sporting 27.5', 250, 2022, 'mtb', ['black', 'orange', 'blue']);
  bike('Кольнаго', 'V4Rs', 14000, 2024, 'road', ['white', 'black', 'red'], { dep: 0.12 });
  bike('Пинарелло', 'Dogma F', 13000, 2024, 'road', ['black', 'blue', 'red'], { dep: 0.12 });
  bike('ВанМуф', 'S5 (электро)', 3500, 2023, 'city', ['black', 'grey'], { dep: 0.18 });
  bike('Сурон', 'Light Bee X (электро)', 4500, 2023, 'naked', ['black', 'grey'], { dep: 0.1 });
  bike('Сегвей', 'Ninebott P100', 1600, 2023, 'scooter', ['black', 'grey']);
  bike('Hondo', 'Super Cub C125', 3800, 2022, 'moped', ['red', 'blue', 'green', 'white'], { dep: 0.05 });
  bike('Hondo', 'Africa Twinn', 16000, 2022, 'adv', ['white', 'red', 'black']);
  bike('Hondo', 'Gold Wingg', 26000, 2022, 'cruiser', ['red', 'black', 'grey']);
  bike('Yamahha', 'TMAXX 560', 13000, 2022, 'moped', ['black', 'grey', 'blue']);
  bike('Suzuky', 'Hayabusso', 19000, 2022, 'sport', ['grey', 'blue', 'black', 'white']);
  bike('Suzuky', 'GSX‑R750', 12000, 2018, 'sport', ['blue', 'black', 'white']);
  bike('Kawasakki', 'Z900', 9500, 2022, 'naked', ['lime', 'black', 'grey']);
  bike('Kawasakki', 'Ninja H2R', 55000, 2022, 'sport', ['black', 'grey'], { rare: 2, dep: 0.04 });
  bike('КТМм', '390 Duke', 6000, 2023, 'naked', ['orange', 'black']);
  bike('КТМм', '1290 Super Adventure', 21000, 2022, 'adv', ['orange', 'black', 'white']);
  bike('Триумф', 'Bonnevillee T120', 13000, 2021, 'classic', ['black', 'red', 'cream', 'green']);
  bike('Триумф', 'Street Triple', 11000, 2022, 'naked', ['grey', 'black', 'red']);
  bike('Роял Энфилд', 'Classic 350', 4500, 2022, 'classic', ['black', 'red', 'khaki', 'green']);
  bike('Harlee‑Davidsan', 'Road Glidee', 28000, 2022, 'cruiser', ['black', 'red', 'grey']);
  bike('Индиан', 'Chieftain', 25000, 2022, 'cruiser', ['red', 'black', 'grey']);
  bike('Иж', 'Планета‑5', 450, 1987, 'classic', ['red', 'blue', 'black'], { retro: 25, hype: 1.6, fixed: true, price: 700 });
  bike('Иж', 'Юпитер‑5', 450, 1985, 'classic', ['blue', 'red', 'black'], { retro: 25, hype: 1.4, fixed: true, price: 600 });
  bike('Тула', 'Муравей (грузовой)', 300, 1985, 'moped', ['blue', 'red'], { retro: 25, hype: 1.2, fixed: true, price: 450 });
  bike('Рига', 'Рига‑13 (мопед)', 150, 1985, 'moped', ['red', 'blue'], { retro: 25, hype: 1.4, fixed: true, price: 300 });
  bike('Мокик', 'Карпаты‑2', 150, 1988, 'moped', ['red', 'blue', 'green'], { retro: 25, hype: 1.3, fixed: true, price: 280 });

  // ------------------------------------------------------------------ ELECTRONICS
  const lap = (brand, name, price, year, colors, o = {}) => add('electronics', brand, name, price, year, { t: 'laptop', logo: brand === 'Pear' ? 'pear' : 'text', txt: brand.toUpperCase() }, { colors, vars: o.vars || [['8/256 ГБ', 1], ['16/512 ГБ', 1.25], ['32/1 ТБ', 1.55]], ...o });
  lap('Pear', 'MacBuk Air M4 15"', 1199, 2025, ['midnight', 'silver', 'starlight', 'skyblue']);
  lap('Pear', 'MacBuk Pro 14" M5', 1599, 2025, ['spaceblack', 'silver']);
  lap('Pear', 'MacBuk Pro 16" M5 Max', 3499, 2026, ['spaceblack', 'silver'], { vars: [['36/1 ТБ', 1], ['64/2 ТБ', 1.3], ['128/4 ТБ', 1.75]] });
  lap('Pear', 'MacBuk (2008, белый)', 1099, 2008, ['white'], { retro: 15, vars: [['2/160 ГБ', 1]] });
  lap('Pear', 'MacBuk Neo', 599, 2026, ['silver', 'pink', 'yellow', 'skyblue']);
  lap('Azus', 'Vivobook 15', 549, 2024, ['silver', 'navy']);
  lap('Azus', 'ZenBuk 14 OLED', 999, 2024, ['navy', 'grey']);
  lap('Azus', 'TUF Gaming A15', 999, 2024, ['grey', 'black']);
  lap('Lenova', 'IdeaPad Slim 5', 699, 2024, ['grey', 'blue']);
  lap('Lenova', 'Yoga Slim 7x', 1199, 2024, ['grey', 'blue']);
  lap('Lenova', 'LOQ 15', 899, 2024, ['grey']);
  lap('HPP', 'Victus 16', 899, 2024, ['black', 'blue']);
  lap('HPP', 'Spectre x360', 1499, 2024, ['black', 'blue']);
  lap('Delll', 'Inspiron 15', 599, 2024, ['silver', 'black']);
  lap('Delll', 'Alienware m18', 2499, 2024, ['black']);
  lap('MSE', 'Katana 15', 1099, 2024, ['black']);
  lap('MSE', 'Titan 18 HX', 4999, 2024, ['black'], { vars: [['64/4 ТБ', 1]] });
  lap('Acerr', 'Swift Go 14', 799, 2024, ['silver']);
  lap('Huawai', 'MateBuk D16', 799, 2024, ['grey', 'silver']);
  lap('Xiaomo', 'RedmoBuk Pro 15', 899, 2023, ['grey']);
  lap('Samsong', 'Galaxi Buk4 Pro', 1449, 2024, ['grey', 'silver']);
  lap('Gugle', 'Pixlbuk Go', 649, 2022, ['black', 'pink']);
  const tab = (brand, name, price, year, colors, o = {}) => add('electronics', brand, name, price, year, { t: 'tablet', logo: brand === 'Pear' ? 'pear' : 'text', txt: brand.toUpperCase() }, { colors, vars: o.vars || GB([64, 256, 512]), ...o });
  tab('Pear', 'iPed 11 (A16)', 349, 2025, ['silver', 'blue', 'pink', 'yellow'], { vars: GB([128, 256, 512]) });
  tab('Pear', 'iPed Air M3 13"', 799, 2025, ['spacegray', 'blue', 'purple', 'starlight'], { vars: GB([128, 256, 512, 1024]) });
  tab('Pear', 'iPed Pro 13" M5', 1299, 2025, ['spaceblack', 'silver'], { vars: GB([256, 512, 1024, 2048]) });
  tab('Pear', 'iPed mini 7', 499, 2024, ['spacegray', 'blue', 'purple', 'starlight'], { vars: GB([128, 256, 512]) });
  tab('Pear', 'iPed 2 (2011)', 499, 2011, ['black', 'white'], { retro: 15, vars: GB([16, 32, 64]) });
  tab('Samsong', 'Galaxi Tab S9 FE', 449, 2023, ['grey', 'silver', 'mint', 'lilac']);
  tab('Samsong', 'Galaxi Tab A9+', 219, 2023, ['grey', 'silver', 'navy']);
  tab('Xiaomo', 'Pad 7 Pro', 449, 2025, ['grey', 'green', 'sky']);
  tab('Xiaomo', 'Redmo Pad SE', 199, 2023, ['grey', 'green', 'lilac']);
  tab('Lenova', 'Tab P12', 349, 2023, ['grey']);
  tab('Huawai', 'MatePed Pro 13.2', 999, 2024, ['black', 'white', 'green']);
  tab('Kindel', 'Scribe', 399, 2024, ['grey']);
  tab('Kindel', 'Oasis', 249, 2019, ['grey', 'gold']);
  tab('PocketBuk', 'Era Color', 229, 2024, ['black', 'blue']);
  const cam = (brand, name, price, year, o = {}) => add('electronics', brand, name, price, year, { t: 'camera', style: o.style || 'mirrorless', txt: brand.toUpperCase() }, { colors: o.colors || ['black'], vars: [[['Только тушка', 'Тільки тушка', 'Body only'], 1], [['С китовым объективом', 'З китовим об’єктивом', 'With kit lens'], 1.2]], ...o });
  cam('Canonn', 'EOS R8', 1499, 2023);
  cam('Canonn', 'EOS R50', 679, 2023, { colors: ['black', 'white'] });
  cam('Canonn', 'PowerShot G7 X Mark III', 749, 2019, { style: 'compact', colors: ['black', 'silver'] });
  cam('Canonn', 'IXUS 185 (мыльница)', 129, 2017, { style: 'compact', colors: ['black', 'silver', 'red'], hype: 1.6 });
  cam('Sonny', 'RX100 VII', 1299, 2019, { style: 'compact' });
  cam('Sonny', 'Alfa 1 II', 6499, 2024);
  cam('Sonny', 'Cyber‑shot DSC‑W800 (Y2K)', 109, 2014, { style: 'compact', colors: ['silver', 'black', 'pink'], hype: 1.8 });
  cam('Fujifim', 'X‑S20', 1299, 2023, { colors: ['black'] });
  cam('Fujifim', 'Instax Mini 12', 79, 2023, { style: 'compact', colors: ['white', 'pink', 'blue', 'green', 'purple'] });
  cam('Fujifim', 'GFX100RF', 4899, 2025, { colors: ['black', 'silver'] });
  cam('Nikkon', 'Z6 III', 2499, 2024);
  cam('Nikkon', 'Coolpix P1000', 999, 2018, { style: 'compact' });
  cam('Panasonnik', 'Lumix S5 II', 1999, 2023);
  cam('Panasonnik', 'Lumix GH7', 2199, 2024);
  cam('Рикох', 'GR IIIx', 999, 2021, { style: 'compact', hype: 1.3 });
  cam('Полароид', 'Now+ Gen 2', 149, 2023, { style: 'compact', colors: ['white', 'black', 'blue'] });
  cam('Хассельблад', 'X2D 100C', 8199, 2022);
  cam('Пентакс', 'K1000 (плёнка)', 300, 1976, { style: 'dslr', colors: ['silver'], fixed: true, price: 260 });
  cam('Конника', 'Big Mini (плёнка)', 120, 1990, { style: 'compact', colors: ['black', 'silver'], fixed: true, price: 280, hype: 1.2 });
  cam('Киев', '88 (среднеформатная)', 200, 1985, { style: 'dslr', colors: ['silver'], fixed: true, price: 220 });
  cam('ФЭД', '5В (дальномер)', 50, 1980, { style: 'compact', colors: ['black'], fixed: true, price: 60 });
  cam('GoPra', 'Hero 11 Black', 399, 2022, { style: 'action' });
  cam('Инста360', 'X4', 499, 2024, { style: 'action' });
  cam('DGI', 'Osmo Action 5 Pro', 349, 2024, { style: 'action' });
  const dr = (brand, name, price, year, o = {}) => add('electronics', brand, name, price, year, { t: 'drone' }, { colors: o.colors || ['grey'], vars: o.vars || [['', 1], [['Fly More Combo', 'Fly More Combo', 'Fly More Combo'], 1.3]], ...o });
  dr('DGI', 'Mini 3', 469, 2022);
  dr('DGI', 'Mavik 4 Pro', 2049, 2025, { colors: ['grey', 'black'] });
  dr('DGI', 'Neo', 199, 2024, { colors: ['white', 'grey'] });
  dr('DGI', 'Inspire 3', 16499, 2023, { colors: ['black'], vars: one });
  dr('DGI', 'Agras T50 (агродрон)', 18000, 2023, { colors: ['grey'], vars: one, dep: 0.15 });
  dr('Аутел', 'EVO Lite+', 999, 2022, { colors: ['orange', 'grey'] });
  dr('Потенсик', 'Atom SE', 229, 2023, { colors: ['grey'] });
  add('electronics', 'Metta', 'Quest 3S', 299, 2024, { t: 'vr' }, { colors: ['white'], vars: GB([128, 256]) });
  add('electronics', 'Metta', 'Quest 2', 299, 2020, { t: 'vr' }, { colors: ['white'], vars: GB([128, 256]) });
  add('electronics', 'Sonny', 'PS VR2', 549, 2023, { t: 'vr' }, { colors: ['white'], vars: one });
  add('electronics', 'Валв', 'Index (полный комплект)', 999, 2019, { t: 'vr' }, { colors: ['black'], vars: one });
  const mon = (brand, name, price, year, o = {}) => add('electronics', brand, name, price, year, { t: 'monitor', pear: brand === 'Pear' }, { colors: o.colors || ['black'], vars: one, ...o });
  mon('Pear', 'Studio Display 27"', 1599, 2022, { colors: ['silver'] });
  mon('Pear', 'Pro Display XDR', 4999, 2019, { colors: ['silver'] });
  mon('Delll', 'UltraSharp U2723QE 27" 4K', 579, 2022);
  mon('LJ', 'UltraGear 27" OLED 240 Гц', 899, 2024);
  mon('Azus', 'RAG Swift 32" OLED', 1299, 2024);
  mon('Samsong', 'Odyssey OLED G8 34"', 1299, 2023);
  mon('Xiaomo', 'Monitor A27i', 129, 2024);
  mon('Samsong', 'Телевизор QLED 65" Q80D', 1299, 2024);
  mon('LJ', 'Телевизор OLED 65" C4', 1999, 2024);
  mon('Sonny', 'Телевизор Bravia 8 55"', 1399, 2024);
  mon('Хайсенс', 'Телевизор 50" A6', 349, 2023);
  add('electronics', 'Pear', 'Mak mini M4', 599, 2024, { t: 'box' }, { colors: ['silver'], vars: [['16/256 ГБ', 1], ['24/512 ГБ', 1.35]] });
  add('electronics', 'Pear', 'Mak Studio M4 Max', 1999, 2025, { t: 'box' }, { colors: ['silver'], vars: [['36/512 ГБ', 1], ['64/1 ТБ', 1.3]] });
  add('electronics', 'Pear', 'Mak Pro (2019, «тёрка»)', 5999, 2019, { t: 'box' }, { colors: ['silver'], vars: one, dep: 0.25 });
  add('electronics', 'Pear', 'TV 4K (3‑го поколения)', 129, 2022, { t: 'box' }, { colors: ['black'], vars: GB([64, 128]) });
  add('electronics', 'Pear', 'HomePud 2', 299, 2023, { t: 'box' }, { colors: ['white', 'midnight'], vars: one });
  add('electronics', 'Синолоджи', 'DiskStation DS923+', 599, 2022, { t: 'box' }, { colors: ['black'], vars: one });
  add('electronics', 'Xiaomo', 'Робот‑пылесос S20+', 499, 2024, { t: 'box' }, { colors: ['white', 'black'], vars: one });
  add('electronics', 'Дайсон', 'V15 Detect', 749, 2021, { t: 'box' }, { colors: ['gold'], vars: one });
  add('electronics', 'Дайсон', 'Airwrap Complete', 599, 2022, { t: 'box' }, { colors: ['pink', 'navy'], vars: one, fake: 0.25 });
  add('electronics', 'Дайсон', 'Supersonic (фен)', 429, 2023, { t: 'box' }, { colors: ['pink', 'navy', 'grey'], vars: one });
  add('electronics', 'ДеЛонги', 'Кофемашина Magnifica S', 449, 2022, { t: 'box' }, { colors: ['black', 'silver'], vars: one });
  add('electronics', 'Неспрессо', 'Vertuo Pop', 129, 2023, { t: 'box' }, { colors: ['black', 'mint', 'pink'], vars: one });
  add('electronics', 'Логитеч', 'MX Keys S (клавиатура)', 109, 2023, { t: 'keyboard' }, { colors: ['grey', 'pink'], vars: one });
  add('electronics', 'Вутинг', '60HE (клавиатура)', 175, 2023, { t: 'keyboard' }, { colors: ['black', 'white'], vars: one });
  add('electronics', 'Razar', 'Huntsman V3 Pro', 249, 2023, { t: 'keyboard' }, { colors: ['black'], vars: one });
  add('electronics', 'Rolland', 'DJ‑контроллер DDJ‑FLX4', 299, 2022, { t: 'keyboard' }, { colors: ['black'], vars: one });

  // ------------------------------------------------------------------ CONSOLES
  const con = (brand, name, price, year, t, colors, o = {}) => add('consoles', brand, name, price, year, { t }, { colors, vars: o.vars || [['', 1], [['С 2 геймпадами и играми', 'З 2 геймпадами та іграми', 'Bundle: 2 pads + games'], 1.25]], ...o });
  con('Sonny', 'PlayStatien 4 Slim', 299, 2016, 'ps4', ['black', 'white']);
  con('Sonny', 'PlayStatien 5 Digital', 399, 2020, 'ps5', ['white']);
  con('Sonny', 'PSP 1000 «Толстая»', 249, 2005, 'psp', ['black', 'silver', 'white'], { retro: 15 });
  con('Sonny', 'PS one (мини)', 99, 2000, 'ps1', ['grey'], { retro: 15 });
  con('Microsaft', 'Ybox 360 E', 249, 2013, 'x360', ['black']);
  con('Microsaft', 'Ybox One X', 499, 2017, 'xone', ['black']);
  con('Microsaft', 'Ybox Series X Digital', 449, 2024, 'xsx', ['white']);
  con('Nintendu', 'Switsh 2 Mario Kart Bundle', 499, 2025, 'switch', ['black'], { vars: one, hype: 1.1 });
  con('Nintendu', 'Wii U', 299, 2012, 'wii', ['black', 'white'], { retro: 12 });
  con('Nintendu', 'New 2DS XL', 149, 2017, 'ds', ['black', 'white', 'purple']);
  con('Nintendu', 'GameBoi Advance', 99, 2001, 'gba', ['purple', 'black', 'white', 'pink'], { retro: 15 });
  con('Nintendu', 'GameBoi Pocket', 59, 1996, 'gbc', ['silver', 'red', 'black'], { retro: 15 });
  con('Nintendu', 'Virtual Boi', 179, 1995, 'gb', ['red'], { retro: 15, hype: 2.2, rare: 1 });
  con('Nintendu', 'SNES Classic Mini', 79, 2017, 'snes', ['grey'], { vars: one });
  con('Nintendu', 'Game & Watch: Zelda', 49, 2021, 'gba', ['green'], { vars: one });
  con('Segga', 'Saturn', 399, 1994, 'dream', ['black', 'white'], { retro: 15, hype: 1.2 });
  con('Segga', 'Game Gear', 149, 1990, 'gba', ['black'], { retro: 15 });
  con('Segga', 'Master System II', 99, 1990, 'mega', ['black'], { retro: 15 });
  con('Atary', 'Jaguar', 249, 1993, 'mega', ['black'], { retro: 15, hype: 1.3 });
  con('Сони × Нинтенду', 'Play Station (прототип SNES‑CD)', 20000, 1991, 'snes', ['grey'], { fixed: true, rare: 5, vars: one, fake: 0.3 });
  con('Anbernyk', 'RG406H', 199, 2024, 'switchlite', ['black', 'grey']);
  con('Ayaneu', 'Pocket S', 449, 2024, 'switchlite', ['black', 'white']);
  con('Lenova', 'Legion Go S', 599, 2025, 'deck', ['white', 'purple']);
  con('MSE', 'Claw 8 AI+', 899, 2025, 'deck', ['white']);
  con('Сюбор', 'Сюбор (клон Денди)', 30, 1995, 'dendy', ['black', 'grey'], { retro: 15, hype: 1.4 });
  con('Электронника', 'Видеоспорт (СССР)', 50, 1985, 'atari', ['black'], { retro: 15, hype: 2.2, fixed: true, price: 120 });

  // ------------------------------------------------------------------ ACCESSORIES
  const acc = (brand, name, price, year, t, colors, o = {}) => add('accessories', brand, name, price, year, { t }, { colors, vars: o.vars || one, ...o });
  acc('Pear', 'AirBuds 4 с шумодавом', 179, 2024, 'buds', ['white']);
  acc('Pear', 'AirBuds Max (USB‑C)', 549, 2024, 'headphones', ['midnight', 'starlight', 'blue', 'purple', 'orange']);
  acc('Pear', 'EarPuds (проводные)', 19, 2020, 'buds', ['white']);
  acc('Pear', 'MagSafe Battery Pack', 99, 2021, 'powerbank', ['white']);
  acc('Pear', 'Magic Mouse', 79, 2021, 'powerbank', ['white', 'black']);
  acc('Pear', 'Watch‑ремешок Ocean Band', 99, 2024, 'belt', ['orange', 'blue', 'white']);
  acc('Samsong', 'Galaxi Buds FE', 99, 2023, 'buds', ['white', 'black']);
  acc('Samsong', 'Galaxi Ring', 399, 2024, 'tracker', ['silver', 'black', 'gold']);
  acc('Nofing', 'Ear (3)', 179, 2025, 'buds', ['white', 'black']);
  acc('Nofing', 'Headphone (1)', 299, 2024, 'headphones', ['white', 'black']);
  acc('Sonny', 'WF‑1000XM5', 299, 2023, 'buds', ['black', 'silver']);
  acc('Sonny', 'ULT Field 1', 129, 2024, 'speaker', ['black', 'white', 'grey']);
  acc('Boze', 'QC Ultra Earbuds', 299, 2023, 'buds', ['black', 'white']);
  acc('Boze', 'SoundLink Flex', 149, 2023, 'speaker', ['black', 'blue', 'white']);
  acc('Xiaomo', 'Redmo Buds 6 Pro', 79, 2025, 'buds', ['black', 'white', 'purple']);
  acc('Xiaomo', 'Smart Band 9', 49, 2024, 'tracker', ['black', 'pink', 'blue', 'silver']);
  acc('Сенхайзер', 'Momentum 4', 349, 2022, 'headphones', ['black', 'white']);
  acc('Сенхайзер', 'HD 600', 399, 2020, 'headphones', ['grey']);
  acc('Бейерданамик', 'DT 770 Pro', 159, 2019, 'headphones', ['grey', 'black']);
  acc('Shurr', 'SM7B (микрофон)', 399, 2020, 'speaker2', ['black']);
  acc('Shurr', 'Aonic 215 (вкладыши)', 99, 2021, 'buds', ['black', 'clear']);
  acc('Хайперикс', 'Cloud III', 99, 2023, 'headphones', ['black', 'red']);
  acc('Стилсириес', 'Arctis Nova Pro', 349, 2022, 'headphones', ['black', 'white']);
  acc('Logitex', 'G Pro X Superlight 2 (мышь)', 159, 2023, 'powerbank', ['black', 'white', 'pink']);
  acc('JBK', 'Boombox 3', 499, 2022, 'speaker', ['black', 'camo']);
  acc('JBK', 'Go 4', 49, 2024, 'speaker', ['black', 'blue', 'red', 'pink', 'white']);
  acc('JBK', 'PartyBox 310', 549, 2022, 'speaker2', ['black']);
  acc('Marshell', 'Stanmore III', 379, 2022, 'speaker2', ['black', 'cream', 'brown']);
  acc('Marshell', 'Motif II A.N.C.', 199, 2023, 'buds', ['black']);
  acc('Ankerr', 'Prime 27650 mAh', 179, 2024, 'powerbank', ['black']);
  acc('Ankerr', 'Nano Power Bank (USB‑C)', 39, 2024, 'powerbank', ['black', 'pink', 'blue', 'green']);
  acc('Ankerr', 'Solix C1000 (электростанция)', 799, 2023, 'powerbank', ['grey'], { dep: 0.12 });
  acc('ЭкоФлоу', 'River 2 Pro', 599, 2023, 'powerbank', ['grey']);
  acc('ЭкоФлоу', 'Delta 2 Max', 1499, 2023, 'powerbank', ['grey']);
  acc('Ray‑Bann', 'Meta Wayfarer (смарт‑очки)', 299, 2023, 'glasses', ['black', 'brown']);
  acc('Ray‑Bann', 'Clubmaster', 183, 2023, 'glasses', ['black', 'brown']);
  acc('Ray‑Bann', 'Round Metal', 193, 2023, 'aviator', ['gold', 'silver', 'black']);
  acc('Persoll', '714 Steve McQueen', 520, 2023, 'glasses', ['brown', 'black']);
  acc('Oaklee', 'Radar EV Path', 223, 2023, 'glasses', ['black', 'white', 'navy']);
  acc('Diorr', 'DiorBlackSuit', 590, 2024, 'glasses', ['black']);
  acc('Prado', 'Symbole', 520, 2024, 'glasses', ['black', 'white']);
  acc('Gucchi', 'GG Oversized', 480, 2024, 'glasses', ['black', 'brown']);
  acc('Louis Vuittan', 'Pocket Organizer', 455, 2024, 'wallet', ['brown', 'black']);
  acc('Louis Vuittan', 'Key Pouch', 395, 2024, 'wallet', ['brown']);
  acc('Louis Vuittan', 'Initiales 40 mm (ремень)', 790, 2024, 'belt', ['brown', 'black']);
  acc('Bottega Venetto', 'Intrecciato Bi‑Fold', 590, 2024, 'wallet', ['black', 'green', 'brown']);
  acc('Prado', 'Saffiano Wallet', 590, 2024, 'wallet', ['black', 'pink', 'navy']);
  acc('Shanel', 'Classic Card Holder', 650, 2024, 'wallet', ['black', 'pink', 'beige'], { fake: 0.3 });
  acc('Goyar', 'Saint‑Sulpice', 450, 2024, 'wallet', ['black', 'green', 'red', 'navy'], { fake: 0.3 });
  acc('Montblank', 'Meisterstück Wallet 6cc', 345, 2024, 'wallet', ['black']);
  acc('Montblank', 'Meisterstück 149 (ручка)', 1100, 2023, 'pencil', ['black', 'gold']);
  acc('Тиссо', 'Ремень кожаный', 90, 2023, 'belt', ['black', 'brown']);
  acc('Diorr', 'CD Icon Belt', 650, 2024, 'belt', ['black']);
  acc('Versache', 'Medusa Belt', 495, 2024, 'belt', ['black', 'gold']);
  acc('New Eraa', '9Forty Lakerz', 35, 2024, 'cap', ['purple', 'black', 'yellow']);
  acc('Carhart WIP', 'Canvas Cap', 35, 2024, 'cap', ['brown', 'black', 'green']);
  acc('Kitt', 'Box Logo Cap', 75, 2024, 'cap', ['black', 'navy', 'cream'], { hype: 1.2 });
  acc('Stanli', 'Quencher 30oz', 35, 2024, 'cup', ['black', 'pink', 'cream', 'green', 'lilac']);
  acc('Stanli', 'Classic Термос 1.4 л', 50, 2023, 'cup', ['green', 'black', 'grey']);
  acc('Оул', 'Термокружка 0.5 л', 40, 2023, 'cup', ['black', 'white', 'blue']);
  acc('Ле Крезо', 'Кружка Stoneware', 30, 2023, 'cup', ['orange', 'blue', 'cream']);
  acc('Pear', 'AirTeg (1 шт.)', 29, 2021, 'tracker', ['white']);
  acc('Tyle', 'Mate (трекер)', 25, 2022, 'tracker', ['white', 'black']);
  acc('Пандорра', 'Брелок‑сигналка D‑X90', 90, 2022, 'keyfob', ['black']);
  acc('Старлайн', 'Брелок сигнализации E96', 70, 2020, 'keyfob', ['black']);
  acc('Supremo', 'Брелок‑бутылкооткрывашка', 38, 2023, 'keyfob', ['red'], { hype: 2 });
  acc('Supremo', 'Пепельница ×Smith', 98, 2022, 'brick', ['red'], { hype: 1.8 });
  acc('Supremo', 'Зажигалка BIC (3 шт.)', 18, 2023, 'keyfob', ['red', 'white', 'black'], { hype: 2 });

  // ------------------------------------------------------------------ SNEAKERS
  const sn = (brand, name, price, year, t, logo, c, o = {}) => add('sneakers', brand, name, price, year, { t, logo, c }, { colors: ['cw'], colorway: name.match(/«(.+)»/)?.[1] || '', ...o });
  sn('Nikey', 'Air Forse 1 Low «Triple White»', 115, 2024, 'low', 'swoosh', ['#ffffff', '#ffffff', '#ffffff', '#f2f2f2']);
  sn('Nikey', 'Air Forse 1 Low «Black»', 115, 2024, 'low', 'swoosh', ['#141414', '#141414', '#141414', '#141414']);
  sn('Nikey', 'Dunk Low «Panda»', 115, 2021, 'low', 'swoosh', ['#ffffff', '#141414', '#ffffff', '#141414'], { hype: 1.0 });
  sn('Nikey', 'Dunk Low «Grey Fog»', 110, 2021, 'low', 'swoosh', ['#ffffff', '#b9bcc0', '#ffffff', '#b9bcc0']);
  sn('Nikey', 'Dunk Low SB «Chunky Dunky»', 100, 2020, 'low', 'swoosh', ['#f2c94c', '#2f8f5b', '#ffffff', '#e8a0b8'], { hype: 12, rare: 3 });
  sn('Nikey', 'Air Jordon 4 «Military Blue»', 210, 2024, 'mid', 'swoosh', ['#ffffff', '#1f4f8f', '#b9bcc0', '#1f4f8f'], { hype: 1.1 });
  sn('Nikey', 'Air Jordon 1 Low «Travi$ Scotch Olive»', 150, 2023, 'low', 'swoosh', ['#efe2c4', '#2a1d14', '#7b7a46', '#2a1d14'], { hype: 6, rare: 2 });
  sn('Nikey', 'Air Maxx Plus «Black»', 180, 2024, 'runner', 'swoosh', ['#141414', '#2a2a2a', '#ffffff', '#141414']);
  sn('Nikey', 'Vomero 5 «Photon Dust»', 160, 2024, 'runner', 'swoosh', ['#e8e5e0', '#b9bcc0', '#ffffff', '#d4d4d4'], { hype: 1.15 });
  sn('Nikey', 'P‑6000 «Metallic Silver»', 110, 2023, 'runner', 'swoosh', ['#d8dadf', '#9a9a9a', '#ffffff', '#c8102e']);
  sn('Nikey', 'Cortezz «White Red»', 90, 2024, 'runner', 'swoosh', ['#ffffff', '#c8102e', '#ffffff', '#1e3f9a']);
  sn('Nikey', 'ACG Mountain Fly 2 «Black Olive»', 190, 2024, 'boot', 'none', ['#3a3a3a', '#6b7a3a', '#2a2a2a', '#ff6a2a']);
  sn('Adibas', 'Samba OG «Cloud White»', 100, 2024, 'court', 'stripes', ['#ffffff', '#141414', '#b7814a', '#141414']);
  sn('Adibas', 'Samba × Wales Bonner «Cream»', 200, 2023, 'court', 'stripes', ['#efe2c4', '#2f8f5b', '#b7814a', '#2f8f5b'], { hype: 2.4, rare: 1 });
  sn('Adibas', 'Campus 00s «Grey»', 110, 2024, 'court', 'stripes', ['#6b6e72', '#ffffff', '#ffffff', '#ffffff']);
  sn('Adibas', 'Superstarr «White Black»', 100, 2024, 'court', 'stripes', ['#ffffff', '#141414', '#ffffff', '#141414']);
  sn('Adibas', 'Spezial «Navy Gum»', 100, 2024, 'court', 'stripes', ['#1d2a4a', '#ffffff', '#b7814a', '#ffffff']);
  sn('Adibas', 'Ultraboost 1.0 «Core Black»', 190, 2024, 'knit', 'stripe1', ['#141414', '#141414', '#ffffff', '#141414']);
  sn('Adibas', 'Yeezo Foam Runner «Ochre»', 80, 2021, 'clog', 'none', ['#c8913f', '#c8913f', '#c8913f', '#c8913f'], { hype: 1.4 });
  sn('New Balanse', '530 «Silver Navy»', 100, 2024, 'runner', 'none', ['#ffffff', '#c0c0c0', '#ffffff', '#1d2a4a']);
  sn('Асикс', 'Gel‑Kayano 14 «Cream Black»', 150, 2023, 'runner', 'none', ['#efe7d3', '#141414', '#ffffff', '#c0c0c0'], { hype: 1.1 });
  sn('Асикс', 'Gel‑1130 «White Silver»', 110, 2024, 'runner', 'none', ['#ffffff', '#c0c0c0', '#ffffff', '#1d2a4a']);
  sn('Онитцука', 'Mexico 66 «Yellow Black»', 120, 2024, 'court', 'stripes', ['#f2c218', '#141414', '#c8913f', '#141414'], { hype: 1.2 });
  sn('Саломон', 'XT‑6 «Black»', 200, 2023, 'runner', 'none', ['#141414', '#3a3a3a', '#141414', '#9a9a9a'], { hype: 1.1 });
  sn('Хока', 'Clifton 9', 145, 2024, 'runner', 'none', ['#1d2a4a', '#ffffff', '#ffffff', '#ff6a2a']);
  sn('Он', 'Cloudmonster', 170, 2024, 'runner', 'none', ['#ffffff', '#d8dadf', '#ffffff', '#141414']);
  sn('Vanz', 'Sk8‑Hi «Black White»', 75, 2024, 'skate', 'jazz', ['#141414', '#ffffff', '#ffffff', '#ffffff']);
  sn('Vanz', 'Slip‑On «Checkerboard»', 60, 2024, 'skate', 'none', ['#ffffff', '#141414', '#ffffff', '#ffffff']);
  sn('Converze', 'Chack Taylor All Star «Black»', 65, 2024, 'canvas', 'star', ['#141414', '#141414', '#f2ead8', '#141414']);
  sn('Converze', 'Chack 70 × CDG Play «Heart»', 150, 2023, 'canvas', 'star', ['#141414', '#c8102e', '#f2ead8', '#141414'], { hype: 1.2 });
  sn('Pumo', 'Speedcat OG «Red»', 100, 2024, 'court', 'none', ['#c8102e', '#ffffff', '#ffffff', '#c8102e']);
  sn('Pumo', 'Suede Classic «Navy»', 75, 2024, 'court', 'none', ['#1d2a4a', '#ffffff', '#ffffff', '#ffffff']);
  sn('Доктор Мартенс', '1460 «Black Smooth»', 170, 2024, 'boot', 'none', ['#141414', '#141414', '#c8913f', '#f2c218']);
  sn('Timberlend', '6" Premium «Black»', 210, 2024, 'boot', 'none', ['#141414', '#2a2a2a', '#3a3a3a', '#2a2a2a']);
  sn('UGГ', 'Classic Mini II', 170, 2024, 'boot', 'none', ['#c8913f', '#c8913f', '#efe2c4', '#c8913f']);
  sn('Kroks', 'Echo Clog «Black»', 70, 2024, 'clog', 'none', ['#141414', '#141414', '#141414', '#141414']);
  sn('Balensiago', 'Track «White»', 1050, 2023, 'chunky', 'none', ['#ffffff', '#d8dadf', '#ffffff', '#c0c0c0']);
  sn('Balensiago', '3XL «Grey»', 1150, 2024, 'chunky', 'none', ['#9a9a9a', '#6b6e72', '#d8dadf', '#6b6e72'], { fake: 0.3 });
  sn('Gucchi', 'Rhyton «Logo»', 890, 2023, 'chunky', 'none', ['#efe7d3', '#c8102e', '#efe7d3', '#1f4f8f']);
  sn('Louis Vuittan', 'LV Trainer «White Green»', 1190, 2023, 'court', 'none', ['#ffffff', '#2f8f5b', '#ffffff', '#2f8f5b'], { fake: 0.35 });
  sn('Diorr', 'B23 High «Oblique»', 1200, 2023, 'high', 'none', ['#efe7d3', '#1d2a4a', '#ffffff', '#1d2a4a'], { fake: 0.3 });
  sn('Рик Овенс', 'Geobasket «Milk»', 1300, 2023, 'high', 'none', ['#141414', '#ffffff', '#ffffff', '#141414'], { hype: 1.2 });
  sn('Мизуно', 'Wave Rider 10 «Silver»', 140, 2024, 'runner', 'none', ['#d8dadf', '#9a9a9a', '#ffffff', '#1d2a4a']);
  sn('Скечерс', 'D’Lites', 75, 2024, 'chunky', 'none', ['#ffffff', '#1d2a4a', '#ffffff', '#c8102e']);
  sn('Два Мяча', 'Кеды «Два мяча» (СССР)', 15, 1985, 'canvas', 'none', ['#1d2a4a', '#1d2a4a', '#ffffff', '#c8102e'], { retro: 20, hype: 2.4, fixed: true, price: 40 });

  // ------------------------------------------------------------------ CLOTHING
  const cl = (brand, name, price, year, t, colors, o = {}) => add('clothing', brand, name, price, year, { t, print: o.print || 'logo', txt: o.txt || brand.toUpperCase() }, { colors, ...o });
  cl('The Nord Face', 'Nuptsi 1996 «Black»', 330, 2024, 'puffer', ['black', 'navy', 'olive'], { print: 'half', txt: 'NORD FACE' });
  cl('The Nord Face', 'Himalayan Parka', 400, 2023, 'parka', ['black', 'orange', 'navy'], { print: 'half', txt: 'NORD FACE' });
  cl('Арктерикс', 'Beta LT', 450, 2024, 'jacket', ['black', 'olive', 'navy', 'sky'], { print: 'logo', txt: 'ARC', hype: 1.2 });
  cl('Арктерикс', 'Atom Hoody', 300, 2024, 'jacket', ['black', 'olive', 'navy'], { print: 'logo', txt: 'ARC' });
  cl('Арктерикс', 'Alpha SV', 900, 2024, 'jacket', ['black', 'orange', 'navy'], { print: 'logo', txt: 'ARC', fake: 0.25 });
  cl('Monkler', 'Maya 70', 1800, 2024, 'puffer', ['black', 'navy', 'grey'], { print: 'patch', txt: 'M', fake: 0.3 });
  cl('Canada Goos', 'Crofton Puffer', 1000, 2024, 'puffer', ['black', 'navy', 'red'], { print: 'disc', txt: 'CANADA GOOS' });
  cl('Stone Iland', 'Garment Dyed Hoodie', 330, 2024, 'hoodie', ['black', 'navy', 'olive', 'grey'], { print: 'badge', txt: 'STONE ILAND' });
  cl('Stone Iland', 'Ghost Overshirt', 590, 2024, 'jacket', ['black', 'navy', 'olive'], { print: 'none', txt: 'STONE ILAND' });
  cl('Си Пи Компани', 'Goggle Jacket', 650, 2023, 'jacket', ['black', 'navy', 'olive'], { print: 'none', txt: 'C.P.' });
  cl('Fear of Goats', 'Essentialz Tee', 50, 2024, 'tee', ['black', 'beige', 'grey', 'white'], { print: 'script', txt: 'ESSENTIALZ' });
  cl('Stussi', 'Basic Stock Tee', 50, 2024, 'tee', ['white', 'black', 'pink', 'olive'], { print: 'script', txt: 'Stussi' });
  cl('Stussi', '8 Ball Hoodie', 140, 2024, 'hoodie', ['black', 'grey'], { print: 'logo', txt: '8', hype: 1.3 });
  cl('Палас', 'Tri‑Ferg Hoodie', 158, 2024, 'hoodie', ['black', 'grey', 'navy', 'red'], { print: 'logo', txt: '△', hype: 1.3 });
  cl('Трапстар', 'Irongate Puffer', 340, 2024, 'puffer', ['black'], { print: 'logo', txt: 'TRAPSTAR', hype: 1.2, fake: 0.3 });
  cl('Хеллстар', 'Studios Tee', 120, 2024, 'tee', ['black', 'white'], { print: 'logo', txt: 'HELLSTAR', hype: 2 });
  cl('Chrome Hartz', 'Horseshoe Hoodie', 1100, 2024, 'hoodie', ['black', 'grey'], { print: 'logo', txt: 'CH', hype: 1.5, fake: 0.35 });
  cl('Chrome Hartz', 'Cemetery Cross Jeans', 2500, 2023, 'jeans', ['black', 'navy'], { print: 'none', txt: 'CH', hype: 1.3, fake: 0.35 });
  cl('Бейп', 'Shark Full Zip Hoodie', 400, 2024, 'hoodie', ['olive', 'pink', 'navy', 'black'], { print: 'logo', txt: 'BAPE', hype: 1.3, fake: 0.3 });
  cl('Ralf Laurent', 'Cable Knit Sweater', 198, 2024, 'knit', ['navy', 'cream', 'green', 'burgundy'], { print: 'horse', txt: 'RALF LAURENT' });
  cl('Лакост', 'Polo L.12.12', 110, 2024, 'polo', ['white', 'navy', 'green', 'black'], { print: 'horse', txt: 'LACOST' });
  cl('Томми', 'Flag Hoodie', 120, 2024, 'hoodie', ['navy', 'white', 'red'], { print: 'logo', txt: 'TOMMI' });
  cl("Levvi's", '501 Original', 98, 2024, 'jeans', ['navy', 'black', 'sky'], { print: 'none', txt: "LEVVI'S" });
  cl('Диззель', '1DR Тee', 120, 2024, 'tee', ['black', 'white', 'pink'], { print: 'logo', txt: 'D' });
  cl('Shanel', 'Tweed Jacket', 7500, 2024, 'coat', ['black', 'cream', 'pink'], { print: 'check', txt: 'CC', fake: 0.3 });
  cl('Макс Мара', '101801 Icon Coat', 3290, 2024, 'coat', ['beige', 'black', 'grey'], { print: 'none', txt: 'MAX MARA' });
  cl('Барбур', 'Bedale Wax Jacket', 450, 2024, 'jacket', ['olive', 'navy', 'brown'], { print: 'none', txt: 'BARBUR' });
  cl('Юникло', 'Ultra Light Down', 80, 2024, 'puffer', ['black', 'navy', 'olive', 'beige'], { print: 'none', txt: 'UNIQLO' });
  cl('Зарра', 'Пиджак oversize', 80, 2024, 'coat', ['black', 'beige', 'grey'], { print: 'none', txt: 'ZARRA', dep: 0.3, floor: 0.12 });
  cl('Adibas', 'Firebird Track Pants', 75, 2024, 'pants', ['black', 'navy', 'green'], { print: 'none', txt: 'ADIBAS' });
  cl('Nikey', 'Tech Fleece Joggers', 120, 2024, 'pants', ['black', 'grey', 'navy'], { print: 'none', txt: 'NIKEY' });
  cl('Nikey', 'Tech Fleece Full‑Zip', 130, 2024, 'track', ['black', 'grey', 'navy', 'olive'], { print: 'web', txt: 'NIKEY', fake: 0.25 });
  cl('Дикиз', '874 Work Pants', 50, 2024, 'pants', ['khaki', 'black', 'navy'], { print: 'none', txt: 'DIKIZ' });
  cl('Pataguna', 'Better Sweater', 149, 2024, 'fleece', ['navy', 'grey', 'olive'], { print: 'half', txt: 'PATAGUNA' });
  cl('Ватник', 'Телогрейка (СССР)', 20, 1975, 'coat', ['navy', 'black'], { print: 'none', txt: '', retro: 20, hype: 1.6, fixed: true, price: 60 });
  cl('Олимпиада‑80', 'Олимпийка с Мишкой', 30, 1980, 'track', ['red', 'navy'], { print: 'web', txt: 'СССР', retro: 20, hype: 3, fixed: true, price: 120 });
  cl('Мерч', 'Футболка «Metallika» тур 1992', 15, 1992, 'tee', ['black'], { print: 'logo', txt: 'METALLIKA', retro: 15, hype: 8, fixed: true, price: 180 });
  cl('Мерч', 'Худи с концерта «Ниривана» 1993', 25, 1993, 'hoodie', ['black'], { print: 'logo', txt: 'NIRIVANA', retro: 15, hype: 12, fixed: true, price: 350, rare: 1 });

  // ------------------------------------------------------------------ BAGS
  const bag = (brand, name, price, t, pat, colors, o = {}) => add('bags', brand, name, price, o.year || 2023, { t, pat, hw: o.hw || 'gold' }, { colors, tier: o.tier || 'lux', ...o });
  bag('Hermez', 'Birkan 25 Himalaya (крокодил)', 380000, 'birkin', 'smooth', ['cream'], { rare: 4, hw: 'silver', fake: 0.35 });
  bag('Hermez', 'Kelli Pochette', 18000, 'kelly', 'smooth', ['black', 'brown', 'pink']);
  bag('Hermez', 'Lindy 26', 12000, 'bucket', 'smooth', ['black', 'brown', 'beige', 'blue']);
  bag('Hermez', 'Herbag Zip 31', 4500, 'tote', 'smooth', ['black', 'brown', 'beige']);
  bag('Louis Vuittan', 'OnTheGo MM', 3700, 'tote', 'mono', ['brown', 'beige']);
  bag('Louis Vuittan', 'Petite Malle', 6800, 'pochette', 'mono', ['brown', 'black']);
  bag('Louis Vuittan', 'Keepall 45 Bandouliere', 2900, 'duffle', 'mono', ['brown', 'black']);
  bag('Louis Vuittan', 'Nano Speedy', 1980, 'speedy', 'mono', ['brown']);
  bag('Louis Vuittan', 'Coussin PM', 5300, 'flap', 'smooth', ['black', 'pink', 'cream']);
  bag('Shanel', 'Boy Bag Medium', 7900, 'flapC', 'quilt', ['black', 'beige', 'navy']);
  bag('Shanel', '22 Bag Small', 7100, 'tote', 'quilt', ['black', 'white', 'pink']);
  bag('Shanel', 'Deauville Tote', 5000, 'tote', 'smooth', ['beige', 'navy', 'black']);
  bag('Diorr', 'Book Tote Medium', 3600, 'tote', 'oblique', ['navy', 'beige']);
  bag('Diorr', 'Caro Medium', 5100, 'flap', 'cannage', ['black', 'beige', 'pink']);
  bag('Gucchi', 'Ophidia GG Medium', 2500, 'tote', 'gg', ['beige', 'brown']);
  bag('Gucchi', 'Bamboo 1947', 3700, 'hobo', 'smooth', ['black', 'brown', 'white']);
  bag('Prado', 'Galleria Saffiano', 4300, 'tote', 'smooth', ['black', 'pink', 'beige']);
  bag('Prado', 'Re‑Nylon Backpack', 1950, 'backpack', 'smooth', ['black', 'navy']);
  bag('Bottega Venetto', 'Jodie Mini', 3200, 'hobo', 'smooth', ['black', 'green', 'brown']);
  bag('Bottega Venetto', 'Andiamo Medium', 5200, 'tote', 'smooth', ['black', 'brown', 'green']);
  bag('Celinne', 'Triomphe Shoulder', 3400, 'flap', 'smooth', ['brown', 'black', 'beige']);
  bag('Saint Laurant', 'Loulou Medium', 3100, 'flapC', 'quilt', ['black', 'beige']);
  bag('Saint Laurant', 'Kate Chain', 2600, 'flap', 'smooth', ['black', 'red'], { hw: 'silver' });
  bag('Lowee', 'Flamenco Clutch', 3300, 'clutch', 'smooth', ['brown', 'black', 'beige']);
  bag('Fendy', 'Peekaboo ISeeU', 5900, 'tote', 'smooth', ['black', 'beige']);
  bag('Myu Myu', 'Arcadie Matelassé', 2900, 'baguette', 'quilt', ['black', 'white', 'brown']);
  bag('Myu Myu', 'Wander Hobo', 2400, 'hobo', 'quilt', ['black', 'pink', 'brown'], { hype: 1.3 });
  bag('Валентино', 'Rockstud Spike', 3200, 'flapC', 'quilt', ['black', 'pink'], { hw: 'silver' });
  bag('Coatch', 'Brooklyn 39', 495, 'tote', 'smooth', ['black', 'beige'], { tier: 'mid' });
  bag('Марк Джейкобс', 'The Tote Bag Medium', 295, 'tote', 'smooth', ['black', 'beige', 'pink'], { tier: 'mid', fake: 0.3 });
  bag('Лонгшам', 'Le Pliage Large', 165, 'tote', 'smooth', ['navy', 'black', 'green'], { tier: 'mid' });
  bag('Чарльз и Кит', 'Gabine Saddle', 80, 'saddle', 'smooth', ['black', 'cream', 'brown'], { tier: 'cheap', hw: 'silver' });
  bag('Полен', 'Numéro Un Nano', 390, 'puzzle', 'smooth', ['black', 'brown', 'beige'], { tier: 'mid' });
  bag('Jakemus', 'Le Bambino', 790, 'mini', 'smooth', ['black', 'brown', 'beige'], { tier: 'mid' });

  // ------------------------------------------------------------------ WATCHES
  const VARS_W = [[['Только часы', 'Тільки годинник', 'Watch only'], 0.85], [['Полный комплект', 'Повний комплект', 'Full set'], 1]];
  const w = (brand, name, price, a, o = {}) => add('watches', brand, name, price, o.year || 2023, a, { colors: o.colors || ['steel'], tier: o.tier || 'lux', vars: VARS_W, ...o });
  w('Rolecks', 'Daytona 116500LN «Panda»', 32000, { t: 'round', bezel: 'tachy', dial: '#f4f1e8', bzl: '#121316', metal: 'steel', strap: 'oyster' }, { rare: 1 });
  w('Rolecks', 'GMT‑Master II «Pepsi»', 22000, { t: 'round', bezel: 'gmt', dial: '#121316', bzl: '#c8102e', metal: 'steel', strap: 'jubilee', date: true }, { rare: 1 });
  w('Rolecks', 'GMT‑Master II «Batman»', 18500, { t: 'round', bezel: 'gmt', dial: '#121316', bzl: '#1e3f9a', metal: 'steel', strap: 'jubilee', date: true });
  w('Rolecks', 'Datejust 41 Wimbledon', 13500, { t: 'round', bezel: 'fluted', dial: '#4a4d52', metal: 'steel', strap: 'jubilee', date: true, roman: true });
  w('Rolecks', 'Explorer 36', 8800, { t: 'round', bezel: 'smooth', dial: '#121316', metal: 'steel', strap: 'oyster' });
  w('Rolecks', 'Oyster Perpetual 41 «Tiffany»', 22000, { t: 'round', bezel: 'smooth', dial: '#7fd1c7', metal: 'steel', strap: 'oyster' }, { rare: 1 });
  w('Rolecks', 'Sea‑Dweller 126600', 15000, { t: 'round', bezel: 'dive', dial: '#121316', bzl: '#121316', metal: 'steel', strap: 'oyster', date: true });
  w('Omego', 'Seamaster Diver 300M', 6200, { t: 'round', bezel: 'dive', dial: '#1e3f6e', bzl: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true });
  w('Omego', 'Speedmaster × Swatch MoonSwatch', 285, { t: 'round', bezel: 'tachy', dial: '#121316', bzl: '#121316', metal: 'plastic', strap: 'rubber' }, { tier: 'mid', colors: ['plastic'], hype: 1.2, fake: 0.25 });
  w('Omego', 'Constellation 41', 7600, { t: 'round', bezel: 'smooth', dial: '#d8dadf', metal: 'steel', strap: 'oyster', date: true, roman: true });
  w('Pateck Filip', 'Nautilos 5990 Travel Time', 95000, { t: 'octagon', bezel: 'none', dial: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true }, { rare: 2 });
  w('Audemar Pigé', 'Royal Oak 15510ST', 55000, { t: 'octagon', bezel: 'screws', dial: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true }, { rare: 1 });
  w('Audemar Pigé', 'Royal Oak Offshore', 38000, { t: 'octagon', bezel: 'screws', dial: '#121316', metal: 'steel', strap: 'rubber', date: true });
  w('Ричард Милле', 'RM 011', 180000, { t: 'cushion', bezel: 'screws', dial: '#2a2a2a', metal: 'alu', strap: 'rubber' }, { rare: 3, fake: 0.4 });
  w('Вашерон', 'Overseas 4500V', 38000, { t: 'octagon', bezel: 'none', dial: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true });
  w('Йегер', 'Reverso Tribute', 9800, { t: 'tank', bezel: 'none', dial: '#f4f1e8', metal: 'steel', strap: 'leather' });
  w('Cartie', 'Santo de Cartie Large', 8000, { t: 'square', bezel: 'screws', dial: '#f4f1e8', metal: 'steel', strap: 'oyster', roman: true });
  w('Cartie', 'Panthère Small', 7400, { t: 'square', bezel: 'none', dial: '#f4f1e8', metal: 'gold', strap: 'oyster', roman: true }, { colors: ['gold'] });
  w('Breitlang', 'Navitimer B01 43', 9500, { t: 'round', bezel: 'tachy', dial: '#121316', bzl: '#c0c0c0', metal: 'steel', strap: 'leather' });
  w('TAG Hoyer', 'Carrera Chronograph', 6400, { t: 'round', bezel: 'tachy', dial: '#1e3f6e', bzl: '#121316', metal: 'steel', strap: 'oyster', date: true });
  w('TAG Hoyer', 'Aquaracer 300', 3300, { t: 'round', bezel: 'dive', dial: '#121316', bzl: '#121316', metal: 'steel', strap: 'oyster', date: true }, { tier: 'mid' });
  w('Лонжин', 'HydroConquest', 1800, { t: 'round', bezel: 'dive', dial: '#1e3f6e', bzl: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true }, { tier: 'mid' });
  w('Лонжин', 'Spirit Zulu Time', 3400, { t: 'round', bezel: 'gmt', dial: '#121316', bzl: '#c8102e', metal: 'steel', strap: 'oyster', date: true }, { tier: 'mid' });
  w('Тиссо', 'PRX Powermatic 80', 725, { t: 'round', bezel: 'none', dial: '#1e3f6e', metal: 'steel', strap: 'oyster', date: true }, { tier: 'mid' });
  w('Тиссо', 'Le Locle', 650, { t: 'round', bezel: 'smooth', dial: '#f4f1e8', metal: 'steel', strap: 'leather', roman: true }, { tier: 'mid' });
  w('Хамильтон', 'Khaki Field Mechanical', 595, { t: 'pilot', bezel: 'smooth', dial: '#2a3a2a', metal: 'steel', strap: 'leather' }, { tier: 'mid' });
  w('Seyko', '5 Sports SRPD', 295, { t: 'round', bezel: 'dive', dial: '#121316', bzl: '#121316', metal: 'steel', strap: 'oyster', date: true }, { tier: 'mid' });
  w('Seyko', 'Presage «Cocktail Time»', 450, { t: 'round', bezel: 'smooth', dial: '#2a6a8a', metal: 'steel', strap: 'leather', date: true }, { tier: 'mid' });
  w('Grand Seyko', 'SBGA211 «Snowflake»', 6300, { t: 'round', bezel: 'smooth', dial: '#f4f4f2', metal: 'alu', strap: 'oyster', date: true });
  w('Ситизен', 'Promaster Diver', 395, { t: 'round', bezel: 'dive', dial: '#121316', bzl: '#121316', metal: 'steel', strap: 'rubber', date: true }, { tier: 'mid' });
  w('Свотч', 'MoonSwatch «Mission to Mars»', 270, { t: 'round', bezel: 'tachy', dial: '#c8102e', bzl: '#c8102e', metal: 'plastic', strap: 'rubber' }, { tier: 'cheap', colors: ['plastic'], hype: 1.2 });
  w('Cassio', 'G‑Shok GMW‑B5000 Full Metal', 550, { t: 'digital', bezel: 'none', dial: '#9da78a', metal: 'steel', strap: 'oyster', case: '#c0c0c0' }, { tier: 'mid' });
  w('Cassio', 'Vintage A700', 60, { t: 'digital', bezel: 'none', dial: '#9da78a', metal: 'steel', strap: 'oyster', case: '#c0c0c0' }, { tier: 'cheap' });
  w('Гармин', 'Fenix 8', 999, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'steel', strap: 'rubber' }, { tier: 'mid', dep: 0.2 });
  w('Гармин', 'Forerunner 265', 449, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'plastic', strap: 'rubber' }, { tier: 'mid', dep: 0.2 });
  w('Samsong', 'Galaxi Watch Ultra', 649, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'alu', strap: 'rubber' }, { tier: 'mid', dep: 0.22 });
  w('Pear', 'Watch Series 11', 399, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'alu', strap: 'rubber' }, { tier: 'mid', dep: 0.22 });
  w('Pear', 'Watch Ultra 3', 799, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'alu', strap: 'rubber' }, { tier: 'mid', dep: 0.22 });
  w('Pear', 'Watch SE 3', 249, { t: 'smart', bezel: 'none', dial: '#000000', metal: 'alu', strap: 'rubber' }, { tier: 'cheap', dep: 0.22 });
  w('Восток', 'Амфибия', 60, { t: 'round', bezel: 'dive', dial: '#1e3f6e', bzl: '#1e3f6e', metal: 'steel', strap: 'leather' }, { tier: 'cheap', year: 1985 });
  w('Победа', 'Часы «Победа» 1950‑х', 40, { t: 'round', bezel: 'smooth', dial: '#f4f1e8', metal: 'steel', strap: 'leather' }, { tier: 'cheap', year: 1955, fixed: true, price: 90 });
  w('Полёт', 'Штурманские (Гагаринские)', 300, { t: 'pilot', bezel: 'smooth', dial: '#121316', metal: 'steel', strap: 'leather' }, { tier: 'mid', year: 1961, fixed: true, price: 1500, rare: 2 });
  w('Электронника', '5 (СССР, LED)', 20, { t: 'digital', bezel: 'none', dial: '#2a0a0a', metal: 'steel', strap: 'oyster', case: '#c0c0c0' }, { tier: 'cheap', year: 1980, fixed: true, price: 70, hype: 1.5 });

  // ------------------------------------------------------------------ JEWELRY
  const metals = ['yellow', 'rose', 'white'];
  const j = (brand, name, price, a, o = {}) => add('jewelry', brand, name, price, o.year || 2023, a, { colors: o.colors || ['yellow'], tier: o.tier || 'lux', vars: o.vars || one, ...o });
  j('Cartie', 'Love Bracelet Small', 4500, { t: 'love' }, { colors: metals });
  j('Cartie', 'Clash de Cartie Ring', 3200, { t: 'band' }, { colors: metals });
  j('Cartie', 'Panthère Ring', 9900, { t: 'ring', gem: '#1f8a4c' }, { colors: ['yellow'] });
  j('Van Klif', 'Sweet Alhambro Bracelet', 2500, { t: 'clovers', gem: '#c8102e' });
  j('Van Klif', 'Vintage Alhambro 10 Motifs', 12000, { t: 'clovers', gem: '#121316' }, { rare: 1 });
  j('Tiffani', 'HardWear Link Bracelet', 3600, { t: 'chain', thick: 3 }, { colors: ['yellow', 'white'] });
  j('Tiffani', 'Lock Bangle', 7000, { t: 'cuff' }, { colors: metals });
  j('Tiffani', 'Tiffani Setting 2 ct', 45000, { t: 'ring', gem: '#eef7ff' }, { colors: ['white'], rare: 2 });
  j('Bulgary', 'Serpenti Necklace', 9500, { t: 'serpent' });
  j('Bulgary', 'Divas’ Dream Earrings', 4700, { t: 'earrings', gem: '#1f8a4c' });
  j('Chopardd', 'Happy Diamonds Pendant', 3900, { t: 'pendant', gem: '#eef7ff' }, { colors: ['white', 'rose'] });
  j('Graaf', 'Кольцо с жёлтым бриллиантом 3 ct', 85000, { t: 'ring', gem: '#f2d24c' }, { colors: ['yellow'], rare: 3 });
  j('Messica', 'Move Uno Bracelet', 1900, { t: 'cuff', gem: '#eef7ff' }, { colors: metals });
  j('Pandorra', 'Moments Snake Chain с 8 шармами', 350, { t: 'charm' }, { tier: 'mid', colors: ['white'] });
  j('Pandorra', 'Кольцо Sparkling Crown', 90, { t: 'band' }, { tier: 'cheap', colors: ['white', 'rose'] });
  j('Swarovsky', 'Серьги Millenia', 230, { t: 'earrings', gem: '#eef7ff' }, { tier: 'mid', colors: ['white'] });
  j('Thomas Sabbo', 'Браслет Charm Club', 120, { t: 'charm' }, { tier: 'cheap', colors: ['white'] });
  j('Mikimotto', 'Серьги из акойи 8 мм', 1400, { t: 'earrings', gem: '#f6f3ec' }, { colors: ['white'] });
  j('Ювелир', 'Цепь «Ролло» 585, 10 г', 850, { t: 'chain', thick: 1 }, { tier: 'mid' });
  j('Ювелир', 'Цепь «Венецианка» 585, 5 г', 450, { t: 'chain', thick: 1 }, { tier: 'mid' });
  j('Ювелир', 'Цепь «Кардинал» 585, 40 г', 3400, { t: 'chain', thick: 3 }, { tier: 'mid' });
  j('Ювелир', 'Браслет «Бисмарк» 585, 15 г', 1300, { t: 'cuban' }, { tier: 'mid' });
  j('Ювелир', 'Кольцо с сапфиром 1.5 ct', 3200, { t: 'ring', gem: '#1e3f9a' }, { tier: 'mid', colors: ['white'] });
  j('Ювелир', 'Теннисный браслет 3 ct', 4500, { t: 'cuff', gem: '#eef7ff' }, { tier: 'mid', colors: ['white'] });
  j('Ювелир', 'Серьги «Конго» 585', 260, { t: 'earrings' }, { tier: 'cheap' });
  j('Ювелир', 'Перстень мужской с ониксом', 900, { t: 'signet', gem: '#121316' }, { tier: 'mid' });
  j('Ювелир', 'Ладанка серебряная 925', 60, { t: 'cross' }, { tier: 'cheap', colors: ['white'] });
  j('Ювелир', 'Кулон «Знак зодиака» 585', 220, { t: 'pendant' }, { tier: 'cheap' });
  j('Ювелир', 'Грилзы золотые (6 зубов)', 1600, { t: 'band' }, { tier: 'mid', hype: 1.2 });
  j('Ювелир', 'Слиток золота 10 г (999.9)', 1050, { t: 'signet' }, { tier: 'mid', fixed: true });
  j('Ювелир', 'Слиток серебра 100 г', 120, { t: 'signet' }, { tier: 'cheap', colors: ['white'], fixed: true });
  j('СССР', 'Кольцо 583 с аметистом', 220, { t: 'ring', gem: '#8a5ad4' }, { tier: 'cheap', colors: ['rose'], year: 1975 });
  j('СССР', 'Серьги 583 «Малинка»', 160, { t: 'earrings' }, { tier: 'cheap', colors: ['rose'], year: 1978 });

  // ------------------------------------------------------------------ PERFUME
  const pf = (brand, name, price, year, a, o = {}) => add('perfume', brand, name, price, year, a, { colors: ['bottle'], vars: o.vars || [['50 мл', 0.65], ['100 мл', 1], ['200 мл', 1.6]], ...o });
  pf('Shanel', 'Allure Homme Sport', 140, 2024, { t: 'rect', liquid: '#d8dadf', cap: '#d8dadf', label: 'ALLURE' });
  pf('Shanel', 'Coco Noir', 165, 2024, { t: 'rect', liquid: '#2a2a2a', cap: '#2a2a2a', label: 'NOIR' });
  pf('Diorr', 'Sauvage Eau de Parfum', 135, 2024, { t: 'tall', liquid: '#2a3a5a', cap: '#1c1c1c', label: 'SAUVAGE' });
  pf('Diorr', 'Hypnotic Poison', 130, 2024, { t: 'round', liquid: '#6a1a2a', cap: '#c0c0c0', label: 'POISON' });
  pf('Diorr', 'Fahrenheit', 115, 2024, { t: 'cyl', liquid: '#c8543a', cap: '#1c1c1c', label: 'FAHRENHEIT' });
  pf('Tom Fort', 'Ombré Leather', 175, 2024, { t: 'square', liquid: '#3a2a1a', cap: '#1c1c1c', label: 'OMBRÉ' });
  pf('Tom Fort', 'Fucking Fabulous', 395, 2024, { t: 'square', liquid: '#efe7d3', cap: '#c0c0c0', label: 'F. FAB' }, { hype: 1.2 });
  pf('Kreed', 'Aventus for Her', 395, 2024, { t: 'apothecary', liquid: '#f2c0c8', cap: '#d4af37', label: 'AVENTUS' });
  pf('Kreed', 'Green Irish Tweed', 395, 2024, { t: 'apothecary', liquid: '#4a6a3a', cap: '#d4af37', label: 'GIT' });
  pf('Парфюм де Марли', 'Layton', 335, 2024, { t: 'facet', liquid: '#c8a06a', cap: '#d4af37', label: 'LAYTON' });
  pf('Парфюм де Марли', 'Delina', 335, 2024, { t: 'facet', liquid: '#f2c0d8', cap: '#d4af37', label: 'DELINA' });
  pf('Ксерджофф', 'Naxos', 300, 2024, { t: 'facet', liquid: '#d4a050', cap: '#d4af37', label: 'NAXOS' });
  pf('Амуаж', 'Interlude Man', 365, 2024, { t: 'facet', liquid: '#2a3a5a', cap: '#d4af37', label: 'INTERLUDE' });
  pf('La Labo', 'Another 13', 330, 2024, { t: 'lab', liquid: '#efe7d3', cap: '#1c1c1c', label: 'ANOTHER 13' });
  pf('La Labo', 'Rose 31', 330, 2024, { t: 'lab', liquid: '#f2d8c8', cap: '#1c1c1c', label: 'ROSE 31' });
  pf('Bayredo', 'Mojave Ghost', 290, 2024, { t: 'cyl', liquid: '#f3ead8', cap: '#1c1c1c', label: 'MOJAVE' });
  pf('Молекьюлз', 'Molecule 01', 165, 2024, { t: 'cyl', liquid: '#f6f3ec', cap: '#d8dadf', label: '01' }, { hype: 1.1 });
  pf('Maison Francis Kurkdjan', 'Baccarat Rouge 540 Extrait', 485, 2024, { t: 'facet', liquid: '#c8102e', cap: '#d4af37', label: '540 EX' }, { fake: 0.35 });
  pf('Armany', 'Acqua di Giò Profondo', 120, 2024, { t: 'tall', liquid: '#2a6a8a', cap: '#c0c0c0', label: 'PROFONDO' });
  pf('Armany', 'Sì Passione', 135, 2024, { t: 'square', liquid: '#c8102e', cap: '#1c1c1c', label: 'SÌ' });
  pf('Versache', 'Eros', 110, 2024, { t: 'tall', liquid: '#2a8a8a', cap: '#d4af37', label: 'EROS' });
  pf('Versache', 'Bright Crystal', 100, 2024, { t: 'facet', liquid: '#f6c9d4', cap: '#c0c0c0', label: 'CRYSTAL' });
  pf('Hugo Bos', 'Boss Bottled', 105, 2024, { t: 'tall', liquid: '#c8a06a', cap: '#c0c0c0', label: 'BOSS' }, { tier: 'mid' });
  pf('Гивенши', 'L’Interdit', 135, 2024, { t: 'rect', liquid: '#2a2a2a', cap: '#c0c0c0', label: 'INTERDIT' });
  pf('Ланком', 'La Vie Est Belle', 125, 2024, { t: 'facet', liquid: '#f2c0c8', cap: '#d8dadf', label: 'LA VIE' });
  pf('Saint Laurant', 'Y Eau de Parfum', 125, 2024, { t: 'rect', liquid: '#2a3a5a', cap: '#c0c0c0', label: 'Y' });
  pf('Prado', 'Paradoxe', 135, 2024, { t: 'round', liquid: '#f2c0c8', cap: '#d8dadf', label: 'PARADOXE' });
  pf('Валентино', 'Born in Roma Donna', 135, 2024, { t: 'facet', liquid: '#f6c9d4', cap: '#d8dadf', label: 'ROMA' });
  pf('Джо Малон', 'Wood Sage & Sea Salt', 155, 2024, { t: 'rect', liquid: '#efe7d3', cap: '#1c1c1c', label: 'WOOD SAGE' }, { vars: [['30 мл', 0.55], ['100 мл', 1]] });
  pf('Zarra', 'Red Vanilla (ремейк)', 25, 2024, { t: 'spray', liquid: '#c8102e', cap: '#1c1c1c', label: 'ZARRA' }, { tier: 'cheap' });
  pf('Ариана Гранде', 'Cloud', 60, 2024, { t: 'round', liquid: '#cfe2f3', cap: '#d8dadf', label: 'CLOUD' }, { tier: 'cheap' });
  pf('Аль Харамайн', 'Amber Oud Gold', 80, 2024, { t: 'facet', liquid: '#d4af37', cap: '#d4af37', label: 'AMBER OUD' }, { tier: 'cheap' });
  pf('Ласточка', 'Духи «Каменный цветок» (СССР)', 10, 1978, { t: 'flask', liquid: '#3a6a3a', cap: '#c0c0c0', label: 'КАМЕН.' }, { vars: one, retro: 20, hype: 2.2, fixed: true, price: 45 });
  pf('Новая Заря', 'Одеколон «Тройной»', 2, 1985, { t: 'flask', liquid: '#efe7d3', cap: '#c0c0c0', label: 'ТРОЙНОЙ' }, { vars: one, fixed: true, price: 8 });

  // ------------------------------------------------------------------ TRADING CARDS
  const card = (brand, name, price, year, a, o = {}) => add('cards', brand, name, price, year, a, { colors: ['card'], vars: one, ...o });
  card('Pocketmon TCG', 'Pikachu Illustrator (промо)', 2000000, 1998, { t: 'poke', el: '#f2c218', hp: 60, holo: true }, { rare: 5, fake: 0.4 });
  card('Pocketmon TCG', 'Lugia Neo Genesis 1st Edition', 6000, 2000, { t: 'poke', el: '#cfe2f3', hp: 90, holo: true, ed1: true }, { rare: 3 });
  card('Pocketmon TCG', 'Umbreon VMAX Alt Art «Moonbreon»', 1400, 2021, { t: 'poke', el: '#1c1c1c', hp: 310, holo: true }, { rare: 2 });
  card('Pocketmon TCG', 'Charizzard ex SIR (Obsidian Flames)', 90, 2023, { t: 'poke', el: '#e8572a', hp: 330, holo: true });
  card('Pocketmon TCG', 'Mewtwo Holo — Base Set', 120, 1999, { t: 'poke', el: '#8a5ad4', hp: 60, holo: true });
  card('Pocketmon TCG', 'Gengar Holo — Fossil 1st Edition', 650, 1999, { t: 'poke', el: '#5a3a8a', hp: 80, holo: true, ed1: true }, { rare: 1 });
  card('Pocketmon TCG', 'Rayquaza Gold Star', 4000, 2005, { t: 'poke', el: '#2f8f5b', hp: 100, holo: true }, { rare: 3 });
  card('Pocketmon TCG', 'Pikachu VMAX Rainbow', 300, 2020, { t: 'poke', el: '#f2c218', hp: 310, holo: true });
  card('Pocketmon TCG', 'Scarlet & Violet 151 Booster Box', 280, 2023, { t: 'box', el: '#c8102e' });
  card('Pocketmon TCG', 'Surging Sparks ETB (запечатан)', 70, 2024, { t: 'box', el: '#f2c218' });
  card('Pocketmon TCG', 'Japanese VSTAR Universe Box', 150, 2022, { t: 'box', el: '#d4af37' });
  card('Pocketmon TCG', 'Пачка из 200 обычных карт', 15, 2023, { t: 'pack', el: '#3a8ad4' }, { tier: 'cheap' });
  card('Magik: The Gathering', 'Ancestral Recall (Unlimited)', 18000, 1993, { t: 'magic', el: '#1e3f9a', frame: '#2a2a2a', holo: false }, { rare: 4 });
  card('Magik: The Gathering', 'Time Walk (Unlimited)', 12000, 1993, { t: 'magic', el: '#1e3f9a', frame: '#2a2a2a', holo: false }, { rare: 4 });
  card('Magik: The Gathering', 'The One Ring (серийная 1/1)', 2000000, 2023, { t: 'magic', el: '#d4af37', frame: '#d4af37', holo: true }, { rare: 5, fake: 0.4 });
  card('Magik: The Gathering', 'Ragavan (Showcase)', 90, 2021, { t: 'magic', el: '#c8102e', frame: '#2a2a2a', holo: true });
  card('Yu‑Gi‑Uh!', 'Red‑Eyes Black Dragun LOB 1st', 900, 2002, { t: 'yugi', el: '#2a2a2a', frame: '#c9a24a', holo: true }, { rare: 2 });
  card('Yu‑Gi‑Uh!', 'Ash Blossom (Starlight)', 300, 2021, { t: 'yugi', el: '#f6c9d4', frame: '#c9a24a', holo: true });
  card('Toppz', 'Michael Jordon 1997 Precious Metal Gems', 1500000, 1997, { t: 'sport', el: '#c8102e', team: '#c8102e' }, { rare: 5, fake: 0.35 });
  card('Toppz', 'Mickey Mantal 1952', 12000000, 1952, { t: 'sport', el: '#1e3f9a', team: '#1e3f9a' }, { rare: 5, fake: 0.4 });
  card('Toppz', 'Chrome Шохей Отани Rookie 2018', 350, 2018, { t: 'sport', el: '#1e3f9a', team: '#c8102e' }, { rare: 1 });
  card('Paninni', 'Prizm Луке Дончич Rookie', 400, 2018, { t: 'sport', el: '#1e3f9a', team: '#1e3f9a' }, { rare: 1 });
  card('Paninni', 'Наклейка Месси, ЧМ‑2006', 120, 2006, { t: 'sport', el: '#7ab8e8', team: '#7ab8e8' });
  card('Paninni', 'Альбом ЧМ‑1994 (заполнен)', 450, 1994, { t: 'album', el: '#2f8f5b' }, { rare: 1 });
  card('Wan Pis TCG', 'Монки Д. Луффи Manga Rare', 1800, 2023, { t: 'yugi', el: '#c8102e', frame: '#d4af37', holo: true }, { rare: 2 });
  card('Lorkana', 'Enchanted Elsa', 450, 2023, { t: 'magic', el: '#7ab8e8', frame: '#d4af37', holo: true }, { rare: 1 });

  // ------------------------------------------------------------------ COMICS
  const com = (brand, name, price, year, a, o = {}) => add('comics', brand, name, price, year, { t: 'cover', ...a }, { colors: ['paper'], vars: one, ...o });
  com('Marvle', 'Incredible Hulkk #181', 9000, 1974, { c: '#2f8f5b', hero: 'claw', title: 'HULKK', n: 181 }, { rare: 3 });
  com('Marvle', 'X‑Mann #1 (1963)', 15000, 1963, { c: '#f2c218', hero: 'x', title: 'X‑MANN', n: 1 }, { rare: 3 });
  com('Marvle', 'New Mutantz #98 (Deadpul)', 1200, 1991, { c: '#c8102e', hero: 'mask', title: 'NEW MUTANTZ', n: 98 }, { rare: 1 });
  com('Marvle', 'Fantastic Fourr #1 (1961)', 30000, 1961, { c: '#1e3f9a', hero: 'four', title: 'FANTASTIC FOURR', n: 1 }, { rare: 4 });
  com('Marvle', 'Captain Amerika #1 (1941)', 250000, 1941, { c: '#1e3f9a', hero: 'shield', title: 'CAPTAIN AMERIKA', n: 1 }, { rare: 5 });
  com('Marvle', 'Ultimate Spider‑Mann #1 (2024)', 15, 2024, { c: '#c8102e', hero: 'spider', title: 'ULTIMATE', n: 1 }, { tier: 'cheap' });
  com('DK Comix', 'Batmann #1 (1940)', 150000, 1940, { c: '#1c1c1c', hero: 'bat', title: 'BATMANN', n: 1 }, { rare: 5 });
  com('DK Comix', 'The Killing Jokke', 120, 1988, { c: '#2f8f5b', hero: 'skull', title: 'KILLING JOKKE', n: 1 });
  com('Shuueisha', 'Вантед Пис т.1 (1‑е изд.)', 300, 1997, { c: '#c8102e', hero: 'manga', title: 'ONE PIECE', n: 1 }, { rare: 1 });
  com('Shuueisha', 'Драгон Болл т.1 (1‑е изд.)', 450, 1985, { c: '#f2a218', hero: 'manga', title: 'DRAGON BALL', n: 1 }, { rare: 1 });
  com('Shuueisha', 'Чейнсо Мэн т.1', 15, 2019, { c: '#c8102e', hero: 'manga', title: 'CHAINSAW', n: 1 }, { tier: 'cheap' });
  com('Детская литература', '«Мурзилка» 1960‑х (подшивка)', 20, 1965, { c: '#f2c218', hero: 'kid', title: 'МУРЗИЛКА', n: 6 }, { tier: 'cheap', hype: 1.5 });
  com('Детская литература', '«Весёлые картинки» 1970‑х', 10, 1975, { c: '#2f8f5b', hero: 'kid', title: 'ВЕСЁЛЫЕ КАРТИНКИ', n: 3 }, { tier: 'cheap', hype: 1.3 });

  // ------------------------------------------------------------------ TOYS
  const toy = (brand, name, price, year, a, o = {}) => add('toys', brand, name, price, year, a, { colors: ['box'], vars: o.vars || [[['Новый, запечатан', 'Новий, запечатаний', 'New sealed'], 1], [['Собран, без коробки', 'Зібраний, без коробки', 'Built, no box'], 0.7]], ...o });
  toy('LEGGO', 'Titanic 10294', 680, 2021, { t: 'brickbox', build: 'ship', c: '#1c1c1c', num: '10294' });
  toy('LEGGO', 'Eiffel Tower 10307', 630, 2022, { t: 'brickbox', build: 'tower', c: '#3a3a3a', num: '10307' });
  toy('LEGGO', 'Colosseum 10276', 550, 2020, { t: 'brickbox', build: 'tower', c: '#b08968', num: '10276' }, { rare: 1 });
  toy('LEGGO', 'Technik Bugatte Chiron 42083', 450, 2018, { t: 'brickbox', build: 'car', c: '#1e3f9a', num: '42083' });
  toy('LEGGO', 'Technik Lamborjini Sián 42115', 520, 2020, { t: 'brickbox', build: 'car', c: '#2f8f5b', num: '42115' });
  toy('LEGGO', 'Harry Pottar Hogwarts Castle 71043', 470, 2018, { t: 'brickbox', build: 'tower', c: '#3a2a5a', num: '71043' });
  toy('LEGGO', 'Icons Rivendell 10316', 500, 2023, { t: 'brickbox', build: 'tower', c: '#2f8f5b', num: '10316' });
  toy('LEGGO', 'Ideas Tree House 21318', 250, 2019, { t: 'brickbox', build: 'tower', c: '#2f8f5b', num: '21318' });
  toy('LEGGO', 'Cafe Corner 10182 (2007)', 2500, 2007, { t: 'brickbox', build: 'tower', c: '#c8102e', num: '10182' }, { rare: 3 });
  toy('LEGGO', 'Минифигурка Boba Fett (Cloud City)', 1200, 2003, { t: 'minifig', c: '#2f8f5b' }, { rare: 3 });
  toy('LEGGO', 'Пакет минифигурок (серия 25)', 6, 2024, { t: 'minifig', c: '#f2c218' }, { tier: 'cheap', vars: one });
  toy('Funky Pop', 'Stan Leе (SDCC эксклюзив)', 90, 2017, { t: 'pop', c: '#1e3f9a' });
  toy('Funky Pop', 'Venom (Chase, glow)', 60, 2020, { t: 'pop', c: '#1c1c1c' });
  toy('Funky Pop', 'Pikachu (Flocked)', 45, 2021, { t: 'pop', c: '#f2c218' });
  toy('Pop Marte', 'Labobo «Exciting Macaron» (блайнд‑бокс)', 25, 2024, { t: 'labobo', c: '#f6c9d4' }, { vars: one, hype: 2.2 });
  toy('Pop Marte', 'Labobo «Big into Energy» 400%', 300, 2025, { t: 'labobo', c: '#8a5ad4' }, { hype: 2, vars: one, fake: 0.35 });
  toy('Pop Marte', 'Skullpanda (серия)', 20, 2024, { t: 'labobo', c: '#1c1c1c' }, { vars: one });
  toy('Pop Marte', 'Crybaby (серия)', 18, 2024, { t: 'labobo', c: '#cfe2f3' }, { vars: one });
  toy('Bearbrik', '1000% «Basquiat Crown»', 1800, 2022, { t: 'bear', c: '#f2c218', pat: 'crown' }, { rare: 1 });
  toy('Bearbrik', '400% «Chrome Silver»', 450, 2021, { t: 'bear', c: '#c0c0c0', pat: 'none' });
  toy('KAWZ', 'Holiday Companion (винил)', 400, 2023, { t: 'kawz', c: '#c8102e' });
  toy('Hot Toyz', 'Spider‑Mann No Way Home (1/6)', 320, 2023, { t: 'boxfig', c: '#c8102e' });
  toy('Hot Toyz', 'The Mandalorrian (1/6)', 280, 2021, { t: 'boxfig', c: '#9a9a9a' });
  toy('Bandaii', 'Gundam RX‑78‑2 PG Unleashed', 260, 2020, { t: 'robot', c: '#ffffff' });
  toy('Bandaii', 'Tamagochi Uni', 60, 2023, { t: 'tama', c: '#8a5ad4' }, { vars: one });
  toy('Hasbroh', 'Transformerz G1 Megatronn', 2000, 1984, { t: 'robot', c: '#9a9a9a' }, { rare: 2 });
  toy('Hasbroh', 'Монополия (1935, первое издание)', 3500, 1935, { t: 'brickbox', build: 'tower', c: '#2f8f5b', num: '1935' }, { rare: 3, vars: one });
  toy('Hot Wheelz', 'Treasure Hunt Super (набор)', 120, 2023, { t: 'diecast', c: '#1e3f9a' });
  toy('Mattell', 'Barbi Dreamhouse (2023)', 180, 2023, { t: 'doll', c: '#f6c9d4' });
  toy('Сильваниан', 'Домик + 6 фигурок', 120, 2022, { t: 'plush', c: '#c8913f' });
  toy('Джелликэт', 'Bashful Bunny (медиум)', 38, 2024, { t: 'plush', c: '#efe2c4' }, { vars: one });
  toy('Taiger', 'Тетрис Brick Game (90‑е)', 5, 1995, { t: 'handheld', c: '#f2c218' }, { vars: one, hype: 2, fixed: true, price: 15 });
  toy('СССР', 'Железная дорога ПИКО (ГДР)', 120, 1975, { t: 'brickbox', build: 'car', c: '#1e3f9a', num: 'PIKO' }, { vars: one, hype: 1.5 });
  toy('СССР', 'Луноход на пульте', 40, 1980, { t: 'robot', c: '#c0c0c0' }, { vars: one, hype: 2.5, fixed: true, price: 120 });
  toy('СССР', 'Пупс в пелёнке', 10, 1975, { t: 'doll', c: '#f6c9d4' }, { vars: one, hype: 1.5, fixed: true, price: 25 });
  toy('СССР', 'Неваляшка', 8, 1978, { t: 'matryoshka', c: '#c8102e' }, { vars: one, hype: 1.8, fixed: true, price: 30 });
  toy('СССР', 'Мишка Олимпийский 1980', 15, 1980, { t: 'plush', c: '#8a5a3a' }, { vars: one, hype: 3, fixed: true, price: 70 });

  // ------------------------------------------------------------------ ANTIQUES
  const ant = (brand, name, price, year, t, o = {}) => add('antiques', brand, name, price, year, { t, ...(o.a || {}) }, { colors: ['antique'], vars: one, ...o });
  ant('Тула', 'Самовар «Рюмка» 1880‑х', 1200, 1885, 'samovar');
  ant('Тула', 'Самовар‑«жаровый» на дровах (СССР)', 120, 1965, 'samovar');
  ant('Мейсен', 'Фарфоровая статуэтка «Пастушка»', 1800, 1880, 'vase', { a: { pat: 'flowers' } });
  ant('Гарднер', 'Чайная пара, 1870‑е', 650, 1870, 'teapot');
  ant('Кузнецов', 'Сервиз на 6 персон, 1900‑е', 900, 1905, 'teapot');
  ant('ЛФЗ', 'Статуэтка «Пограничник с собакой»', 250, 1955, 'vase');
  ant('Гжель', 'Ваза «Гжель» 1970‑х', 60, 1975, 'vase', { a: { pat: 'qing' } });
  ant('Китай', 'Ваза эпохи Цин «Сине‑белая»', 12000, 1820, 'vase', { a: { pat: 'qing' }, rare: 2 });
  ant('Китай', 'Нефритовая печать', 4500, 1850, 'chess', { rare: 1 });
  ant('Япония', 'Нэцкэ из слоновой кости', 2200, 1860, 'chess', { rare: 1 });
  ant('Мастерская', 'Икона «Казанская» в окладе, 1880‑е', 3500, 1880, 'icon', { rare: 1 });
  ant('Мастерская', 'Складень бронзовый (старообрядческий)', 600, 1850, 'icon');
  ant('Мозер', 'Карманные часы «Генри Мозер»', 900, 1900, 'pocketwatch');
  ant('Лонжин', 'Карманные часы, золото 56 пробы', 2500, 1910, 'pocketwatch', { rare: 1 });
  ant('Франция', 'Часы «Бронзовый ангел», 1850‑е', 4800, 1850, 'mantel', { rare: 1 });
  ant('Германия', 'Часы с кукушкой (Шварцвальд)', 450, 1920, 'mantel');
  ant('Зингер', 'Швейная машинка «Зингер» 1900‑х', 350, 1905, 'typewriter');
  ant('Москва', 'Пишущая машинка «Москва» (СССР)', 60, 1970, 'typewriter');
  ant('Ундервуд', 'Касса механическая National', 1500, 1910, 'typewriter', { rare: 1 });
  ant('Пате', 'Патефон в чемодане', 250, 1950, 'gramophone');
  ant('Телефункен', 'Ламповый радиоприёмник 1930‑х', 400, 1935, 'radio');
  ant('СССР', 'Телевизор «КВН‑49» с линзой', 300, 1950, 'radio', { hype: 1.3 });
  ant('СССР', 'Бюст Ленина, бронза', 450, 1965, 'candle');
  ant('СССР', 'Знамя «Победителю соцсоревнования»', 250, 1975, 'carpet');
  ant('СССР', 'Орден «Знак Почёта» (наградной, коллекционный)', 120, 1970, 'badge', { banned: true });
  ant('Империя', 'Пасхальное яйцо, финифть', 700, 1900, 'egg');
  ant('Империя', 'Серебряный подстаканник 84 пробы', 400, 1890, 'spoons');
  ant('Империя', 'Ложки с чернью, 84 проба (6 шт.)', 900, 1885, 'spoons');
  ant('Империя', 'Шашка казачья, 1900‑е', 2500, 1905, 'sword', { rare: 1 });
  ant('Германия', 'Кортик морской', 900, 1940, 'sword');
  ant('Персия', 'Ковёр шёлковый «Кашан», 2×1.4 м', 6500, 1920, 'carpet', { rare: 1 });
  ant('Туркмения', 'Ковёр «Текинский», 1960‑е', 600, 1965, 'carpet');
  ant('Англия', 'Глобус‑бар 1950‑х', 650, 1955, 'globe');
  ant('Голландия', 'Подзорная труба, латунь', 800, 1850, 'candle');
  ant('Мастер', 'Сундук‑«теремок», роспись', 1100, 1880, 'chest');
  ant('Тонет', 'Кресло‑качалка (гнутое дерево)', 1200, 1900, 'chair', { rare: 1 });
  ant('Чиппендейл', 'Стул красного дерева', 3500, 1770, 'chair', { rare: 2 });
  ant('Резьба', 'Шахматы «Ленинградские» 1950‑х', 450, 1955, 'chess');
  ant('Англия', 'Телефон «Кнопочный» GPO 746', 150, 1965, 'rotary');
  ant('Пенза', 'Подсвечник «Ампир» (пара)', 1300, 1830, 'candle', { rare: 1 });

  // ------------------------------------------------------------------ ART
  const art = (artist, name, price, year, style, o = {}) => add('art', artist, name, price, year, { t: o.t || 'canvas', style }, { colors: ['art'], vars: one, ...o });
  art('Неизвестный художник', 'Портрет девушки, 1960‑е', 120, 1965, 'portrait', { tier: 'cheap' });
  art('Неизвестный художник', 'Зимний лес (масло)', 80, 1980, 'landscape', { tier: 'cheap' });
  art('Неизвестный художник', 'Морской пейзаж на картоне', 50, 1975, 'sea', { tier: 'cheap' });
  art('Студент академии', 'Обнажённая натура (этюд)', 180, 2019, 'portrait', { tier: 'cheap' });
  art('Уличный художник', 'Граффити на холсте «Город»', 300, 2022, 'abstract', { tier: 'mid' });
  art('Молодой художник', 'Абстракция «Синий шум»', 400, 2024, 'abstract', { tier: 'mid' });
  art('Иван Шишкинс', 'Этюд «Сосны», 1890', 85000, 1890, 'landscape', { rare: 3, fake: 0.35 });
  art('Иван Айвазовски', 'Лунная ночь на море', 450000, 1875, 'sea', { rare: 4, fake: 0.4 });
  art('Исаак Левитанн', 'Весенний вечер', 180000, 1895, 'landscape', { rare: 3, fake: 0.35 });
  art('Кузьма Петров‑Водкинн', 'Натюрморт с яблоками', 250000, 1918, 'still', { rare: 3, fake: 0.35 });
  art('Пиросманишвилли', 'Пирушка', 120000, 1910, 'still', { rare: 3, fake: 0.35 });
  art('Марк Шагалл', 'Влюблённые над городом (литография)', 12000, 1960, 'abstract', { t: 'print', rare: 1, fake: 0.3 });
  art('Сальвадорр Дали', 'Литография «Божественная комедия»', 2500, 1960, 'abstract', { t: 'print', fake: 0.3 });
  art('Анри Матиссе', 'Литография «Джаз»', 9000, 1947, 'abstract', { t: 'print', rare: 1 });
  art('Кит Харинг', 'Pop Shop (шелкография)', 25000, 1987, 'pop', { t: 'print', rare: 1 });
  art('Банкси', 'Love is in the Bin (принт)', 15000, 2018, 'pop', { t: 'print', rare: 1, fake: 0.4 });
  art('Такаши Мураками', 'Flowers (офорт, подписан)', 3500, 2015, 'pop', { t: 'print' });
  art('Яёи Кусама', 'Pumpkin (шелкография)', 45000, 1992, 'pop', { t: 'print', rare: 2, fake: 0.3 });
  art('Дэмиен Хёрстт', 'The Currency (NFT‑бумажка)', 2000, 2021, 'abstract', { t: 'print' });
  art('Скульптор', 'Бронзовая лошадь, 1900‑е', 3500, 1905, 'balloon', { t: 'sculpt', rare: 1 });
  art('Скульптор', 'Гипсовый бюст Аполлона', 150, 1960, 'balloon', { t: 'sculpt', tier: 'cheap' });
  art('Скульптор', 'Мраморная голова (реплика античной)', 900, 1990, 'balloon', { t: 'sculpt' });
  art('Фотограф', 'Отпечаток «Москва‑80», серебряно‑желатиновый', 600, 1980, 'portrait', { t: 'print' });

  // ------------------------------------------------------------------ COLLECTIBLES
  const col = (brand, name, price, year, t, o = {}) => add('collectibles', brand, name, price, year, { t, ...(o.a || {}) }, { colors: ['col'], vars: one, ...o });
  col('Монетный двор', '1 рубль 1924 (серебро)', 60, 1924, 'coin', { a: { metal: 'silver', txt: '1 РУБЛЬ' } });
  col('Монетный двор', '5 копеек 1990 «М» (на заготовке)', 25, 1990, 'coin', { a: { metal: 'copper', txt: '5 КОП' } });
  col('Монетный двор', 'Полтинник 1922 (серебро)', 30, 1922, 'coin', { a: { metal: 'silver', txt: '50 КОП' } });
  col('Монетный двор', '1 рубль 1970 «Ленин»', 8, 1970, 'coin', { a: { metal: 'copper', txt: '1 РУБЛЬ' } });
  col('Монетный двор', 'Империал 15 рублей 1897 (золото)', 1800, 1897, 'coin', { a: { metal: 'gold', txt: '15 РУБ' }, rare: 1 });
  col('Монетный двор', 'Рубль Константиновский 1825', 1500000, 1825, 'coin', { a: { metal: 'silver', txt: 'РУБЛЬ' }, rare: 5, fake: 0.45 });
  col('НБУ', '10 гривен 2004 (серебро, «Олимпиада»)', 80, 2004, 'coin', { a: { metal: 'silver', txt: '10 ГРН' } });
  col('US Mint', 'American Eagle 1 oz (серебро)', 35, 2024, 'coin', { a: { metal: 'silver', txt: 'ONE DOLLAR' } });
  col('US Mint', 'Gold Eagle 1 oz', 2700, 2024, 'coin', { a: { metal: 'gold', txt: '50 DOLLARS' }, fixed: true });
  col('Royal Mint', 'Соверен 1915 (золото)', 650, 1915, 'coin', { a: { metal: 'gold', txt: 'SOVEREIGN' } });
  col('Bitkoin', 'Физический биткоин Casascius 1 BTC', 90000, 2011, 'coin', { a: { metal: 'gold', txt: '1 BTC' }, rare: 3, fake: 0.4 });
  col('Банк', '100 долларов 1934 «золотой сертификат»', 300, 1934, 'banknote', { a: { c: '#d4a050', txt: '100' } });
  col('Банк', '1 доллар «серия Star» 1957', 25, 1957, 'banknote', { a: { c: '#2f8f5b', txt: '1' } });
  col('Госбанк', '1 червонец 1937', 30, 1937, 'banknote', { a: { c: '#8a5ad4', txt: '1' } });
  col('Госбанк', '100 рублей 1961 «Ленин» (пачка 10 шт.)', 40, 1961, 'banknote', { a: { c: '#c8913f', txt: '100' } });
  col('НБУ', '1 гривна 1992 (банкнота Канада)', 15, 1992, 'banknote', { a: { c: '#2f8f5b', txt: '1' } });
  col('Почта СССР', 'Марка «Космос» блок 1961', 120, 1961, 'stamp', { a: { c: '#1e3f9a' } });
  col('Почта СССР', 'Марка «Леваневский» с надпечаткой', 15000, 1935, 'stamp', { a: { c: '#c8102e' }, rare: 4, fake: 0.4 });
  col('Royal Post', 'Penny Red (лист)', 200, 1864, 'stamp', { a: { c: '#c8543a' } });
  col('Виниловые', 'The Beatlz «Abbey Road» 1‑й пресс', 600, 1969, 'vinyl', { a: { c: '#efe7d3', label: '#2f8f5b' }, rare: 1 });
  col('Виниловые', 'Led Zeppelinn IV (UK, 1971)', 300, 1971, 'vinyl', { a: { c: '#9a8a62', label: '#c8102e' } });
  col('Виниловые', 'Кино «Группа крови» (Мелодия, 1989)', 150, 1989, 'vinyl', { a: { c: '#1c1c1c', label: '#c8102e' }, hype: 1.6 });
  col('Виниловые', 'Тейлор Свифтт «Folklore» (цветной)', 60, 2020, 'vinyl', { a: { c: '#d8dadf', label: '#efe7d3' } });
  col('Виниловые', 'Аквариум «Радио Африка» (Мелодия)', 40, 1987, 'vinyl', { a: { c: '#f2c218', label: '#1e3f9a' } });
  col('Автограф', 'Футбольная форма с автографом «Ронало»', 900, 2018, 'jersey', { a: { c: '#ffffff', n: 7 }, fake: 0.4 });
  col('Автограф', 'Баскетбольный мяч «Jordon»', 4500, 1996, 'ball', { a: { c: '#e8572a' }, fake: 0.45 });
  col('Автограф', 'Гитарный медиатор «Курт Кобейн»', 2200, 1993, 'pins', { fake: 0.45 });
  col('Автограф', 'Перчатка вратаря «Яшинн»', 3000, 1966, 'ball', { a: { c: '#1c1c1c' }, rare: 2, fake: 0.4 });
  col('Космос', 'Лунный метеорит 2 г', 3000, 2000, 'rock', { a: { c: '#6b6e72', met: false }, rare: 2, fake: 0.35 });
  col('Космос', 'Тюбик космической еды (СССР)', 200, 1985, 'ticket', { hype: 1.5 });
  col('Космос', 'Шеврон миссии «Союз‑Аполлон»', 350, 1975, 'pins', { rare: 1 });
  col('Палеонтология', 'Коготь велоцираптора (реплика)', 60, 2020, 'tooth');
  col('Палеонтология', 'Зуб мегалодона 12 см', 900, 2020, 'tooth', { rare: 1 });
  col('Палеонтология', 'Трилобит в породе', 250, 2020, 'fossil');
  col('Палеонтология', 'Янтарь с насекомым', 400, 2020, 'rock', { a: { c: '#e8a02a', met: false } });
  col('Минералы', 'Аметистовая жеода 30 см', 350, 2020, 'rock', { a: { c: '#8a5ad4', met: false } });
  col('Минералы', 'Самородок золота 5 г', 600, 2020, 'rock', { a: { c: '#d4af37', met: true } });
  col('Кино', 'Постер «Назад в будущее» 1985 (оригинал)', 1500, 1985, 'poster', { a: { c: '#e8572a' }, rare: 1 });
  col('Кино', 'Билет на премьеру «Титаника» 1997', 180, 1997, 'ticket');
  col('Кино', 'Реквизит: палочка из «Гарри Поттара»', 4000, 2005, 'saber', { rare: 2, fake: 0.4 });
  col('Ностальгия 90‑х', 'Жвачки «Turbo» с вкладышами (блок)', 300, 1995, 'wrappers', { hype: 1.3 });
  col('Ностальгия 90‑х', 'Тетрадь с наклейками Pocketmon', 30, 1999, 'album', { a: { c: '#f2c218' } });
  col('Ностальгия 90‑х', 'Пейджер Motorolla', 40, 1997, 'ticket', { hype: 1.2 });
  col('Олимпиада‑80', 'Медаль участника (бронза)', 90, 1980, 'coin', { a: { metal: 'copper', txt: 'МОСКВА‑80' } });
  col('Спорт', 'Олимпийский факел 2014', 3500, 2014, 'saber', { rare: 2 });
  col('Спорт', 'Мяч финала ЧМ‑2018 «Telstar»', 160, 2018, 'ball', { a: { c: '#f4f4f4' } });
  col('Спорт', 'Бейсбольная бита «Луисвилл» 1950‑х', 450, 1955, 'baseball');

  // ------------------------------------------------------------------ INSTRUMENTS
  const ins = (brand, name, price, year, t, colors, o = {}) => add('instruments', brand, name, price, year, { t, ...(o.a || {}) }, { colors, vars: one, ...o });
  ins('Fander', 'Squier Classic Vibe Strat', 450, 2023, 'strat', ['sunburst', 'white', 'sky', 'black']);
  ins('Fander', 'Player II Telecastor', 800, 2024, 'tele', ['white', 'black', 'sunburst']);
  ins('Fander', 'Precision Bass American', 1900, 2022, 'bass', ['sunburst', 'black', 'white']);
  ins('Fander', 'Jaguar Vintera II', 1200, 2023, 'tele', ['sunburst', 'sky', 'black']);
  ins('Gibsen', 'Les Pole Custom «Black Beauty»', 5500, 2022, 'lp', ['black']);
  ins('Gibsen', 'Les Pole Studio', 1700, 2023, 'lp', ['sunburst', 'red', 'black']);
  ins('Gibsen', 'Flying V (1958, оригинал)', 300000, 1958, 'sg', ['natural'], { fixed: true, rare: 5, fake: 0.4 });
  ins('Gibsen', 'J‑45 Standard', 2900, 2023, 'acoustic', ['sunburst']);
  ins('Эпифон', 'Les Pole Standard 60s', 650, 2023, 'lp', ['sunburst', 'red', 'black']);
  ins('Ибанез', 'RG550 Genesis', 1100, 2023, 'strat', ['black', 'purple', 'white']);
  ins('ПиАрЭс', 'Custom 24', 4500, 2023, 'lp', ['sunburst', 'purple', 'sky']);
  ins('Шектер', 'Hellraiser C‑1', 1100, 2023, 'sg', ['black']);
  ins('Taylar', 'GS Mini', 550, 2023, 'acoustic', ['natural']);
  ins('Martyn', 'D‑18', 2900, 2023, 'acoustic', ['natural']);
  ins('Кортт', 'Earth 70 (акустика)', 200, 2023, 'acoustic', ['natural', 'black']);
  ins('Тоника', 'Гитара 7‑струнная «Тоника» (СССР)', 30, 1980, 'acoustic', ['sunburst', 'natural'], { retro: 25, hype: 1.5, fixed: true, price: 60 });
  ins('Yamahha', 'Clavinova CLP‑745', 3800, 2022, 'keys', ['black', 'white']);
  ins('Yamahha', 'PSR‑E383 (синтезатор)', 200, 2023, 'keys', ['black']);
  ins('Yamahha', 'Пианино U1 (акустическое)', 7000, 2015, 'keys', ['black'], { dep: 0.03 });
  ins('Стейнвей', 'Рояль Model B', 120000, 2015, 'keys', ['black'], { dep: 0.02, rare: 1 });
  ins('Красный Октябрь', 'Пианино «Красный Октябрь» (СССР)', 200, 1975, 'keys', ['black', 'brown'], { retro: 30, fixed: true, price: 120 });
  ins('Korgg', 'Kronos 2', 3500, 2020, 'synth', ['black']);
  ins('Rolland', 'Juno‑106 (1984)', 1000, 1984, 'synth', ['black'], { fixed: true, price: 2500, rare: 1 });
  ins('Rolland', 'TB‑303 (1982)', 400, 1982, 'drummachine', ['silver'], { fixed: true, price: 4000, rare: 2 });
  ins('Rolland', 'TD‑17 (электронные барабаны)', 1700, 2022, 'drums', ['black']);
  ins('Нативе', 'Komplete Kontrol S49', 650, 2023, 'synth', ['black']);
  ins('Арторийя', 'MiniLab 3', 110, 2023, 'synth', ['white', 'black']);
  ins('Teenage Engeneering', 'OP‑1 Field', 1999, 2022, 'synth', ['silver'], { hype: 1.1 });
  ins('Elektronn', 'Digitakt II', 1000, 2024, 'drummachine', ['black']);
  ins('Akaii', 'MPC Live II', 1300, 2021, 'drummachine', ['black']);
  ins('Yamahha', 'Саксофон YAS‑62', 3200, 2022, 'sax', ['gold']);
  ins('Bakh', 'Труба Stradivarius 180S37', 3700, 2021, 'sax', ['silver']);
  ins('Hohnerr', 'Губная гармошка Special 20', 50, 2023, 'ukulele', ['silver']);
  ins('Тула', 'Баян «Тула» (СССР)', 150, 1975, 'keys', ['black', 'red'], { retro: 30, fixed: true, price: 180 });
  ins('Мастерская', 'Балалайка прима', 120, 2018, 'ukulele', ['natural']);
  ins('Мастерская', 'Виолончель 4/4 ученическая', 900, 2018, 'violin', ['brown']);
  ins('Mapeks', 'Mars (ударная установка)', 900, 2022, 'drums', ['black', 'red']);
  ins('Zildjan', 'Тарелка A Custom 20" Ride', 450, 2023, 'drums', ['gold']);
  ins('Shurr', 'Радиосистема SLXD24 / SM58', 1100, 2022, 'synth', ['black']);
  ins('Фокусрайт', 'Scarlett 2i2 (звуковая карта)', 200, 2023, 'synth', ['red']);
}

const NOUN_FIX = {
  'Mak mini M4': 'Mac mini small square desktop computer', 'Mak Studio M4 Max': 'Mac Studio desktop computer', 'Mak Pro (2019, «тёрка»)': 'Mac Pro tower computer with a cheese grater front',
  'TV 4K (3‑го поколения)': 'Apple TV streaming box with its remote', 'HomePud 2': 'HomePod smart speaker', 'DiskStation DS923+': 'four-bay NAS network storage box',
  'Робот‑пылесос S20+': 'robot vacuum cleaner', 'V15 Detect': 'cordless stick vacuum cleaner', 'Airwrap Complete': 'hair styler set in its case', 'Supersonic (фен)': 'hair dryer',
  'Кофемашина Magnifica S': 'automatic espresso coffee machine', 'Vertuo Pop': 'capsule coffee machine', 'DJ‑контроллер DDJ‑FLX4': 'DJ controller',
  'Телевизор QLED 65" Q80D': 'flat screen TV', 'Телевизор OLED 65" C4': 'flat screen TV', 'Телевизор Bravia 8 55"': 'flat screen TV', 'Телевизор 50" A6': 'flat screen TV',
  'Instax Mini 12': 'instant camera', 'Now+ Gen 2': 'instant camera', 'Agras T50 (агродрон)': 'large agricultural spraying drone',
  'Magic Mouse': 'computer mouse', 'G Pro X Superlight 2 (мышь)': 'wireless gaming mouse', 'MagSafe Battery Pack': 'magnetic battery pack', 'Galaxi Ring': 'smart ring',
  'Smart Band 9': 'fitness band', 'Watch‑ремешок Ocean Band': 'rubber watch strap', 'SM7B (микрофон)': 'studio microphone', 'Meisterstück 149 (ручка)': 'fountain pen',
  'Solix C1000 (электростанция)': 'portable power station', 'River 2 Pro': 'portable power station', 'Delta 2 Max': 'portable power station', 'Meta Wayfarer (смарт‑очки)': 'smart glasses',
  'Брелок‑сигналка D‑X90': 'car alarm remote keyfob', 'Брелок сигнализации E96': 'car alarm remote keyfob', 'Брелок‑бутылкооткрывашка': 'bottle opener keychain',
  'Пепельница ×Smith': 'ashtray', 'Зажигалка BIC (3 шт.)': 'lighters', 'Classic Термос 1.4 л': 'vacuum thermos flask', 'Термокружка 0.5 л': 'travel mug', 'Кружка Stoneware': 'ceramic mug',
  'PS one (мини)': 'small PS one console with a flip-up LCD screen', 'Saturn': 'Sega Saturn console', 'Game Gear': 'Sega Game Gear handheld', 'Master System II': 'Sega Master System II console',
  'Jaguar': 'Atari Jaguar console', 'Play Station (прототип SNES‑CD)': 'Nintendo PlayStation SNES-CD prototype console', 'Virtual Boi': 'red Virtual Boy headset console on a stand',
  'SNES Classic Mini': 'SNES Classic mini console', 'Game & Watch: Zelda': 'Game & Watch handheld', 'Wii U': 'Wii U console with its tablet gamepad', 'New 2DS XL': 'New 2DS XL handheld',
  'GameBoi Pocket': 'Game Boy Pocket handheld', 'GameBoi Advance': 'Game Boy Advance handheld', 'RG406H': 'retro handheld game console', 'Pocket S': 'Android gaming handheld',
  'Legion Go S': 'handheld gaming PC', 'Claw 8 AI+': 'handheld gaming PC', 'Сюбор (клон Денди)': 'Famicom clone console with cartridges', 'Видеоспорт (СССР)': 'soviet video game console',
  'Ybox One X': 'black Xbox One X console', 'Ybox 360 E': 'Xbox 360 E console', 'PSP 1000 «Толстая»': 'PSP 1000 handheld', 'PlayStatien 4 Slim': 'PS4 slim console',
  'Слиток золота 10 г (999.9)': 'small gold bullion bar', 'Слиток серебра 100 г': 'silver bullion bar', 'Грилзы золотые (6 зубов)': 'gold grillz teeth', 'Ладанка серебряная 925': 'silver pendant',
  'Наклейка Месси, ЧМ‑2006': 'football sticker', '«Мурзилка» 1960‑х (подшивка)': 'soviet children magazine', '«Весёлые картинки» 1970‑х': 'soviet children magazine',
  'Монополия (1935, первое издание)': 'vintage Monopoly board game box', 'Домик + 6 фигурок': 'Sylvanian Families house with figures', 'Bashful Bunny (медиум)': 'plush bunny',
  'Тетрис Brick Game (90‑е)': 'Brick Game handheld', 'Железная дорога ПИКО (ГДР)': 'model railway set in a box', 'Луноход на пульте': 'soviet toy lunar rover with a remote',
  'Пупс в пелёнке': 'soviet baby doll', 'Неваляшка': 'soviet roly-poly doll', 'Мишка Олимпийский 1980': 'Olympic Misha bear plush from 1980', 'Barbi Dreamhouse (2023)': 'Barbie Dreamhouse dollhouse',
  'Treasure Hunt Super (набор)': 'die-cast toy cars on cards', 'Gundam RX‑78‑2 PG Unleashed': 'Gundam model kit robot',
  'Фарфоровая статуэтка «Пастушка»': 'porcelain figurine', 'Статуэтка «Пограничник с собакой»': 'soviet porcelain figurine', 'Нефритовая печать': 'jade seal', 'Нэцкэ из слоновой кости': 'ivory netsuke figurine',
  'Складень бронзовый (старообрядческий)': 'bronze folding icon', 'Часы с кукушкой (Шварцвальд)': 'cuckoo clock', 'Швейная машинка «Зингер» 1900‑х': 'antique Singer sewing machine',
  'Касса механическая National': 'antique brass cash register', 'Патефон в чемодане': 'portable gramophone in a suitcase', 'Телевизор «КВН‑49» с линзой': 'soviet KVN-49 TV with a water lens',
  'Бюст Ленина, бронза': 'bronze Lenin bust', 'Знамя «Победителю соцсоревнования»': 'soviet red velvet banner', 'Орден «Знак Почёта» (наградной, коллекционный)': 'soviet order medal',
  'Серебряный подстаканник 84 пробы': 'silver tea glass holder', 'Шашка казачья, 1900‑е': 'cossack sabre', 'Кортик морской': 'naval dirk dagger', 'Глобус‑бар 1950‑х': 'globe bar cabinet',
  'Подзорная труба, латунь': 'brass telescope', 'Кресло‑качалка (гнутое дерево)': 'bentwood rocking chair', 'Самовар‑«жаровый» на дровах (СССР)': 'soviet samovar',
  'Физический биткоин Casascius 1 BTC': 'physical Casascius bitcoin coin', 'Баскетбольный мяч «Jordon»': 'signed basketball', 'Гитарный медиатор «Курт Кобейн»': 'guitar pick',
  'Перчатка вратаря «Яшинн»': 'vintage goalkeeper glove', 'Тюбик космической еды (СССР)': 'soviet space food tube', 'Шеврон миссии «Союз‑Аполлон»': 'space mission patch',
  'Коготь велоцираптора (реплика)': 'dinosaur claw replica', 'Трилобит в породе': 'trilobite fossil', 'Янтарь с насекомым': 'amber with an insect inside', 'Аметистовая жеода 30 см': 'amethyst geode',
  'Самородок золота 5 г': 'gold nugget', 'Реквизит: палочка из «Гарри Поттара»': 'magic wand film prop', 'Тетрадь с наклейками Pocketmon': 'sticker album', 'Пейджер Motorolla': 'Motorola pager',
  'Медаль участника (бронза)': 'Olympic participant medal', 'Олимпийский факел 2014': 'Olympic torch', 'Мяч финала ЧМ‑2018 «Telstar»': 'football', 'Бейсбольная бита «Луисвилл» 1950‑х': 'vintage baseball bat',
  'Рояль Model B': 'grand piano', 'Пианино U1 (акустическое)': 'upright piano', 'Пианино «Красный Октябрь» (СССР)': 'soviet upright piano', 'Баян «Тула» (СССР)': 'button accordion',
  'Балалайка прима': 'balalaika', 'Виолончель 4/4 ученическая': 'cello', 'Губная гармошка Special 20': 'harmonica', 'Труба Stradivarius 180S37': 'trumpet', 'Тарелка A Custom 20" Ride': 'cymbal',
  'Радиосистема SLXD24 / SM58': 'wireless microphone system', 'Scarlett 2i2 (звуковая карта)': 'audio interface', 'Komplete Kontrol S49': 'MIDI keyboard controller', 'MiniLab 3': 'MIDI keyboard controller',
  'TD‑17 (электронные барабаны)': 'electronic drum kit', 'Гитара 7‑струнная «Тоника» (СССР)': 'soviet acoustic guitar', 'TB‑303 (1982)': 'bass synthesizer', 'Саксофон YAS‑62': 'saxophone',
  'Муравей (грузовой)': 'soviet cargo scooter with a box', 'Рига‑13 (мопед)': 'soviet moped', 'Карпаты‑2': 'soviet moped', 'Light Bee X (электро)': 'electric dirt bike',
  'S5 (электро)': 'electric city bike', 'Gold Wingg': 'touring motorcycle', 'TMAXX 560': 'maxi scooter', 'Classic 350': 'classic motorcycle', 'Bonnevillee T120': 'classic british motorcycle',
  'ACG Mountain Fly 2 «Black Olive»': 'hiking sneakers',
};
