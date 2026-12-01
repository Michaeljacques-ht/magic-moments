/* ==========================================================
   Magic Moments — Planificateur d'événements (V28)
   ----------------------------------------------------------
   De l'idée à la réalisation : le client décrit son événement
   (type, date, invités, durée, style, budget visé), choisit le
   lieu puis chaque rubrique (décoration, matériel, traiteur,
   boissons, gâteau, animation, son et lumière, électricité,
   photo et vidéo, invitations, fleurs, beauté, transport,
   personnel, souvenirs, coordination). Chaque choix met le
   budget à jour : forfait, par invité, par heure, par table,
   à l'unité ou en pourcentage.
   - Les rubriques et leurs prix se gèrent dans l'administration ;
   - La décoration reprend les formules de « Décoration
     événement » et le matériel celui de la « Location » ;
   - La demande devient une commande « Événement » (devis final,
     acompte, solde, étapes, courriels, WhatsApp, suivi sans
     compte) avec le budget détaillé et le rétroplanning.
   ========================================================== */
import { randomBytes } from 'node:crypto';
import { EVENT_TYPES, EVENT_TYPES_HT } from './decoration.js';

export const UNITS = { fixed: 'forfait', guest: 'par invité', hour: 'par heure', table: 'par table', unit: 'à l’unité', pct: '% du budget' };
export const STYLES = ['Élégant', 'Champêtre', 'Bohème', 'Moderne', 'Traditionnel haïtien', 'Glamour', 'Tropical / plage', 'Minimaliste', 'Religieux', 'Enfant / ludique'];
export const STYLES_HT = { 'Élégant': 'Elegan', 'Champêtre': 'Andeyò', 'Bohème': 'Boyèm', 'Moderne': 'Modèn', 'Traditionnel haïtien': 'Tradisyonèl ayisyen', 'Glamour': 'Glamou', 'Tropical / plage': 'Twopikal / plaj', 'Minimaliste': 'Senp', 'Religieux': 'Relijye', 'Enfant / ludique': 'Timoun / jwèt' };
export const TABLE_SIZE = 8;

// I(nom, nom kreyòl, unité, prix, description, description kreyòl, invités par unité suggérée)
const I = (name, name_ht, unit, price, desc = '', desc_ht = '', per_guests = 0) => ({ name, name_ht, unit, price, desc, desc_ht, per_guests });
// S(clé, icône, nom, nom kreyòl, mode, étape, indispensable, tâche [jours avant, texte, texte kreyòl], éléments, description, description kreyòl)
const S = (key, icon, name, name_ht, mode, step, essential, task, items, desc = '', desc_ht = '') => ({ key, icon, name, name_ht, mode, step, essential, task_days: task[0], task: task[1], task_ht: task[2], items, desc, desc_ht });
const SEED = [
  S('lieu', '🏛️', 'Lieu de l’événement', 'Kote evènman an', 'single', 'lieu', true, [90, 'Réserver le lieu et verser l’acompte de la salle', 'Rezève kote a epi peye avans sal la'], [
    I('Lieu fourni par le client (domicile, cour, salle prêtée)', 'Kliyan an bay kote a (lakay, lakou, sal prete)', 'fixed', 0, 'Nous venons installer chez vous ou dans le lieu de votre choix.', 'N ap vin enstale lakay ou oswa kote ou chwazi a.'),
    I('Salle de réception simple', 'Sal resepsyon senp', 'fixed', 25000, 'Salle ventilée, jusqu’à 80 personnes.', 'Sal ak vantilatè, jiska 80 moun.'),
    I('Salle de réception climatisée', 'Sal resepsyon ak èkondisyone', 'fixed', 60000, 'Salle climatisée avec parking, jusqu’à 200 personnes.', 'Sal ak èkondisyone ak pakin, jiska 200 moun.'),
    I('Hôtel ou salle prestige', 'Otèl oswa sal prestij', 'guest', 1500, 'Prix par invité, service de l’établissement inclus.', 'Pri pa envite, sèvis otèl la ladan.'),
    I('Jardin ou espace en plein air', 'Jaden oswa espas deyò', 'fixed', 35000, 'Prévoir une tente en cas de pluie.', 'Prevwa yon tant si lapli tonbe.'),
    I('Plage privée', 'Plaj prive', 'fixed', 50000, 'Accès privatisé pour la journée.', 'Aksè prive pou jounen an.')
  ], 'Où se déroulera votre événement ?', 'Ki kote evènman an ap fèt ?'),
  S('decor', '🎈', 'Décoration', 'Dekorasyon', 'single', 'services', false, [30, 'Valider le thème, les couleurs et la décoration', 'Valide tèm nan, koulè yo ak dekorasyon an'], [], 'Nos formules de décoration, installées et démontées par l’équipe.', 'Fòmil dekorasyon nou yo, ekip la enstale epi demonte yo.'),
  S('materiel', '🪑', 'Mobilier et matériel', 'Mèb ak materyèl', 'multi', 'services', true, [21, 'Réserver chaises, tables et tentes', 'Rezève chèz, tab ak tant'], [], 'Quantités suggérées selon le nombre d’invités : ajustez-les librement.', 'Kantite yo kalkile dapre kantite envite yo : chanje yo jan ou vle.'),
  S('traiteur', '🍽️', 'Traiteur et repas', 'Manje', 'single', 'services', true, [45, 'Choisir le menu et réserver le traiteur', 'Chwazi meni an epi rezève moun k ap fè manje a'], [
    I('Cocktail dînatoire (bouchées salées et sucrées)', 'Kokteyl (ti bouche sale ak sikre)', 'guest', 1200),
    I('Buffet créole simple', 'Bufè kreyòl senp', 'guest', 1500, 'Riz, viande, banane pesée, salade.', 'Diri, vyann, bannann peze, salad.'),
    I('Buffet complet (entrées, plats, desserts)', 'Bufè konplè (antre, plat, desè)', 'guest', 2500),
    I('Service à table — menu 3 services', 'Sèvis sou tab — meni 3 sèvis', 'guest', 3500)
  ], 'Le repas est souvent le premier poste du budget.', 'Manje se souvan pi gwo depans nan bidjè a.'),
  S('boissons', '🥤', 'Boissons', 'Bwason', 'multi', 'services', true, [14, 'Commander les boissons et la glace', 'Kòmande bwason ak glas'], [
    I('Eau et boissons gazeuses', 'Dlo ak kola', 'guest', 300),
    I('Jus naturels', 'Ji natirèl', 'guest', 400),
    I('Bar complet (bière, vin, cocktails)', 'Ba konplè (byè, diven, kokteyl)', 'guest', 1200),
    I('Champagne pour le toast', 'Chanpay pou tòs la', 'guest', 600),
    I('Barman', 'Baman', 'unit', 4000, '1 barman pour 60 invités environ.', '1 baman pou anviwon 60 envite.', 60),
    I('Glace et glacières', 'Glas ak glasyè', 'fixed', 3000)
  ]),
  S('gateau', '🎂', 'Gâteau', 'Gato', 'single', 'services', false, [14, 'Commander le gâteau', 'Kòmande gato a'], [
    I('Gâteau 1 étage (jusqu’à 20 parts)', 'Gato 1 etaj (jiska 20 pòsyon)', 'fixed', 5000),
    I('Gâteau 2 étages (jusqu’à 60 parts)', 'Gato 2 etaj (jiska 60 pòsyon)', 'fixed', 12000),
    I('Pièce montée 3 étages (jusqu’à 150 parts)', 'Gato 3 etaj (jiska 150 pòsyon)', 'fixed', 25000),
    I('Gâteau au nombre d’invités', 'Gato dapre kantite envite', 'guest', 250)
  ]),
  S('desserts', '🧁', 'Desserts et douceurs', 'Desè ak bagay dous', 'multi', 'services', false, [14, 'Commander les desserts', 'Kòmande desè yo'], [
    I('Table de douceurs (candy bar)', 'Tab bagay dous (candy bar)', 'guest', 150),
    I('Cupcakes personnalisés', 'Cupcake pèsonalize', 'unit', 150, '', '', 1),
    I('Fontaine de chocolat', 'Fontèn chokola', 'fixed', 8000)
  ]),
  S('animation', '🎶', 'Musique et animation', 'Mizik ak animasyon', 'multi', 'services', true, [60, 'Réserver le DJ, l’orchestre ou l’animateur', 'Rezève DJ a, djaz la oswa animatè a'], [
    I('DJ', 'DJ', 'hour', 3000, 'Prix par heure de l’événement.', 'Pri pa èdtan evènman an.'),
    I('Maître de cérémonie (MC)', 'Mèt seremoni (MC)', 'fixed', 10000),
    I('Orchestre / groupe live (konpa, racine…)', 'Djaz / gwoup live (konpa, rasin…)', 'fixed', 60000),
    I('Animateur pour enfants', 'Animatè pou timoun', 'fixed', 8000),
    I('Danseurs ou spectacle', 'Dansè oswa espektak', 'fixed', 15000),
    I('Étincelles froides / feux d’artifice', 'Etensèl / fe atifis', 'fixed', 12000)
  ], 'Choisissez aussi la musique dans « Créer une surprise ».', ''),
  S('son', '🔊', 'Son, lumière et électricité', 'Son, limyè ak kouran', 'multi', 'services', true, [21, 'Réserver la sonorisation et la génératrice', 'Rezève sonorizasyon an ak jeneratris la'], [
    I('Sonorisation complète (enceintes, micros, table de mixage)', 'Sonorizasyon konplè (bafle, mikwo, tab miksaj)', 'fixed', 12000),
    I('Éclairage d’ambiance et jeux de lumière', 'Limyè anbyans ak jwèt limyè', 'fixed', 10000),
    I('Écran géant ou projecteur', 'Gwo ekran oswa pwojektè', 'fixed', 15000),
    I('Génératrice avec carburant', 'Jeneratris ak gaz', 'hour', 2500, 'Indispensable en cas de coupure de courant.', 'Enpòtan si kouran an koupe.')
  ]),
  S('photo', '📸', 'Photo et vidéo', 'Foto ak videyo', 'multi', 'services', false, [60, 'Réserver le photographe et le vidéaste', 'Rezève fotograf la ak videyograf la'], [
    I('Photographe', 'Fotograf', 'hour', 4000),
    I('Vidéaste', 'Videyograf', 'hour', 5000),
    I('Prises de vue par drone', 'Foto ak dwòn', 'fixed', 10000),
    I('Photobooth avec impressions', 'Photobooth ak enpresyon', 'fixed', 15000),
    I('Album photo imprimé', 'Albòm foto enprime', 'fixed', 12000),
    I('Diffusion en direct (Magic Live)', 'Emisyon an dirèk (Magic Live)', 'fixed', 8000, 'Pour les proches de la diaspora.', 'Pou fanmi ki lòt bò yo.')
  ]),
  S('invitations', '💌', 'Invitations et papeterie', 'Envitasyon ak papye', 'multi', 'services', false, [45, 'Envoyer les invitations', 'Voye envitasyon yo'], [
    I('Invitations numériques (WhatsApp, courriel)', 'Envitasyon nimerik (WhatsApp, imel)', 'fixed', 3000),
    I('Invitations imprimées', 'Envitasyon enprime', 'guest', 75),
    I('Menus et marque-places', 'Meni ak non sou tab', 'guest', 50),
    I('Panneau de bienvenue et plan de table', 'Pano byenvini ak plan tab', 'fixed', 3500)
  ]),
  S('fleurs', '💐', 'Fleurs', 'Flè', 'multi', 'services', false, [21, 'Commander les fleurs', 'Kòmande flè yo'], [
    I('Bouquet (mariée, honneur ou cadeau)', 'Bouke (marye, onè oswa kado)', 'unit', 6500, '', '', 0),
    I('Centres de table fleuris', 'Sant tab ak flè', 'table', 1500),
    I('Boutonnières et corsages', 'Ti flè pou kostim ak wòb', 'unit', 500),
    I('Pétales et décoration florale de l’allée', 'Petal ak flè nan ale a', 'fixed', 3000)
  ]),
  S('beaute', '💄', 'Beauté et tenue', 'Bote ak rad', 'multi', 'services', false, [30, 'Réserver maquillage, coiffure et tenues', 'Rezève makiyaj, kwafi ak rad'], [
    I('Maquillage', 'Makiyaj', 'unit', 3500),
    I('Coiffure', 'Kwafi', 'unit', 3000),
    I('Location de tenue ou de costume', 'Lwaye rad oswa kostim', 'unit', 8000)
  ]),
  S('transport', '🚗', 'Transport et logistique', 'Transpò ak lojistik', 'multi', 'services', false, [21, 'Réserver les véhicules', 'Rezève machin yo'], [
    I('Voiture décorée avec chauffeur', 'Machin dekore ak chofè', 'fixed', 15000),
    I('Navette pour les invités (minibus)', 'Navèt pou envite yo (minibis)', 'unit', 12000, '1 minibus pour 25 invités environ.', '1 minibis pou anviwon 25 envite.', 25),
    I('Livraison, montage et démontage du matériel', 'Livrezon, monte ak demonte materyèl', 'fixed', 5000)
  ]),
  S('personnel', '🧑‍🍳', 'Personnel et sécurité', 'Pèsonèl ak sekirite', 'multi', 'services', false, [14, 'Confirmer le personnel et le plan de sécurité', 'Konfime pèsonèl la ak plan sekirite a'], [
    I('Serveurs', 'Sèvè', 'unit', 2500, '1 serveur pour 15 invités environ.', '1 sèvè pou anviwon 15 envite.', 15),
    I('Hôtesses d’accueil', 'Otès akèy', 'unit', 2500, '', '', 50),
    I('Agents de sécurité', 'Ajan sekirite', 'unit', 3000, '1 agent pour 50 invités environ.', '1 ajan pou anviwon 50 envite.', 50),
    I('Équipe de nettoyage', 'Ekip netwayaj', 'fixed', 6000)
  ]),
  S('souvenirs', '🎁', 'Souvenirs pour les invités', 'Souvni pou envite yo', 'single', 'services', false, [21, 'Commander les souvenirs', 'Kòmande souvni yo'], [
    I('Petits souvenirs', 'Ti souvni', 'guest', 150),
    I('Souvenirs personnalisés (nom, date)', 'Souvni pèsonalize (non, dat)', 'guest', 350),
    I('Coffrets cadeaux premium', 'Bwat kado premium', 'guest', 900)
  ]),
  S('coordination', '📋', 'Organisation et coordination', 'Òganizasyon ak kowòdinasyon', 'single', 'services', false, [90, 'Premier rendez-vous avec votre organisateur Magic Moments', 'Premye randevou ak òganizatè Magic Moments ou a'], [
    I('Coordination le jour J', 'Kowòdinasyon jou a', 'fixed', 15000, 'Un coordinateur gère le déroulé et les prestataires.', 'Yon kowòdonatè jere pwogram nan ak tout moun k ap travay yo.'),
    I('Accompagnement partiel (3 rendez-vous + jour J)', 'Akonpayman pasyèl (3 randevou + jou a)', 'pct', 6),
    I('Organisation complète, de l’idée au jour J', 'Òganizasyon konplè, depi lide a rive jou a', 'pct', 10, 'Nous gérons tout : prestataires, planning, budget et jour J.', 'Nou jere tout bagay : moun k ap travay, kalandriye, bidjè ak jou a.')
  ], 'Laissez-nous porter l’organisation à votre place.', 'Kite nou pran òganizasyon an nan men nou.')
];

export function migrate(db, id, now) {
  if (!db.plannerSections) db.plannerSections = SEED.map((s, i) => ({ id: id(), ...s, active: true, order: i, items: s.items.map((x, j) => ({ id: id(), ...x, active: true, order: j })), created_at: now() }));
  db.settings.planner ??= { enabled: true, min_days: 7, reserve_pct: 10 };
}

const hday = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Port-au-Prince' }).format(d);
const suggest = n => { n = (n || '').toLowerCase(); return /chaise/.test(n) ? 1 : /table/.test(n) ? TABLE_SIZE : /tente/.test(n) ? 20 : 0; };

// Rubriques publiques : la décoration reprend les formules, le matériel celui de la location.
export function sections(db) {
  const list = db.plannerSections.filter(s => s.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return list.map(s => {
    let items = (s.items || []).filter(x => x.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(x => ({ id: x.id, name: x.name, name_ht: x.name_ht, unit: x.unit, price: x.price, desc: x.desc, desc_ht: x.desc_ht, per_guests: x.per_guests || 0, photo: x.photo || '' }));
    if (s.key === 'decor' && db.settings.decor?.enabled !== false) items = [...(db.decorFormulas || []).filter(f => f.active !== false).map(f => ({ id: 'df:' + f.id, name: f.name, name_ht: f.name_ht, unit: 'fixed', price: f.price_htg, desc: [f.guests, (f.includes || []).slice(0, 4).join(', ')].filter(Boolean).join(' — '), desc_ht: [f.guests, (f.includes_ht || []).slice(0, 4).join(', ')].filter(Boolean).join(' — '), per_guests: 0, photo: f.photo || f.photos?.[0] || '' })), ...items];
    if (s.key === 'materiel') items = [...(db.equipment || []).filter(e => e.active !== false && !e.needs_price).map(e => ({ id: 'eq:' + e.id, name: e.name, name_ht: e.name_ht, unit: 'unit', price: e.daily_price_htg, desc: e.description || '', desc_ht: e.description_ht || '', per_guests: suggest(e.name), photo: e.photo || '', stock: e.stock })), ...items];
    return { id: s.id, key: s.key, icon: s.icon, name: s.name, name_ht: s.name_ht, desc: s.desc, desc_ht: s.desc_ht, mode: s.mode, step: s.step, essential: !!s.essential, task_days: s.task_days, task: s.task, task_ht: s.task_ht, items };
  }).filter(s => s.items.length);
}

// Montant d'une ligne (hors pourcentage).
export function lineAmount(x, q, c) {
  if (x.unit === 'guest') return x.price * c.guests;
  if (x.unit === 'hour') return x.price * c.hours;
  if (x.unit === 'table') return x.price * Math.ceil(c.guests / TABLE_SIZE);
  if (x.unit === 'unit') return x.price * q * (String(x.id).startsWith('eq:') ? c.days : 1);
  return x.price;
}

export function routes(ctx, { m, p, b, u, req, json }, hooks) {
  const { db } = ctx, ST = db.settings.planner;
  if (m === 'GET' && p === '/api/planner') return json({ settings: { enabled: ST.enabled, min_days: ST.min_days, reserve_pct: ST.reserve_pct, first_date: hday(new Date(Date.now() + ST.min_days * 864e5)), table_size: TABLE_SIZE },
    event_types: EVENT_TYPES.map(n => ({ name: n, name_ht: EVENT_TYPES_HT[n] })), styles: STYLES.map(n => ({ name: n, name_ht: STYLES_HT[n] })), sections: ST.enabled ? sections(db) : [] }), true;

  if (m === 'POST' && p === '/api/planner/request') {
    ctx.throttle(req);
    if (!ST.enabled) ctx.err(409, 'Le planificateur n’est pas disponible pour le moment.');
    if (!EVENT_TYPES.includes(b.event_type)) ctx.err(400, 'Choisissez le type d’événement');
    const guests = Number(b.guests), hours = Number(b.hours), days = Math.max(1, Math.ceil(hours / 24));
    if (!Number.isInteger(guests) || guests < 1 || guests > 5000) ctx.err(400, 'Nombre d’invités invalide');
    if (!Number.isInteger(hours) || hours < 1 || hours > 72) ctx.err(400, 'Durée invalide');
    const first = hday(new Date(Date.now() + ST.min_days * 864e5));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || b.date < first || b.date > hday(new Date(Date.now() + 1095 * 864e5))) ctx.err(400, `Choisissez une date à partir du ${first.split('-').reverse().join('/')} (préparation de ${ST.min_days} jours minimum).`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || '')) ctx.err(400, 'Indiquez l’heure de début');
    const tel = v => /^\+?[0-9 ()-]{7,25}$/.test(v || '') && String(v).replace(/\D/g, '').length >= 8;
    if (!ctx.str(b.name || '', 2, 120) || !tel(b.phone) || !/^\S+@\S+\.\S+$/.test(b.email || '') || b.email.length > 200) ctx.err(400, 'Indiquez votre nom, votre téléphone et votre courriel.');
    if (!ctx.str(b.city || '', 2, 120) || !ctx.str(b.address ?? '', 0, 500)) ctx.err(400, 'Indiquez la ville de l’événement.');
    for (const [k, mx] of [['title', 140], ['style', 60], ['colors', 200], ['notes', 2000], ['inspiration', 1000]]) if (!ctx.str(b[k] ?? '', 0, mx)) ctx.err(400, 'Texte trop long');
    const target = b.target_budget ? Number(b.target_budget) : 0; if (!Number.isInteger(target) || target < 0 || target > 1e9) ctx.err(400, 'Budget visé invalide');
    const secs = sections(db), c = { guests, hours, days }, lines = [], seen = new Set();
    for (const l of (Array.isArray(b.selections) ? b.selections.slice(0, 120) : [])) {
      const s = secs.find(x => x.items.some(i => i.id === l?.item_id)), x = s?.items.find(i => i.id === l.item_id);
      if (!x) ctx.err(409, 'Un élément n’est plus disponible. Actualisez la page.');
      if (seen.has(x.id) || (s.mode === 'single' && lines.some(y => y.section_id === s.id))) ctx.err(400, 'Sélection invalide');
      const q = x.unit === 'unit' ? Number(l.quantity) : 1; if (!Number.isInteger(q) || q < 1 || q > 5000) ctx.err(400, 'Quantité invalide');
      if (x.stock !== undefined && q > x.stock) ctx.err(409, `${x.name} : ${x.stock} disponible(s) seulement.`);
      seen.add(x.id); lines.push({ section_id: s.id, section: s.name, section_ht: s.name_ht, item: x, quantity: q });
    }
    if (!lines.length) ctx.err(400, 'Choisissez au moins un élément pour votre événement.');
    const flat = lines.filter(l => l.item.unit !== 'pct').map(l => ({ ...l, price: lineAmount(l.item, l.quantity, c) }));
    const base = flat.reduce((a, l) => a + l.price, 0);
    const pct = lines.filter(l => l.item.unit === 'pct').map(l => ({ ...l, price: Math.round(base * l.item.price / 100) }));
    const all = [...flat, ...pct], total = all.reduce((a, l) => a + l.price, 0);
    if (total < 1) ctx.err(400, 'Ajoutez au moins une prestation payante à votre plan.');
    const detail = (l, ht) => { const x = l.item, u = x.unit; return u === 'guest' ? `${guests} ${ht ? 'envite' : 'invités'} × ${x.price}` : u === 'hour' ? `${hours} h × ${x.price}` : u === 'table' ? `${Math.ceil(guests / TABLE_SIZE)} ${ht ? 'tab' : 'tables'} × ${x.price}` : u === 'unit' ? `${l.quantity} × ${x.price}${String(x.id).startsWith('eq:') && days > 1 ? ` × ${days} ${ht ? 'jou' : 'j'}` : ''}` : u === 'pct' ? `${x.price} %` : ''; };
    const title = (b.title || '').trim(), kind = b.event_type;
    const o = { id: ctx.id(), user_id: u && u.role !== 'admin' ? u.id : null, guest: !u, planner: true, lang: b.lang === 'ht' ? 'ht' : 'fr', pay_token: randomBytes(16).toString('hex'),
      package_id: 'planner', package_name: 'Événement — ' + (title || kind), package_name_ht: 'Evènman — ' + (title || EVENT_TYPES_HT[kind] || kind), occasion: kind, recipient: b.name.trim(), message: '',
      city: b.city.trim(), address: (b.address || '').trim() || b.city.trim(), event_at: new Date(`${b.date}T${b.time}:00-05:00`).toISOString(), quantity: 1, unit_price_htg: total, total_htg: total,
      options: all.map(l => ({ plan_item: l.item.id, section: l.section, name: `${l.section} — ${l.item.name}${detail(l) ? ` (${detail(l)})` : ''}`, name_ht: `${l.section_ht || l.section} — ${l.item.name_ht || l.item.name}${detail(l, 1) ? ` (${detail(l, 1)})` : ''}`, price: l.price, quantity: 1 })),
      plan_details: { event_type: kind, title, style: (b.style || '').trim(), colors: (b.colors || '').trim(), guests, hours, time: b.time, target_budget: target, reserve_pct: ST.reserve_pct, reserve: Math.round(total * ST.reserve_pct / 100), inspiration: (b.inspiration || '').trim(), notes: (b.notes || '').trim(),
        by_section: Object.entries(all.reduce((a, l) => (a[l.section] = (a[l.section] || 0) + l.price, a), {})).map(([name, amount]) => ({ name, amount })) },
      personalization: { theme: (b.style || '').trim(), colors: (b.colors || '').trim(), notes: (b.notes || '').trim() },
      contact: { sender_name: b.name.trim(), sender_phone: b.phone.trim(), sender_email: b.email.trim().toLowerCase(), recipient_phone: '', department: b.city.trim() },
      live_requested: all.some(l => /Magic Live/.test(l.item.name)), status: 'pending', payment_status: 'unpaid', live_url: null, created_at: ctx.now() };
    ctx.commit(() => { db.orders.push(o); hooks.created(o); });
    return json(o, 201), true;
  }

  if (!p.startsWith('/api/admin/planner')) return false;
  if (!u || u.role !== 'admin') ctx.err(403, 'Accès refusé');
  if (m === 'GET' && p === '/api/admin/planner') return json({ settings: ST, units: UNITS, sections: db.plannerSections.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), decor_count: (db.decorFormulas || []).filter(f => f.active !== false).length, equipment_count: (db.equipment || []).filter(e => e.active !== false).length }), true;
  if (m === 'POST' && p === '/api/admin/planner/settings') {
    const d = Number(b.min_days), r = Number(b.reserve_pct); if (!Number.isInteger(d) || d < 0 || d > 180 || !Number.isInteger(r) || r < 0 || r > 50) ctx.err(400, 'Réglages invalides');
    ctx.commit(() => { db.settings.planner = { enabled: !!b.enabled, min_days: d, reserve_pct: r }; }); return json(db.settings.planner), true;
  }
  if (m === 'POST' && p === '/api/admin/planner/sections') {
    const old = b.id ? ctx.find(db.plannerSections, b.id) : null;
    if (!ctx.str(b.name || '', 2, 120) || !ctx.str(b.name_ht ?? '', 0, 120) || !ctx.str(b.icon ?? '', 0, 8) || !ctx.str(b.desc ?? '', 0, 400) || !ctx.str(b.desc_ht ?? '', 0, 400) || !ctx.str(b.task ?? '', 0, 200) || !ctx.str(b.task_ht ?? '', 0, 200) || !['single', 'multi'].includes(b.mode)) ctx.err(400, 'Nom et type de choix valides requis');
    const td = Number(b.task_days); if (!Number.isInteger(td) || td < 0 || td > 365) ctx.err(400, 'Délai de la tâche invalide');
    const x = { id: old?.id || ctx.id(), key: old?.key || 'custom', icon: (b.icon || '✨').trim(), name: b.name.trim(), name_ht: (b.name_ht || '').trim(), desc: (b.desc || '').trim(), desc_ht: (b.desc_ht || '').trim(), mode: b.mode, step: old?.step || 'services', essential: !!b.essential, task_days: td, task: (b.task || '').trim(), task_ht: (b.task_ht || '').trim(), active: b.active !== false, order: Number.isInteger(b.order) ? b.order : old?.order ?? db.plannerSections.length, items: old?.items || [], created_at: old?.created_at || ctx.now() };
    ctx.commit(() => { if (old) Object.assign(old, x); else db.plannerSections.push(x); }); return json(x), true;
  }
  if (m === 'POST' && p === '/api/admin/planner/items') {
    const s = ctx.find(db.plannerSections, String(b.section_id || '')), old = b.id ? s.items.find(x => x.id === b.id) : null;
    if (!ctx.str(b.name || '', 2, 140) || !ctx.str(b.name_ht ?? '', 0, 140) || !ctx.str(b.desc ?? '', 0, 300) || !ctx.str(b.desc_ht ?? '', 0, 300) || !UNITS[b.unit]) ctx.err(400, 'Nom et unité valides requis');
    if (!Number.isInteger(b.price) || b.price < 0 || b.price > (b.unit === 'pct' ? 100 : 1e8)) ctx.err(400, b.unit === 'pct' ? 'Pourcentage entre 0 et 100' : 'Prix invalide');
    const pg = Number(b.per_guests || 0); if (!Number.isInteger(pg) || pg < 0 || pg > 1000) ctx.err(400, 'Suggestion invalide');
    if (b.photo && !ctx.isImage(b.photo)) ctx.err(400, 'Photo introuvable');
    const x = { id: old?.id || ctx.id(), name: b.name.trim(), name_ht: (b.name_ht || '').trim(), unit: b.unit, price: b.price, desc: (b.desc || '').trim(), desc_ht: (b.desc_ht || '').trim(), per_guests: b.unit === 'unit' ? pg : 0, photo: b.photo || '', active: b.active !== false, order: old?.order ?? s.items.length };
    ctx.commit(() => { if (old) Object.assign(old, x); else s.items.push(x); }); return json(x), true;
  }
  if (m === 'POST' && p === '/api/admin/planner/remove') {
    if (b.kind === 'item') { const s = ctx.find(db.plannerSections, String(b.section_id || '')); ctx.commit(() => { s.items = s.items.filter(x => x.id !== b.id); }); }
    else { const s = ctx.find(db.plannerSections, String(b.id || '')); if (['decor', 'materiel'].includes(s.key)) ctx.err(409, 'Cette rubrique est reliée au catalogue : masquez-la plutôt.'); ctx.commit(() => { db.plannerSections = db.plannerSections.filter(x => x.id !== s.id); }); }
    return json({ ok: true }), true;
  }
  if (m === 'POST' && p === '/api/admin/planner/move') {
    const list = db.plannerSections.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), i = list.findIndex(x => x.id === b.id), j = i + (b.dir < 0 ? -1 : 1);
    if (i < 0) ctx.err(404, 'Rubrique introuvable'); if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; ctx.commit(() => list.forEach((x, k) => { x.order = k; })); }
    return json({ ok: true }), true;
  }
  return false;
}
