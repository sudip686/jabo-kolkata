// Names on the map: parks, lakes, hospitals, colleges, markets, places to see. Three sources, merged in app.js:
// this short list of famous places, the app's own place list (works offline), and OpenStreetMap's points when zoomed in.
const LABELS = {
  // kind: [name shown when tapped, colour, zoom (pixels per km) from which it shows, icon on a 16x16 grid]
  kinds: {
    park: ['Park', '#2c7f39', 85, 'M8 2.500l3.600 5H9.800l2.700 3.700H3.500L6.200 7.500H4.400zM8 11.200v2.600'],
    cemetery: ['Cemetery', '#5c6f64', 200, 'M5 13V6.500q0-3 3-3t3 3V13M3.500 13h9'],
    water: ['Lake', '#1f7496', 150, ''],
    hospital: ['Hospital', '#c9302c', 90, 'M8 3.500v9M3.500 8h9'],
    clinic: ['Clinic', '#c9302c', 480, 'M8 4.500v7M4.500 8h7'],
    edu: ['College or university', '#85602b', 100, 'M2.500 6.500 8 4l5.500 2.500L8 9zM5 8v3q3 2 6 0V8'],
    school: ['School', '#85602b', 270, 'M4 12.500v-6L8 4l4 2.500v6zM8 12v-2.500'],
    shop: ['Market or mall', '#b4530f', 95, 'M4 6h8l.6 6.500H3.400zM6 6q0-2.500 2-2.500T10 6'],
    store: ['Shop', '#b4530f', 520, 'M4 6h8l.6 6.500H3.400zM6 6q0-2.500 2-2.500T10 6'],
    food: ['Food and drink', '#b4530f', 390, 'M5.500 3v10M4 3v3.500h3V3M10.500 13V3q-1.800 2-1.800 5h1.800'],
    worship: ['Place of worship', '#6a55a8', 190, 'M8 2.500v2M4.500 9Q4.500 5 8 4.500 11.500 5 11.500 9zM4.500 9v4h7V9'],
    sight: ['Place to see', '#93379b', 105, 'M8 3l1.500 3.300 3.500.4-2.600 2.400.7 3.500L8 10.800l-3.100 1.800.7-3.500L3 6.700l3.500-.4z'],
    stadium: ['Stadium', '#2c7f39', 75, 'M3 8q0-3 5-3t5 3-5 3-5-3zM3 8v2.500q0 2.500 5 2.500t5-2.500V8'],
    cinema: ['Cinema or theatre', '#93379b', 180, 'M3.500 5h9v6.500h-9zM7 6.800v3l2.500-1.500z'],
    hotel: ['Hotel', '#a83d70', 270, 'M3 4.500v8M3 10.500h10v2M13 10.500V9q0-1.500-2-1.500H6.500v3'],
    bank: ['Bank', '#46667a', 450, 'M3 6.500 8 3.500l5 3zM4.500 7v4.500M8 7v4.500M11.500 7v4.500M3 12.500h10'],
    civic: ['Public office', '#46667a', 250, 'M5 13V3.500M5 4h6.500L10 6.200l1.500 2.300H5'],
    office: ['Office', '#46667a', 200, 'M4.500 13V3.500h7V13M7 6h.01M9.500 6h.01M7 8.500h.01M9.500 8.500h.01'],
    airport: ['Airport', '#1f5fa8', 30, 'M8 2.500v11M2.500 9.500 8 6.500l5.500 3M6 13.500l2-1.500 2 1.500'],
    gate: ['Metro gate', '#1b1503', 300, 'M4 12V4.500l4 5 4-5V12']
  },
  // name on the map, latitude, longitude, kind, zoom from which it shows
  famous: [
    ['Maidan', 22.5535, 88.344, 'park', 34], ['Victoria Memorial', 22.545, 88.3426, 'sight', 40], ['Eden Gardens', 22.5646, 88.3433, 'stadium', 44], ['Kolkata Airport', 22.6564, 88.4448, 'airport', 20],
    ['Rabindra Sarobar', 22.511, 88.3597, 'park', 36], ['Eco Park', 22.5989, 88.4669, 'park', 30], ['Science City', 22.5409, 88.3953, 'sight', 40], ['Botanic Garden', 22.5585, 88.2919, 'park', 34],
    ['Dakshineswar Temple', 22.655, 88.3578, 'worship', 34], ['Belur Math', 22.6328, 88.3563, 'worship', 40], ['Kalighat Temple', 22.5203, 88.3421, 'worship', 56], ['Alipore Zoo', 22.5359, 88.332, 'park', 52],
    ['Salt Lake Stadium', 22.569, 88.409, 'stadium', 40], ['Indian Museum', 22.5576, 88.351, 'sight', 64], ['National Library', 22.5332, 88.3333, 'sight', 90], ['Birla Planetarium', 22.5455, 88.3452, 'sight', 110],
    ['SSKM Hospital', 22.54, 88.3423, 'hospital', 60], ['NRS Hospital', 22.5639, 88.3706, 'hospital', 64], ['R G Kar Hospital', 22.6044, 88.3784, 'hospital', 56], ['Medical College Hospital', 22.5722, 88.3614, 'hospital', 70],
    ['National Medical College', 22.5461, 88.3715, 'hospital', 80], ['Apollo Hospital', 22.5743, 88.4016, 'hospital', 80], ['Tata Medical Center', 22.5773, 88.4805, 'hospital', 56], ['Peerless Hospital', 22.481, 88.3938, 'hospital', 70],
    ['Jadavpur University', 22.4988, 88.3714, 'edu', 56], ['Presidency University', 22.5763, 88.3632, 'edu', 100], ['Calcutta University', 22.575, 88.3628, 'edu', 110], ['IIEST Shibpur', 22.5552, 88.3059, 'edu', 60], ['IIM Calcutta', 22.4453, 88.3025, 'edu', 50],
    ['South City Mall', 22.5014, 88.3618, 'shop', 60], ['City Centre 1', 22.5882, 88.4084, 'shop', 70], ['Mani Square', 22.5778, 88.4005, 'shop', 90], ['Avani Riverside', 22.5632, 88.3236, 'shop', 70], ['Gariahat Market', 22.5195, 88.3661, 'shop', 90],
    ['Calcutta High Court', 22.5686, 88.3435, 'civic', 90], ['Writers’ Building', 22.5737, 88.3496, 'civic', 110], ['General Post Office', 22.573, 88.3478, 'civic', 130], ['Race Course', 22.5443, 88.3363, 'stadium', 80]
  ],
  // our own place list: its kind of place, to ours
  own: { Park: 'park', Hospital: 'hospital', Clinic: 'clinic', College: 'edu', University: 'edu', School: 'school', Market: 'shop', Mall: 'shop', Museum: 'sight', Landmark: 'sight', Stadium: 'stadium', Cinema: 'cinema', Hotel: 'hotel', Restaurant: 'food', Temple: 'worship', 'Place of worship': 'worship', Church: 'worship', Mosque: 'worship', Gurdwara: 'worship', 'Government office': 'civic', 'Police station': 'civic', 'Post office': 'civic', 'IT park': 'office', Cemetery: 'cemetery' },
  // OpenStreetMap's class/subclass, to ours; anything not named here is left out
  osm: (c, s) => ({ 'hospital/hospital': 'hospital', 'hospital/clinic': 'clinic', 'grocery/marketplace': 'shop', 'shop/mall': 'shop', 'shop/department_store': 'shop', 'entrance/subway_entrance': 'gate', 'library/books': 'store' })[c + '/' + s] || ({ park: 'park', garden: 'park', zoo: 'park', cemetery: 'cemetery', stadium: 'stadium', college: 'edu', school: 'school', place_of_worship: 'worship', museum: 'sight', monument: 'sight', attraction: 'sight', castle: 'sight', theatre: 'cinema', cinema: 'cinema', music: 'cinema', lodging: 'hotel', restaurant: 'food', fast_food: 'food', cafe: 'food', ice_cream: 'food', bakery: 'food', bank: 'bank', pharmacy: 'store', grocery: 'store', clothing_store: 'store', shop: 'store', town_hall: 'civic', police: 'civic', post: 'civic', library: 'civic', fire_station: 'civic' })[c],
  junk: /blood bank|fuel|petrol|filling station|hostel|\bward\b|quarters|closed|parcel|\batm\b|^(water ?body|pond|pukur|park|clinic|playground|temple|mandir|school|hospital|mosque|masjid|library|garden|market|shop|hotel|club|office|church|field|ground)$/i
};
