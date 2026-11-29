/* One-time, non-destructive addition to each browser's local quiz library. */
(() => {
  const id = 'ssc-reasoning-maths-bilingual-v1';
  const existing = quizzes.find(quiz => quiz.id === id);
  const style = document.createElement('style');
  style.textContent = '.game-question, .preview-question { white-space: pre-line; }';
  document.head.appendChild(style);
  const maths = [
    ['A ₹2,500 item has successive discounts of 20% and 10%. Find the selling price. / ₹2,500 వస్తువుపై వరుసగా 20%, 10% తగ్గింపులు ఇస్తే అమ్మకపు ధర ఎంత?', ['₹1,750','₹1,800','₹1,850','₹2,000'],1],
    ['A+B finish a job in 12 days, B+C in 15, and A+C in 20. How long do all three take? / A+B 12 రోజులు, B+C 15 రోజులు, A+C 20 రోజుల్లో పని చేస్తే ముగ్గురూ కలిసి ఎన్ని రోజులు?', ['8','10','12','15'],1],
    ['After adding 5 to each number their ratio is 3:4; after subtracting 5 it is 2:3. Find their sum. / రెండు సంఖ్యలకు 5 కలిపితే నిష్పత్తి 3:4; 5 తీసేస్తే 2:3. వాటి మొత్తం ఎంత?', ['50','55','60','70'],2],
    ['The difference between compound and simple interest for 2 years at 10% annually is ₹120. Find the principal. / వార్షిక 10% రేటుతో 2 సంవత్సరాల చక్రవడ్డీ, సాధారణ వడ్డీల తేడా ₹120. అసలు ఎంత?', ['₹10,000','₹12,000','₹15,000','₹20,000'],1],
    ['Equal distances are travelled at 60 km/h and 40 km/h. Find the average speed. / సమాన దూరాలను గంటకు 60 కి.మీ., 40 కి.మీ. వేగాలతో ప్రయాణిస్తే సగటు వేగం ఎంత?', ['45 km/h','48 km/h','50 km/h','52 km/h'],1],
    ['A 40 L solution contains 25% acid. Remove 10 L and replace with water. Find the new acid percentage. / 40 లీటర్ల ద్రావణంలో 25% ఆమ్లం ఉంది. 10 లీటర్లు తీసి నీరు కలిపితే కొత్త శాతం ఎంత?', ['15%','18.75%','20%','22.5%'],1],
    ['If x + 1/x = 3, find x³ + 1/x³. / x + 1/x = 3 అయితే x³ + 1/x³ విలువ ఎంత?', ['9','15','18','27'],2],
    ['An item is marked 20% above cost and sold at a 10% discount. Find the profit percentage. / వస్తువు గుర్తించిన ధర కొన్న ధర కంటే 20% ఎక్కువ. దానిపై 10% తగ్గింపు ఇస్తే లాభ శాతం ఎంత?', ['6%','8%','10%','12%'],1],
    ['A 180 m train at 54 km/h crosses a 270 m platform. Find the time. / 180 మీ. రైలు గంటకు 54 కి.మీ. వేగంతో 270 మీ. ప్లాట్‌ఫారమ్ దాటడానికి పట్టే సమయం ఎంత?', ['20 sec','25 sec','30 sec','35 sec'],2],
    ['Find the remainder when 7¹⁰⁰ is divided by 13. / 7¹⁰⁰ ను 13తో భాగిస్తే శేషం ఎంత?', ['3','5','9','12'],2],
    ['How many three-digit numbers are divisible by 7? / మూడు అంకెల సంఖ్యలలో 7తో నిశ్శేషంగా భాగించే సంఖ్యలు ఎన్ని?', ['126','127','128','129'],2],
    ['Selling at ₹840 gives the same profit as the loss at ₹720. Find cost price. / ₹840కి అమ్మితే వచ్చే లాభం, ₹720కి అమ్మితే వచ్చే నష్టానికి సమానం. కొన్న ధర ఎంత?', ['₹760','₹780','₹800','₹820'],1],
    ['A circle’s radius increases by 20%. By what percentage does its area increase? / వృత్త వ్యాసార్థం 20% పెరిగితే దాని వైశాల్యం ఎంత శాతం పెరుగుతుంది?', ['20%','40%','44%','48%'],2],
    ['5 men finish a job in 12 days; 8 women finish it in 15 days. Find the efficiency ratio of one man to one woman. / 5 పురుషులు 12 రోజుల్లో, 8 మహిళలు 15 రోజుల్లో పని చేస్తే ఒక్కొక్కరి సామర్థ్య నిష్పత్తి ఎంత?', ['1:2','2:1','3:2','5:4'],1],
    ['A boat goes downstream at 18 km/h and upstream at 10 km/h. Find the speed in still water. / పడవ దిగువ ప్రవాహంలో 18, ఎగువ ప్రవాహంలో 10 కి.మీ./గం. వెళ్తే నిశ్చల నీటిలో వేగం ఎంత?', ['4 km/h','12 km/h','14 km/h','16 km/h'],2],
    ['Present ages are in ratio 5:7. After 8 years the ratio will be 3:4. Find the younger age. / ప్రస్తుత వయసుల నిష్పత్తి 5:7. 8 ఏళ్ల తర్వాత 3:4 అయితే చిన్నవారి ప్రస్తుత వయసు ఎంత?', ['35','40','45','56'],1],
    ['Find the smallest integer greater than 15 leaving remainder 5 when divided by 8, 12 and 15. / 8, 12, 15లతో భాగించినప్పుడు శేషం 5 వచ్చే, 15 కంటే పెద్ద అతి చిన్న పూర్ణసంఖ్య ఎంత?', ['65','85','125','245'],2],
    ['The mean of 8 numbers is 21. If 25 is replaced by 41, find the new mean. / 8 సంఖ్యల సగటు 21. వాటిలో 25 స్థానంలో 41 ఉంచితే కొత్త సగటు ఎంత?', ['22','23','24','25'],1],
    ['Evaluate (tan 45° + sin 30°) / cos 60°. / (tan 45° + sin 30°) / cos 60° విలువ ఎంత?', ['1','2','3','4'],2],
    ['An item is marked 50% above cost and sold with successive discounts of 20% and 10%. Find profit percentage. / కొన్న ధరకంటే 50% ఎక్కువగా గుర్తించి వరుసగా 20%, 10% తగ్గింపులు ఇస్తే లాభ శాతం ఎంత?', ['5%','8%','10%','12%'],1]
  ];
  const reasoning = [
    ['Find the next number: 2, 6, 15, 31, 56, 92, ? / తదుపరి సంఖ్యను కనుగొనండి: 2, 6, 15, 31, 56, 92, ?', ['128','131','141','149'],2],
    ['Find the next number: 3, 8, 18, 38, 78, ? / తదుపరి సంఖ్యను కనుగొనండి: 3, 8, 18, 38, 78, ?', ['148','156','158','160'],2],
    ['Find the next letter pair: AZ, BY, CX, DW, ? / తదుపరి అక్షర జంటను కనుగొనండి: AZ, BY, CX, DW, ?', ['EU','EV','FV','EW'],1],
    ['Using A=1, B=2, … Z=26 and adding the values, CAT=24 and DOG=26. What is FISH? / A=1 నుంచి Z=26 వరకు అక్షరాల విలువలను కలిపితే CAT=24, DOG=26. FISH విలువ ఎంత?', ['40','41','42','43'],2],
    ['A is B’s sister. B is C’s father. C is D’s mother. How is A related to D? / A, Bకి సోదరి. B, Cకి తండ్రి. C, Dకి తల్లి. Dకి A ఏమవుతుంది?', ['Aunt / మేనత్త','Great-aunt / తాత లేదా అమ్మమ్మ సోదరి','Sister / సోదరి','Grandmother / అమ్మమ్మ'],1],
    ['Facing north, walk 10 m right, turn left 6 m, left 10 m, then right 4 m. Where are you from the start? / ఉత్తరం వైపు చూస్తూ కుడికి 10 మీ., ఎడమకు 6 మీ., ఎడమకు 10 మీ., కుడికి 4 మీ. వెళ్తే ప్రారంభ స్థానం నుంచి ఎక్కడ?', ['10 m north / 10 మీ. ఉత్తరం','10 m south / 10 మీ. దక్షిణం','4 m east / 4 మీ. తూర్పు','6 m west / 6 మీ. పడమర'],0],
    ['A student is 17th from the left and 21st from the right. Three join before and four after the row. What is the new total? / వరుసలో ఒక విద్యార్థి ఎడమ నుంచి 17వ, కుడి నుంచి 21వ. ముందు 3, వెనుక 4 చేరితే కొత్త మొత్తం ఎంత?', ['42','43','44','45'],2],
    ['A is taller than B, B taller than C, D taller than A, and E shorter than C. Who is third tallest? / A కంటే B పొట్టి, B కంటే C పొట్టి, A కంటే D పొడవు, C కంటే E పొట్టి. మూడవ అత్యంత పొడవైన వ్యక్తి ఎవరు?', ['A','B','C','D'],1],
    ['All roses are flowers. No flower is metal. Some gifts are roses. Which must be true? / అన్ని గులాబీలు పువ్వులు. ఏ పువ్వూ లోహం కాదు. కొన్ని బహుమతులు గులాబీలు. తప్పక నిజమయ్యేది ఏది?', ['Some gifts are not metal / కొన్ని బహుమతులు లోహం కావు','All gifts are roses / అన్ని బహుమతులు గులాబీలు','All metals are gifts / అన్ని లోహాలు బహుమతులు','No gifts are flowers / ఏ బహుమతీ పువ్వు కాదు'],0],
    ['A painted cube is cut into 125 equal cubes. How many have exactly two painted faces? / రంగు వేసిన ఘనాన్ని 125 సమాన ఘనాలుగా కోస్తే సరిగ్గా రెండు రంగు ముఖాలున్న ఘనాలు ఎన్ని?', ['24','30','36','48'],2],
    ['If today is Monday, what day will it be after 1,000 days? / ఈ రోజు సోమవారం అయితే 1,000 రోజుల తర్వాత ఏ రోజు?', ['Saturday / శనివారం','Sunday / ఆదివారం','Monday / సోమవారం','Tuesday / మంగళవారం'],1],
    ['What is the mirror image time of 7:35 on an analogue clock? / అనలాగ్ గడియారంలో 7:35కి దర్పణ ప్రతిబింబ సమయం ఎంత?', ['4:15','4:25','5:25','5:35'],1],
    ['Find the odd one out: 64, 125, 216, 343, 400. / భిన్నమైన సంఖ్యను గుర్తించండి: 64, 125, 216, 343, 400.', ['125','216','343','400'],3],
    ['Using the same rule, 2,3 → 13 and 4,5 → 41. Find 6,7 → ? / ఒకే నియమం ప్రకారం 2,3 → 13 మరియు 4,5 → 41 అయితే 6,7 → ?', ['72','78','85','91'],2],
    ['In a leap year, 1 January is Monday. What day is 1 March? / లీపు సంవత్సరంలో జనవరి 1 సోమవారం అయితే మార్చి 1 ఏ రోజు?', ['Wednesday / బుధవారం','Thursday / గురువారం','Friday / శుక్రవారం','Saturday / శనివారం'],2],
    ['All pens are books; some books are pencils. Which must follow? / అన్ని పెన్నులు పుస్తకాలు; కొన్ని పుస్తకాలు పెన్సిళ్లు. తప్పక నిజమయ్యేది ఏది?', ['Some pencils are books / కొన్ని పెన్సిళ్లు పుస్తకాలు','Some pens are pencils / కొన్ని పెన్నులు పెన్సిళ్లు','No pen is a pencil / ఏ పెన్నూ పెన్సిల్ కాదు','All books are pens / అన్ని పుస్తకాలు పెన్నులు'],0],
    ['If each letter advances by one, MANGO becomes NBOHP. How is TRAIN coded? / ప్రతి అక్షరాన్ని ఒక స్థానం ముందుకు మార్చితే MANGO = NBOHP. TRAIN కోడ్ ఏమిటి?', ['USBJO','USBJM','TSAJO','USCJO'],0],
    ['Using A=1, B=2, … Z=26, find the sum of letters in FACE. / A=1 నుంచి Z=26 వరకు విలువలతో FACE అక్షరాల మొత్తం ఎంత?', ['14','15','16','17'],1],
    ['In a line P is before Q, Q before R, R before S, T before P. Where is R from the front? / వరుసలో P ముందు T, P తర్వాత Q, Q తర్వాత R, R తర్వాత S ఉన్నారు. ముందు నుంచి R స్థానం ఏమిటి?', ['2nd / రెండవ','3rd / మూడవ','4th / నాల్గవ','5th / ఐదవ'],2],
    ['If 3 @ 4 = 25 and 5 @ 2 = 29 under the same rule, find 6 @ 3. / ఒకే నియమం ప్రకారం 3 @ 4 = 25, 5 @ 2 = 29 అయితే 6 @ 3 = ?', ['36','39','45','54'],2]
  ];
  const questions = [];
  // Interleave a fixed shuffled order so everyone receives the same quiz.
  const order = [9,0,16,5,13,2,19,7,11,3,17,6,14,1,18,8,4,15,10,12];
  for (const i of order) {
    for (const [topic, row] of [['Maths / గణితం', maths[i]], ['Reasoning / తార్కికత', reasoning[(i * 7) % 20]]]) {
      const separator = row[0].startsWith('Evaluate (tan') ? row[0].indexOf(' / (tan') : row[0].indexOf(' / ');
      const english = row[0].slice(0, separator);
      const telugu = row[0].slice(separator + 3);
      questions.push({text:`${telugu}\n${english}`, oldText:`[${topic}] ${row[0]}`, options:row[1], correct:row[2], timer:120});
    }
  }
  if (existing) {
    let changed = false;
    for (const question of existing.questions) {
      const original = questions.find(item => item.oldText === question.text);
      if (original) { question.text = original.text; changed = true; }
    }
    if (changed) persist();
  } else {
    for (const question of questions) delete question.oldText;
    quizzes.unshift({id, title:'SSC Challenge: Reasoning + Maths', description:'40 challenging mixed questions in Telugu and English · 20 reasoning + 20 maths', category:'SSC practice', color:'art-blue', status:'published', updated:'Ready to play', questions});
    persist();
  }
  renderQuizzes();
})();
