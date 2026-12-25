/* Rehnuma Karachi: the words, numbers and sample data live here.
   Every text is a pair: [English, Urdu]. Edit this file to change problems, steps, fares or helplines. */

const CATEGORIES = {
  saaf: {
    name: ['Saaf Karachi', 'صاف کراچی'], tagline: ['Report garbage and dirty streets', 'کچرے اور گندی گلیوں کی رپورٹ کریں'],
    color: '#1C5B2E', ink: '#FFF4DC', icon: 'broom',
    problems: [
      ['Garbage pile not collected', 'کچرا نہیں اٹھایا گیا'],
      ['Overflowing garbage bin', 'کچرے کا ڈبہ بھر گیا ہے'],
      ['Garbage being burned', 'کچرا جلایا جا رہا ہے'],
      ['Blocked storm drain', 'برساتی نالہ بند ہے'],
      ['Construction rubble on the street', 'سڑک پر ملبہ پڑا ہے']
    ],
    steps: [
      ['Note the exact place and a nearby landmark. Take a photo from a safe distance.', 'صحیح جگہ اور قریب کی مشہور جگہ لکھ لیں۔ محفوظ فاصلے سے تصویر لیں۔'],
      ['Call the Solid Waste Board on 1128 and tell them the address. Ask for a complaint number.', 'سالڈ ویسٹ بورڈ کو 1128 پر کال کریں اور پتہ بتائیں۔ شکایت نمبر ضرور لیں۔'],
      ['If it is still there after 2 or 3 days, call the Commissioner Karachi helpline on 1299.', 'اگر 2 یا 3 دن بعد بھی کچرا وہیں ہو تو کمشنر کراچی کی ہیلپ لائن 1299 پر کال کریں۔']
    ],
    help: ['1128', '1299']
  },
  paani: {
    name: ['Paani Alert', 'پانی الرٹ'], tagline: ['Leaks, no water, sewage', 'لیکیج، پانی بند، گٹر کا مسئلہ'],
    color: '#22696D', ink: '#FFFFFF', icon: 'drop',
    problems: [
      ['No water supply', 'پانی نہیں آ رہا'],
      ['Leaking water pipe', 'پانی کا پائپ لیک ہے'],
      ['Dirty or smelly water', 'پانی گندا یا بدبودار ہے'],
      ['Sewage overflow', 'گٹر ابل رہا ہے'],
      ['Open manhole', 'گٹر کا ڈھکن نہیں ہے']
    ],
    steps: [
      ['Ask a neighbour if they have the same problem. Keep children away from an open manhole.', 'پڑوسی سے پوچھیں کہ کیا ان کو بھی یہی مسئلہ ہے۔ بچوں کو کھلے گٹر سے دور رکھیں۔'],
      ['Call the Water Corporation on 1334. Tell them the address and a nearby landmark.', 'واٹر کارپوریشن کو 1334 پر کال کریں۔ پتہ اور قریب کی مشہور جگہ بتائیں۔'],
      ['Boil water before drinking if it looks or smells bad. Keep your complaint number.', 'پانی گندا یا بدبودار ہو تو ابال کر پئیں۔ اپنا شکایت نمبر سنبھال کر رکھیں۔']
    ],
    help: ['1334']
  },
  safar: {
    name: ['Safar Saathi', 'سفر ساتھی'], tagline: ['Bus routes and fares', 'بسوں کے راستے اور کرائے'],
    color: '#F2A33A', ink: '#14344C', icon: 'bus',
    problems: [
      ['Pothole or broken road', 'سڑک ٹوٹی ہے یا گڑھا ہے'],
      ['Traffic signal not working', 'ٹریفک سگنل خراب ہے'],
      ['Bus overcharging', 'بس والا زیادہ کرایہ لے رہا ہے'],
      ['Broken bus stop', 'بس اسٹاپ ٹوٹا ہوا ہے'],
      ['Road blocked', 'راستہ بند ہے']
    ],
    steps: [
      ['Stay away from traffic. Note the road name and a nearby landmark.', 'ٹریفک سے دور رہیں۔ سڑک کا نام اور قریب کی مشہور جگہ لکھ لیں۔'],
      ['For a bus problem, also note the route, the bus number and the time.', 'بس کا مسئلہ ہو تو روٹ، بس کا نمبر اور وقت بھی لکھ لیں۔'],
      ['Call the Commissioner Karachi helpline on 1299 and tell them these details.', 'کمشنر کراچی کی ہیلپ لائن 1299 پر کال کریں اور یہ باتیں بتائیں۔']
    ],
    help: ['1299']
  },
  mehfooz: {
    name: ['Mehfooz', 'محفوظ'], tagline: ['Safety help and demo SOS', 'حفاظت میں مدد اور ڈیمو ایس او ایس'],
    color: '#A4452E', ink: '#FFFFFF', icon: 'shield',
    problems: [
      ['Street light not working', 'گلی کی لائٹ خراب ہے'],
      ['Unsafe area at night', 'رات کو یہ جگہ محفوظ نہیں'],
      ['Harassment', 'کوئی تنگ کر رہا ہے'],
      ['Theft or snatching', 'چوری یا چھینا جھپٹی'],
      ['Dangerous building or wall', 'عمارت یا دیوار گرنے کا خطرہ ہے']
    ],
    steps: [
      ['First go to a bright, busy place. Your safety matters more than your things.', 'پہلے روشنی اور لوگوں والی جگہ پر جائیں۔ آپ کی جان سامان سے زیادہ اہم ہے۔'],
      ['In danger, call Police on 15. For an ambulance or rescue, call 1122.', 'خطرہ ہو تو پولیس کو 15 پر کال کریں۔ ایمبولینس یا ریسکیو کے لیے 1122 پر کال کریں۔'],
      ['Tell a person you trust where you are. Write down what happened.', 'کسی بھروسے والے شخص کو بتائیں کہ آپ کہاں ہیں۔ جو ہوا وہ لکھ لیں۔']
    ],
    help: ['15', '1122']
  },
  bijli: {
    name: ['Bijli Buddy', 'بجلی بڈی'], tagline: ['Power problems and bill calculator', 'بجلی کے مسئلے اور بل کا حساب'],
    color: '#14344C', ink: '#FFF4DC', icon: 'bolt',
    problems: [
      ['Power cut', 'بجلی بند ہے'],
      ['Fallen or hanging wire', 'تار گرا ہوا یا لٹکا ہوا ہے'],
      ['Sparking pole or transformer', 'کھمبے یا ٹرانسفارمر سے چنگاریاں نکل رہی ہیں'],
      ['Very high or low voltage', 'وولٹیج بہت زیادہ یا کم ہے'],
      ['Wrong electricity bill', 'بجلی کا بل غلط ہے']
    ],
    steps: [
      ['Stay far from wires, poles and water near them. Keep other people away too.', 'تار، کھمبے اور ان کے پاس کھڑے پانی سے دور رہیں۔ دوسروں کو بھی دور رکھیں۔'],
      ['Call K-Electric on 118. Keep the account number from your bill ready.', 'کے الیکٹرک کو 118 پر کال کریں۔ بل پر لکھا اکاؤنٹ نمبر پاس رکھیں۔'],
      ['Switch off big appliances until the power is normal. Save your complaint number.', 'بجلی ٹھیک ہونے تک بڑی مشینیں بند رکھیں۔ اپنا شکایت نمبر سنبھال کر رکھیں۔']
    ],
    help: ['118']
  },
  khidmat: {
    name: ['Khidmat', 'خدمت'], tagline: ['Share extra food with others', 'بچا ہوا اچھا کھانا دوسروں کو دیں'],
    color: '#FFD489', ink: '#14344C', icon: 'bowl',
    problems: [
      ['Family needs food', 'ایک خاندان کو کھانا چاہیے'],
      ['Extra food to collect', 'زیادہ کھانا ہے، کوئی لے جائے'],
      ['Homeless person needs help', 'بے گھر شخص کو مدد چاہیے'],
      ['Clothes or blankets needed', 'کپڑے یا کمبل چاہییں']
    ],
    steps: [
      ['Write what is needed, for how many people, and how soon.', 'لکھیں کہ کیا چاہیے، کتنے لوگوں کے لیے، اور کب تک۔'],
      ['Call a welfare group such as Edhi on 115 or Chhipa on 102. Ask how they can help.', 'ایدھی کو 115 یا چھیپا کو 102 پر کال کریں۔ پوچھیں کہ وہ کیا مدد کر سکتے ہیں۔'],
      ['Meet in a safe public place. Only share food that is fresh and covered.', 'محفوظ اور کھلی جگہ پر ملیں۔ صرف تازہ اور ڈھکا ہوا کھانا دیں۔']
    ],
    help: ['115', '102']
  }
};

const OTHER = ['Something else', 'کوئی اور مسئلہ'];

const HELPLINES = {
  '15': ['Police (Madadgar)', 'پولیس (مددگار)'],
  '1122': ['Rescue and ambulance', 'ریسکیو اور ایمبولینس'],
  '16': ['Fire Brigade', 'فائر بریگیڈ'],
  '115': ['Edhi Foundation', 'ایدھی فاؤنڈیشن'],
  '102': ['Chhipa Welfare', 'چھیپا ویلفیئر'],
  '118': ['K-Electric', 'کے الیکٹرک'],
  '1334': ['Water Corporation', 'واٹر کارپوریشن'],
  '1128': ['Solid Waste Board', 'سالڈ ویسٹ بورڈ'],
  '1299': ['Commissioner Karachi', 'کمشنر کراچی']
};

/* Approximate centres, used when a person types an address and has no GPS. */
const AREAS = {
  'Saddar': { ur: 'صدر', at: [24.8622, 67.0281] },
  'Mazar-e-Quaid': { ur: 'مزارِ قائد', at: [24.8748, 67.0390] },
  'Gulshan-e-Iqbal': { ur: 'گلشنِ اقبال', at: [24.9176, 67.0972] },
  'Korangi': { ur: 'کورنگی', at: [24.8290, 67.1360] },
  'Orangi': { ur: 'اورنگی', at: [24.9400, 67.0010] },
  'Lyari': { ur: 'لیاری', at: [24.8740, 67.0030] },
  'Clifton': { ur: 'کلفٹن', at: [24.8138, 67.0300] },
  'Defence (DHA)': { ur: 'ڈیفنس', at: [24.8050, 67.0650] },
  'Nazimabad': { ur: 'ناظم آباد', at: [24.9100, 67.0310] },
  'North Karachi': { ur: 'نارتھ کراچی', at: [24.9850, 67.0650] },
  'Gulistan-e-Johar': { ur: 'گلستانِ جوہر', at: [24.9130, 67.1250] },
  'Malir': { ur: 'ملیر', at: [24.8930, 67.1950] },
  'Landhi': { ur: 'لانڈھی', at: [24.8500, 67.1900] },
  'Baldia': { ur: 'بلدیہ', at: [24.9200, 66.9700] },
  'Keamari': { ur: 'کیماڑی', at: [24.8230, 66.9750] },
  'Surjani Town': { ur: 'سرجانی ٹاؤن', at: [25.0250, 67.0650] }
};

/* Sample problems for the "Show demo problem" button. They are not real reports.
   "problem" is the English text of a problem listed above. */
const DEMOS = [
  { category: 'saaf', problem: 'Overflowing garbage bin', address: 'Near Empress Market, Saddar', ur: 'ایمپریس مارکیٹ کے قریب، صدر', at: [24.8622, 67.0281] },
  { category: 'mehfooz', problem: 'Street light not working', address: 'Near Mazar-e-Quaid, M.A. Jinnah Road', ur: 'مزارِ قائد کے قریب، ایم اے جناح روڈ', at: [24.8748, 67.0390] },
  { category: 'safar', problem: 'Pothole or broken road', address: 'Near NIPA Chowrangi, Gulshan-e-Iqbal', ur: 'نیپا چورنگی کے قریب، گلشنِ اقبال', at: [24.9176, 67.0972] },
  { category: 'bijli', problem: 'Fallen or hanging wire', address: 'Korangi No. 5, Korangi', ur: 'کورنگی نمبر 5، کورنگی', at: [24.8290, 67.1360] },
  { category: 'paani', problem: 'Leaking water pipe', address: 'Orangi Town, near the main bazaar', ur: 'اورنگی ٹاؤن، بڑے بازار کے قریب', at: [24.9400, 67.0010] },
  { category: 'saaf', problem: 'Garbage pile not collected', address: 'Near Cheel Chowk, Lyari', ur: 'چیل چوک کے قریب، لیاری', at: [24.8740, 67.0030] }
];

const PEOPLES_BUS = ['Peoples Bus', 'پیپلز بس'];
const PEOPLES_FARE = ['Fare: Rs 80 up to 15 km, Rs 120 for more', 'کرایہ: 15 کلومیٹر تک 80 روپے، اس سے زیادہ پر 120 روپے'];
const ROUTES = [
  { name: ['Green Line', 'گرین لائن'], type: ['Fast bus (BRT)', 'تیز بس (بی آر ٹی)'], path: ['Surjani to Numaish', 'سرجانی سے نمائش'],
    via: ['Via Nagan Chowrangi, Hyderi, Board Office, Nazimabad, Lasbela', 'ناگن چورنگی، حیدری، بورڈ آفس، ناظم آباد اور لسبیلہ سے ہو کر'], fare: ['Fare: about Rs 15 to 55', 'کرایہ: تقریباً 15 سے 55 روپے'] },
  { name: ['Orange Line', 'اورنج لائن'], type: ['Fast bus (BRT)', 'تیز بس (بی آر ٹی)'], path: ['Orangi Town to Board Office', 'اورنگی ٹاؤن سے بورڈ آفس'],
    via: ['Change at Board Office for the Green Line', 'گرین لائن کے لیے بورڈ آفس پر بس بدلیں'], fare: ['Fare: about Rs 20 to 25', 'کرایہ: تقریباً 20 سے 25 روپے'] },
  { name: ['R1', 'آر 1'], type: PEOPLES_BUS, path: ['Model Colony to Tower', 'ماڈل کالونی سے ٹاور'],
    via: ['Via Sharea Faisal, FTC, Metropole', 'شارعِ فیصل، ایف ٹی سی اور میٹروپول سے ہو کر'], fare: PEOPLES_FARE },
  { name: ['R2', 'آر 2'], type: PEOPLES_BUS, path: ['Power House Chowrangi to Indus Hospital, Korangi', 'پاور ہاؤس چورنگی سے انڈس ہسپتال، کورنگی'],
    via: ['Via Nagan Chowrangi, Johar Mor', 'ناگن چورنگی اور جوہر موڑ سے ہو کر'], fare: PEOPLES_FARE },
  { name: ['R9', 'آر 9'], type: PEOPLES_BUS, path: ['Gulshan-e-Hadeed to Tower', 'گلشنِ حدید سے ٹاور'],
    via: ['Via National Highway', 'نیشنل ہائی وے سے ہو کر'], fare: PEOPLES_FARE },
  { name: ['R13', 'آر 13'], type: PEOPLES_BUS, path: ["Hawke's Bay to Tower", 'ہاکس بے سے ٹاور'],
    via: ['Via Mauripur Road', 'ماڑی پور روڈ سے ہو کر'], fare: PEOPLES_FARE },
  { name: ['EV-1', 'ای وی 1'], type: ['Electric bus', 'بجلی والی بس'], path: ['Malir Cantt to Dolmen Mall, Clifton', 'ملیر کینٹ سے ڈولمن مال، کلفٹن'], fare: PEOPLES_FARE },
  { name: ['EV-4', 'ای وی 4'], type: ['Electric bus', 'بجلی والی بس'], path: ['Bahria Town to Numaish', 'بحریہ ٹاؤن سے نمائش'], fare: PEOPLES_FARE },
  { name: ['Pink Bus', 'پنک بس'], type: ['Women only', 'صرف خواتین کے لیے'], path: ['Model Colony to Tower', 'ماڈل کالونی سے ٹاور'],
    via: ['Via Sharea Faisal', 'شارعِ فیصل سے ہو کر'], fare: ['Fare: about Rs 50', 'کرایہ: تقریباً 50 روپے'] }
];
