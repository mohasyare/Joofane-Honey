// World countries (ISO 3166-1 alpha-2) with dialing codes, plus real regions for key markets.
// Country names come from the browser's built-in Intl.DisplayNames, so they are always correct.
const CODES = `AF93 AX358 AL355 DZ213 AS1 AD376 AO244 AI1 AG1 AR54 AM374 AW297 AU61 AT43 AZ994 BS1 BH973 BD880 BB1 BY375 BE32 BZ501 BJ229 BM1 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 CV238 KH855 CM237 CA1 KY1 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1 DO1 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FK500 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1 GP590 GU1 GT502 GG44 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IM44 IL972 IT39 JM1 JP81 JE44 JO962 KZ7 KE254 KI686 XK383 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 YT262 MX52 FM691 MD373 MC377 MN976 ME382 MS1 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 NU683 KP850 MK389 MP1 NO47 OM968 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1 QA974 RE262 RO40 RU7 RW250 KN1 LC1 VC1 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SX1 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1 TN216 TR90 TM993 TC1 TV688 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 VG1 VI1 YE967 ZM260 ZW263`
  .split(' ').map(s => ({ code: s.slice(0, 2), dial: '+' + s.slice(2) }));

let names;
try { names = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { names = { of: c => c }; }

export const flag = (cc) => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '🌍';
export const COUNTRIES = CODES.map(c => ({ ...c, name: names.of(c.code) || c.code })).sort((a, b) => a.name.localeCompare(b.name));
export const countryName = (cc) => (COUNTRIES.find(c => c.code === cc) || {}).name || cc || '';
export const dialCode = (cc) => (COUNTRIES.find(c => c.code === cc) || {}).dial || '';

const R = (s) => s.split('|');
export const REGIONS = {
  SO: R('Banadir|Awdal|Bakool|Bari|Bay|Galgaduud|Gedo|Hiiraan|Lower Juba|Lower Shabelle|Middle Juba|Middle Shabelle|Mudug|Nugaal|Sanaag|Sool|Togdheer|Woqooyi Galbeed'),
  DJ: R('Djibouti|Ali Sabieh|Arta|Dikhil|Obock|Tadjourah'),
  ET: R('Addis Ababa|Afar|Amhara|Benishangul-Gumuz|Central Ethiopia|Dire Dawa|Gambela|Harari|Oromia|Sidama|Somali|South Ethiopia|South West Ethiopia|Tigray'),
  KE: R('Baringo|Bomet|Bungoma|Busia|Elgeyo-Marakwet|Embu|Garissa|Homa Bay|Isiolo|Kajiado|Kakamega|Kericho|Kiambu|Kilifi|Kirinyaga|Kisii|Kisumu|Kitui|Kwale|Laikipia|Lamu|Machakos|Makueni|Mandera|Marsabit|Meru|Migori|Mombasa|Murang\'a|Nairobi|Nakuru|Nandi|Narok|Nyamira|Nyandarua|Nyeri|Samburu|Siaya|Taita-Taveta|Tana River|Tharaka-Nithi|Trans-Nzoia|Turkana|Uasin Gishu|Vihiga|Wajir|West Pokot'),
  UG: R('Central|Eastern|Northern|Western|Kampala'),
  TZ: R('Arusha|Dar es Salaam|Dodoma|Geita|Iringa|Kagera|Katavi|Kigoma|Kilimanjaro|Lindi|Manyara|Mara|Mbeya|Morogoro|Mtwara|Mwanza|Njombe|Pemba North|Pemba South|Pwani|Rukwa|Ruvuma|Shinyanga|Simiyu|Singida|Songwe|Tabora|Tanga|Zanzibar North|Zanzibar South|Zanzibar Urban/West'),
  RW: R('Kigali|Eastern|Northern|Southern|Western'),
  SD: R('Khartoum|Al Jazirah|Blue Nile|Gedaref|Kassala|North Darfur|North Kordofan|Northern|Red Sea|River Nile|Sennar|South Darfur|South Kordofan|West Darfur|White Nile|Central Darfur|East Darfur|West Kordofan'),
  EG: R('Cairo|Alexandria|Giza|Aswan|Asyut|Beheira|Beni Suef|Dakahlia|Damietta|Faiyum|Gharbia|Ismailia|Kafr el-Sheikh|Luxor|Matrouh|Minya|Monufia|New Valley|North Sinai|Port Said|Qalyubia|Qena|Red Sea|Sharqia|Sohag|South Sinai|Suez'),
  NG: R('Abia|Abuja FCT|Adamawa|Akwa Ibom|Anambra|Bauchi|Bayelsa|Benue|Borno|Cross River|Delta|Ebonyi|Edo|Ekiti|Enugu|Gombe|Imo|Jigawa|Kaduna|Kano|Katsina|Kebbi|Kogi|Kwara|Lagos|Nasarawa|Niger|Ogun|Ondo|Osun|Oyo|Plateau|Rivers|Sokoto|Taraba|Yobe|Zamfara'),
  GH: R('Greater Accra|Ashanti|Bono|Bono East|Ahafo|Central|Eastern|Northern|North East|Oti|Savannah|Upper East|Upper West|Volta|Western|Western North'),
  ZA: R('Eastern Cape|Free State|Gauteng|KwaZulu-Natal|Limpopo|Mpumalanga|North West|Northern Cape|Western Cape'),
  AE: R('Abu Dhabi|Dubai|Sharjah|Ajman|Umm Al Quwain|Ras Al Khaimah|Fujairah'),
  SA: R('Riyadh|Makkah|Madinah|Eastern Province|Asir|Tabuk|Hail|Northern Borders|Jazan|Najran|Al Bahah|Al Jawf|Al-Qassim'),
  QA: R('Doha|Al Rayyan|Al Wakrah|Al Khor|Al Shamal|Umm Salal|Al Daayen|Al Shahaniya'),
  OM: R('Muscat|Dhofar|Musandam|Al Buraimi|Ad Dakhiliyah|Al Batinah North|Al Batinah South|Ash Sharqiyah North|Ash Sharqiyah South|Ad Dhahirah|Al Wusta'),
  KW: R('Al Asimah|Hawalli|Farwaniya|Mubarak Al-Kabeer|Ahmadi|Jahra'),
  YE: R('Sana\'a|Aden|Taiz|Hadramaut|Al Hudaydah|Ibb|Marib|Al Mahrah|Shabwah|Lahij|Abyan|Dhamar'),
  TR: R('Istanbul|Ankara|Izmir|Bursa|Antalya|Adana|Konya|Gaziantep|Kocaeli|Mersin|Kayseri|Eskisehir|Trabzon|Samsun|Other'),
  GB: R('England|Scotland|Wales|Northern Ireland'),
  US: R('Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'),
  CA: R('Alberta|British Columbia|Manitoba|New Brunswick|Newfoundland and Labrador|Nova Scotia|Ontario|Prince Edward Island|Quebec|Saskatchewan|Northwest Territories|Nunavut|Yukon'),
  SE: R('Stockholm|Västra Götaland|Skåne|Uppsala|Östergötland|Jönköping|Halland|Örebro|Västmanland|Dalarna|Gävleborg|Värmland|Södermanland|Västernorrland|Norrbotten|Västerbotten|Kalmar|Kronoberg|Blekinge|Jämtland|Gotland'),
  NO: R('Oslo|Viken|Innlandet|Vestfold og Telemark|Agder|Rogaland|Vestland|Møre og Romsdal|Trøndelag|Nordland|Troms og Finnmark'),
  FI: R('Uusimaa|Pirkanmaa|Southwest Finland|North Ostrobothnia|Central Finland|Other'),
  DK: R('Capital Region|Zealand|Southern Denmark|Central Jutland|North Jutland'),
  NL: R('Drenthe|Flevoland|Friesland|Gelderland|Groningen|Limburg|North Brabant|North Holland|Overijssel|South Holland|Utrecht|Zeeland'),
  DE: R('Baden-Württemberg|Bavaria|Berlin|Brandenburg|Bremen|Hamburg|Hesse|Lower Saxony|Mecklenburg-Vorpommern|North Rhine-Westphalia|Rhineland-Palatinate|Saarland|Saxony|Saxony-Anhalt|Schleswig-Holstein|Thuringia'),
  FR: R('Île-de-France|Auvergne-Rhône-Alpes|Bourgogne-Franche-Comté|Bretagne|Centre-Val de Loire|Corse|Grand Est|Hauts-de-France|Normandie|Nouvelle-Aquitaine|Occitanie|Pays de la Loire|Provence-Alpes-Côte d\'Azur'),
  IT: R('Lazio|Lombardy|Campania|Sicily|Veneto|Emilia-Romagna|Piedmont|Apulia|Tuscany|Calabria|Sardinia|Liguria|Marche|Abruzzo|Friuli-Venezia Giulia|Trentino-South Tyrol|Umbria|Basilicata|Molise|Aosta Valley'),
  ES: R('Andalusia|Aragon|Asturias|Balearic Islands|Basque Country|Canary Islands|Cantabria|Castile and León|Castilla-La Mancha|Catalonia|Extremadura|Galicia|La Rioja|Madrid|Murcia|Navarre|Valencia|Ceuta|Melilla'),
  IN: R('Andhra Pradesh|Assam|Bihar|Chhattisgarh|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Odisha|Punjab|Rajasthan|Tamil Nadu|Telangana|Uttar Pradesh|Uttarakhand|West Bengal|Jammu and Kashmir|Other'),
  PK: R('Punjab|Sindh|Khyber Pakhtunkhwa|Balochistan|Islamabad|Gilgit-Baltistan|Azad Kashmir'),
  CN: R('Beijing|Shanghai|Guangdong|Zhejiang|Jiangsu|Fujian|Shandong|Sichuan|Hubei|Henan|Hunan|Other'),
  AU: R('New South Wales|Victoria|Queensland|Western Australia|South Australia|Tasmania|Australian Capital Territory|Northern Territory'),
  MY: R('Kuala Lumpur|Selangor|Johor|Penang|Perak|Sabah|Sarawak|Kedah|Kelantan|Melaka|Negeri Sembilan|Pahang|Terengganu|Perlis|Putrajaya|Labuan'),
  ID: R('Jakarta|West Java|Central Java|East Java|Banten|Bali|North Sumatra|South Sulawesi|Other'),
};
export const regionsOf = (cc) => REGIONS[cc] || [];

export const CURRENCIES = ['USD', 'SOS', 'SLSH', 'DJF', 'ETB', 'KES', 'UGX', 'TZS', 'AED', 'SAR', 'QAR', 'EUR', 'GBP', 'SEK', 'NOK', 'CAD', 'TRY', 'NGN', 'GHS', 'ZAR', 'EGP', 'INR'];
export const money = (v, cur = 'USD') => {
  const n = Number(v || 0);
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur === 'SLSH' ? 'SOS' : cur, maximumFractionDigits: 2 }).format(n).replace('SOS', cur === 'SLSH' ? 'SLSH ' : 'SOS '); }
  catch (e) { return cur + ' ' + n.toFixed(2); }
};
