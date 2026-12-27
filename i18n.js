'use strict';
const TEXTS = {
  lt: {
    tabCharts: 'Grafikai', tabAdd: 'Įvesti', tabPhotos: 'Nuotraukos', tabTeam: 'Komanda', tabSettings: 'Nustatymai',
    tagline: 'Ūgis, svoris ir pilvo apimtis – vienoje vietoje.', signInHint: 'Prisijunkite su Google paskyra, kuriai suteikta prieiga.',
    loading: 'Kraunama…', saving: 'Saugoma…', retry: 'Bandyti dar kartą',
    weight: 'Svoris', height: 'Ūgis', waist: 'Pilvo apimtis', weightUnit: 'kg', heightUnit: 'cm', waistUnit: 'cm',
    m3: '3 mėn.', y1: '1 metai', all: 'Visi', measure: 'Matas', period: 'Laikotarpis', people: 'Žmonės',
    fromStart: 'Pokytis nuo pradžios', history: 'Įrašai', noData: 'Šiam pasirinkimui duomenų nėra.',
    chartHelp: 'Grafikas. Rodyklėmis kairėn ir dešinėn pereikite per datas.',
    date: 'Data', person: 'Žmogus', save: 'Išsaugoti', cancel: 'Atšaukti', edit: 'Keisti', del: 'Ištrinti', actions: 'Veiksmai',
    addTitle: 'Naujas matavimas', editTitle: 'Keisti matavimą', addHint: 'Užpildykite bent vieną lauką.', last: 'paskutinis',
    viewerOnly: 'Jūs galite tik žiūrėti duomenis.', saved: 'Išsaugota', deleted: 'Ištrinta',
    confirmDelete: 'Ištrinti šį įrašą? Atkurti nebus galima.', confirmDeletePhoto: 'Ištrinti šią nuotrauką?',
    penguins: 'Įdomu: {name} – tai maždaug {n} imperatoriškojo pingvino ūgio.',
    addPhoto: 'Pridėti nuotrauką', chooseFile: 'Nuotrauka', caption: 'Aprašymas (nebūtina)', noPhotos: 'Nuotraukų dar nėra.',
    album: 'Bendras albumas', albumEmpty: 'Čia bus nuotraukos, kurias mato visi pakviesti žmonės.', toAlbum: 'Į bendrą albumą (matys visi pakviesti žmonės)', toAlbumButton: 'Rodyti visiems', fromAlbum: 'Išimti iš bendro albumo',
    compare: 'Prieš ir po', before: 'Prieš', after: 'Po', slider: 'Palyginimo riba', timelapse: 'Kelionė laiku', play: 'Leisti', pause: 'Pristabdyti', frame: 'Kadras', allPhotos: 'Asmeninės nuotraukos', open: 'Atidaryti nuotrauką', close: 'Uždaryti',
    teamTitle: 'Kelionė iš Vilniaus į Nidą', teamHint: 'Kiekvieno žmogaus bent vienas matavimas per savaitę visus paveda {km} km pirmyn.',
    teamDone: 'Nuvažiuota: {km} km', teamNext: 'Iki stotelės „{stop}“ liko {km} km', teamLap: 'Kelionė Nr. {n}',
    streaks: 'Savaitės iš eilės', best: 'geriausia serija', badges: 'Ženkleliai', newBadge: 'Naujas ženklelis',
    b_first: 'Pirmas žingsnis', b_first_d: 'Pirmas matavimas', b_full: 'Pilnas komplektas', b_full_d: 'Visi trys matai vieną dieną',
    b_ten: 'Dešimtukas', b_ten_d: '10 matavimų', b_fifty: 'Metraštininkas', b_fifty_d: '50 matavimų',
    b_s4: 'Įsibėgėjimas', b_s4_d: '4 savaitės iš eilės', b_s12: 'Geležinis įprotis', b_s12_d: '12 savaičių iš eilės',
    b_photo: 'Šypsena!', b_photo_d: 'Pirma nuotrauka', b_photo10: 'Fotografas', b_photo10_d: '10 nuotraukų',
    b_year: 'Metai kartu', b_year_d: 'Metai nuo pirmo matavimo',
    sharing: 'Kas mato mano duomenis', shareData: 'Rodyti mano matavimus kitiems nariams', sharePhotos: 'Rodyti mano nuotraukas kitiems nariams',
    adminSees: 'Programėlės savininkas visada mato visus duomenis, nes jie saugomi jo „Google“ skaičiuoklėje ir Diske.',
    privacy: 'Privatumo politika', language: 'Kalba', signOut: 'Atsijungti', signedInAs: 'Prisijungta kaip {name}',
    manage: 'Žmonės ir prieiga', name: 'Vardas', email: 'Google el. paštas', emailHint: 'Jei žmogus neturi Google paskyros (pvz., vaikas), įrašykite bet kokį trumpinį – duomenis vesite jūs.',
    role: 'Teisės', admin: 'Administratorius', member: 'Veda savo duomenis', viewer: 'Tik žiūri', addPerson: 'Pridėti žmogų', remove: 'Pašalinti',
    confirmRemove: 'Pašalinti {name} prieigą? Duomenys liks skaičiuoklėje.',
    e_auth: 'Prisijungimas nebegalioja. Prisijunkite iš naujo.', e_not_invited: 'Ši Google paskyra neturi prieigos. Paprašykite savininko ją pridėti.',
    e_not_configured: 'Programėlė dar nesukonfigūruota. Žr. README.', e_forbidden: 'Tam neturite teisių.', e_busy: 'Šiuo metu saugo kitas žmogus. Bandykite dar kartą.',
    e_network: 'Nepavyko susisiekti su serveriu. Patikrinkite interneto ryšį.', e_server: 'Įvyko klaida serveryje. Bandykite dar kartą.', e_bad_request: 'Patikrinkite įvestus duomenis.',
    e_bad_weight: 'Svoris turi būti nuo 1 iki 400 kg.', e_bad_height: 'Ūgis turi būti nuo 30 iki 250 cm.', e_bad_waist: 'Pilvo apimtis turi būti nuo 20 iki 250 cm.',
    e_bad_date: 'Patikrinkite datą: ji negali būti ateityje.', e_empty: 'Užpildykite bent vieną lauką.', e_not_found: 'Įrašas nerastas. Atnaujinkite puslapį.',
    e_duplicate: 'Toks įrašas jau yra.', e_own_access: 'Savo administratoriaus teisių atimti negalima.', e_bad_photo: 'Šios nuotraukos nepavyko nuskaityti. Bandykite JPG arba PNG.'
  },
  en: {
    tabCharts: 'Graphs', tabAdd: 'Add', tabPhotos: 'Photos', tabTeam: 'Team', tabSettings: 'Settings',
    tagline: 'Height, weight and waist in one place.', signInHint: 'Sign in with a Google account that has been given access.',
    loading: 'Loading…', saving: 'Saving…', retry: 'Try again',
    weight: 'Weight', height: 'Height', waist: 'Waist', weightUnit: 'kg', heightUnit: 'cm', waistUnit: 'cm',
    m3: '3 months', y1: '1 year', all: 'All', measure: 'Measure', period: 'Period', people: 'People',
    fromStart: 'Change since start', history: 'Entries', noData: 'No data for this selection.',
    chartHelp: 'Graph. Use the left and right arrow keys to move through the dates.',
    date: 'Date', person: 'Person', save: 'Save', cancel: 'Cancel', edit: 'Edit', del: 'Delete', actions: 'Actions',
    addTitle: 'New measurement', editTitle: 'Edit measurement', addHint: 'Fill in at least one field.', last: 'last',
    viewerOnly: 'You can view data but not add it.', saved: 'Saved', deleted: 'Deleted',
    confirmDelete: 'Delete this entry? This cannot be undone.', confirmDeletePhoto: 'Delete this photo?',
    penguins: 'Fun fact: {name} is about {n} emperor penguins tall.',
    addPhoto: 'Add a photo', chooseFile: 'Photo', caption: 'Caption (optional)', noPhotos: 'No photos yet.',
    album: 'Shared album', albumEmpty: 'Photos that everyone invited can see will appear here.', toAlbum: 'Put in the shared album (everyone invited will see it)', toAlbumButton: 'Show to everyone', fromAlbum: 'Take out of the shared album',
    compare: 'Before and after', before: 'Before', after: 'After', slider: 'Comparison position', timelapse: 'Time-lapse', play: 'Play', pause: 'Pause', frame: 'Frame', allPhotos: 'Personal photos', open: 'Open photo', close: 'Close',
    teamTitle: 'Journey from Vilnius to Nida', teamHint: 'Each person who measures at least once in a week moves everyone {km} km forward.',
    teamDone: 'Travelled: {km} km', teamNext: '{km} km to go until {stop}', teamLap: 'Journey no. {n}',
    streaks: 'Weeks in a row', best: 'best streak', badges: 'Badges', newBadge: 'New badge',
    b_first: 'First step', b_first_d: 'First measurement', b_full: 'Full set', b_full_d: 'All three measures in one day',
    b_ten: 'Perfect ten', b_ten_d: '10 measurements', b_fifty: 'Chronicler', b_fifty_d: '50 measurements',
    b_s4: 'Warming up', b_s4_d: '4 weeks in a row', b_s12: 'Iron habit', b_s12_d: '12 weeks in a row',
    b_photo: 'Say cheese!', b_photo_d: 'First photo', b_photo10: 'Photographer', b_photo10_d: '10 photos',
    b_year: 'One year in', b_year_d: 'A year since the first measurement',
    sharing: 'Who can see my data', shareData: 'Show my measurements to other members', sharePhotos: 'Show my photos to other members',
    adminSees: 'The owner of the app always sees all data, because it is stored in their Google spreadsheet and Drive.',
    privacy: 'Privacy policy', language: 'Language', signOut: 'Sign out', signedInAs: 'Signed in as {name}',
    manage: 'People and access', name: 'Name', email: 'Google email', emailHint: 'If someone has no Google account (a child, for example), enter any short nickname. You enter their data.',
    role: 'Permission', admin: 'Administrator', member: 'Enters own data', viewer: 'View only', addPerson: 'Add person', remove: 'Remove',
    confirmRemove: 'Remove access for {name}? Their data stays in the spreadsheet.',
    e_auth: 'Your sign-in has expired. Please sign in again.', e_not_invited: 'This Google account has no access. Ask the owner to add it.',
    e_not_configured: 'The app is not configured yet. See the README.', e_forbidden: 'You are not allowed to do that.', e_busy: 'Someone else is saving right now. Try again.',
    e_network: 'Could not reach the server. Check your internet connection.', e_server: 'Something went wrong on the server. Try again.', e_bad_request: 'Check what you entered.',
    e_bad_weight: 'Weight must be between 1 and 400 kg.', e_bad_height: 'Height must be between 30 and 250 cm.', e_bad_waist: 'Waist must be between 20 and 250 cm.',
    e_bad_date: 'Check the date: it cannot be in the future.', e_empty: 'Fill in at least one field.', e_not_found: 'Entry not found. Reload the page.',
    e_duplicate: 'That entry already exists.', e_own_access: 'You cannot remove your own administrator access.', e_bad_photo: 'This photo could not be read. Try a JPG or PNG.'
  }
};
let lang = localStorage.getItem('lang') || (navigator.language.startsWith('en') ? 'en' : 'lt');
function t(key, vars = {}) {
  return (TEXTS[lang][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}
function fmt(n, digits = 1) {
  return n.toLocaleString(lang, { maximumFractionDigits: digits });
}
function fmtSigned(n) {
  return n.toLocaleString(lang, { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
}
function fmtDate(iso, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString(lang, { ...options, timeZone: 'UTC' });
}
