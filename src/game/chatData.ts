// Phone chat content for Campus Life Naija: opening threads, the class
// group chat, keyword-aware NPC replies and ambient group messages.
// Tone: warm Naija campus gist with light pidgin — friendly, never mocking.

export interface SeedMsg {
  from: string; // npc id (or 'classrep' in the class group)
  text: string;
}

// ---------------------------------------------------------------- helpers

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickTwo<T>(arr: readonly T[]): [T, T] {
  const first = Math.floor(Math.random() * arr.length);
  let second = Math.floor(Math.random() * (arr.length - 1));
  if (second >= first) second += 1;
  return [arr[first], arr[second]];
}

function nameOr(nickname: string): string {
  const trimmed = nickname.trim();
  return trimmed.length > 0 ? trimmed : 'my person';
}

function fill(text: string, nickname: string): string {
  return text.split('{nick}').join(nameOr(nickname));
}

// ------------------------------------------------------------- seed chats

export function seedChats(nickname: string): Record<string, SeedMsg[]> {
  const nick = nameOr(nickname);
  return {
    blessing: [
      {
        from: 'blessing',
        text: `Ah, ${nick}, my roomie don finally arrive! Welcome to NSU o, I don dey wait for you since morning.`,
      },
      {
        from: 'blessing',
        text: 'Quick hostel gist: I don claim the bed near window (no vex abeg), but the other bunk is all yours. Water dey run mostly in the morning, so we go plan am together.',
      },
      {
        from: 'blessing',
        text: 'When you don settle small, make we waka go cafeteria together. First-day jollof on me — well, if my allowance cooperate sha 😄',
      },
    ],
    tunde: [
      {
        from: 'tunde',
        text: `Guyyy, ${nick}! Na Tunde be this, your coursemate. You don see the timetable? That 8am lecture no be small thing o.`,
      },
      {
        from: 'tunde',
        text: 'No worry sha, we go survive am together. I go save you seat for lecture hall tomorrow.',
      },
    ],
    amara: [
      {
        from: 'amara',
        text: 'Hi hi! I’m Amara, we’re in the same department. Welcome to campus!',
      },
      {
        from: 'amara',
        text: 'If you need past questions or you wan know where anything dey, just ask me. I get plug for library 😉',
      },
    ],
    chidi: [
      {
        from: 'chidi',
        text: 'My person! Na Chidi be this. Data, printing, phone accessories — anything you need for campus, I dey for you, best price guaranteed.',
      },
      {
        from: 'chidi',
        text: 'First customer discount dey for you as fresher o. Just hail me anytime, I no dey sleep on hustle.',
      },
    ],
    fatima: [
      {
        from: 'fatima',
        text: 'Sannu, welcome! I’m Fatima. First semester fit overwhelm person small, but small small we go make am. The library is a good place to start.',
      },
    ],
    seun: [
      {
        from: 'seun',
        text: 'Omo, welcome to NSU! Na Seun, departmental football captain. You sabi ball? We need players for Friday match o!',
      },
      {
        from: 'seun',
        text: 'Even if you no dey play, come watch and support. Departmental spirit na big thing here.',
      },
    ],
    ngozi: [
      {
        from: 'ngozi',
        text: 'Welcome, welcome! I’m Ngozi from the departmental association. We’re so glad you’re here.',
      },
      {
        from: 'ngozi',
        text: 'Student Centre get freshers’ hangout this week — games, music, small chops. No miss am, na where you go meet everybody.',
      },
    ],
    ibrahim: [
      {
        from: 'ibrahim',
        text: 'Good day, and welcome. I’m Ibrahim. If you ever need a quiet place to read, the library is calmest before 10am.',
      },
    ],
    temi: [
      {
        from: 'temi',
        text: `${nick}!! Na Temi be this, your official food plug. Abeg, have you tried the cafeteria jollof yet? Their party rice dey slap, no cap.`,
      },
      {
        from: 'temi',
        text: 'I don already map out all the best food spots for campus. Stick with me and hunger no go ever catch you.',
      },
    ],
  };
}

// ---------------------------------------------------------- class group

export function seedGroupChat(department: string, nickname: string): SeedMsg[] {
  const dept = department.trim().length > 0 ? department.trim() : 'our department';
  const nick = nameOr(nickname);
  return [
    {
      from: 'classrep',
      text: `Good morning everyone, and a big welcome to all our freshers in ${dept}! 🎉 I’m Adaeze, your class rep. This group na for timetable updates, lecture venues and important announcements.`,
    },
    {
      from: 'tunde',
      text: 'Welcome freshers!! Una don enter better department o 😄',
    },
    {
      from: 'classrep',
      text: `Special welcome to ${nick} and every new face here. Please save this number — if anything confuse you, message me directly, no shame at all.`,
    },
    {
      from: 'amara',
      text: 'Hi everyone! Quick one — has anybody finished course registration? The portal dey do anyhow since yesterday.',
    },
    {
      from: 'fatima',
      text: 'Mine went through early this morning before network got busy. Try around 6am, it’s much faster then.',
    },
    {
      from: 'classrep',
      text: 'Yes o, registration deadline na end of next week, so no panic yet. I go drop the step-by-step guide here this evening. Also, our first lecture na Monday 8am for Lecture Hall B — please come early, seats dey finish quick.',
    },
    {
      from: 'ibrahim',
      text: 'Thank you, Adaeze. For those asking, Lecture Hall B is beside the faculty building, ground floor. I can share the campus map if anyone needs it.',
    },
    {
      from: 'tunde',
      text: '8am lecture on Monday sha… who do us this thing 😭 Anyway, we go dey there. Freshers, if una lost, just follow the crowd!',
    },
  ];
}

// ------------------------------------------------------------ npc replies

type Category =
  | 'greeting'
  | 'lecture'
  | 'test'
  | 'assignment'
  | 'food'
  | 'money'
  | 'party'
  | 'help'
  | 'thanks'
  | 'bye'
  | 'football'
  | 'hostel'
  | 'data';

const CATEGORY_PATTERNS: { category: Category; pattern: RegExp }[] = [
  { category: 'thanks', pattern: /\b(thanks?|thank you|grateful|appreciate|nagode|ese|merci)\b/i },
  { category: 'bye', pattern: /\b(bye|goodbye|good night|see you|see ya|later|gtg|got to go|i dey go)\b/i },
  { category: 'test', pattern: /\b(test|exam|quiz|impromptu|assessment|midterm|finals?|c\.?a\.?)\b/i },
  { category: 'assignment', pattern: /\b(assignment|homework|project|essay|submission|deadline|group work|presentation|report)\b/i },
  { category: 'data', pattern: /\b(data|phone|airtime|recharge|wifi|wi-fi|network|internet|printing|print|photocopy|charger|battery)\b/i },
  { category: 'food', pattern: /\b(food|hungry|hunger|cafeteria|chop|eat|eating|jollof|rice|breakfast|lunch|dinner|snack|small chops|suya|shawarma|noodles|indomie)\b/i },
  { category: 'football', pattern: /\b(football|soccer|match|sport|sports|gym|training|ball|goal|stadium|pitch)\b/i },
  { category: 'money', pattern: /\b(money|borrow|allowance|broke|cash|loan|transfer|naira|price|cost|pay|paid|fees?|dues|bank|atm|expensive|cheap)\b/i },
  { category: 'party', pattern: /\b(party|hangout|hang out|event|concert|show|club|groove|picnic|birthday|celebration|owambe|get-?together)\b/i },
  { category: 'hostel', pattern: /\b(hostel|room|roommate|roomie|bed|bunk|water|light|nepa|generator|gen|accommodation|lodging)\b/i },
  { category: 'lecture', pattern: /\b(lecture|class|timetable|venue|course|lecturer|attendance|registration|tutorial|faculty|department|semester|school)\b/i },
  { category: 'help', pattern: /\b(help|assist|confused|lost|explain|understand|struggling|wahala|problem|advice)\b/i },
  {
    category: 'greeting',
    pattern: /\b(hi+|hello+|hey+|how far|what'?s up|wassup|good morning|good afternoon|good evening|sannu|bawo|ndewo|how are you|how body)\b/i,
  },
];

function detectCategory(text: string): Category | null {
  for (const { category, pattern } of CATEGORY_PATTERNS) {
    if (pattern.test(text)) return category;
  }
  return null;
}

// Generic lines per category — used for any NPC, with {nick} filled in.
const GENERIC_LINES: Record<Category, string[]> = {
  greeting: [
    'Hey {nick}! How body? Campus dey treat you well?',
    'How far na! I just dey think say make I check on you.',
    'Hello hello! Wetin dey happen for your side today?',
  ],
  lecture: [
    'That lecture matter ehn — check the class group, Adaeze usually drops venue changes there first.',
    'Make we reach lecture hall early tomorrow o, seats no dey wait for anybody.',
    'I hear say timetable fit shift small this week. I go confirm and tell you.',
  ],
  test: [
    'Test season no be joke, but we go prepare well. Past questions na our best friend now.',
    'No panic, {nick}. Small revision every day better pass one-night cramming.',
    'If impromptu test show face, na wetin we don read go save us. Make we start early.',
  ],
  assignment: [
    'That assignment — start am today o, deadline dey creep like thief for night.',
    'We fit do the assignment together for library. Two heads better pass one.',
    'Check the exact submission format first before you write finish, lecturers dey strict with that one.',
  ],
  food: [
    'Food matter na serious matter. Cafeteria queue dey long by 1pm, make we go early.',
    'I fit chop now-now sef. Wetin you dey crave?',
    'No skip meals o, {nick}. Brain no dey work well on empty belle.',
  ],
  money: [
    'Money matter for campus ehn, we all dey manage. Budget small small, e go stretch.',
    'Allowance season na sweet season, but make we no blow everything first week o.',
    'If e really tight, talk to me. We go figure something out, no shame.',
  ],
  party: [
    'Ehen, groove dey! Count me in, I need small break from books sef.',
    'That event go sweet o. Make we plan how we go reach there together.',
    'I dey game! Just remind me the time so I no go late.',
  ],
  help: [
    'No worry, {nick}, talk to me. Wetin exactly dey happen? We go sort am.',
    'I dey here for you. Explain am small, make we find solution together.',
    'Everybody dey confused sometimes for this campus. You no dey alone at all.',
  ],
  thanks: [
    'Anytime, {nick}! Na wetin friends dey for.',
    'You’re welcome o. No mention am again, we be family here.',
    'Ah, no wahala at all. I happy say e help.',
  ],
  bye: [
    'Alright, take care o! We go talk later.',
    'Bye {nick}! Rest well, tomorrow na another campus day.',
    'No wahala, go well. Hail me when you reach.',
  ],
  football: [
    'Departmental match dey always ginger everybody. The energy for pitch no be here!',
    'Even if na just to watch and shout, count me in for match day.',
    'Our department team strong this semester o, other departments dey fear us small.',
  ],
  hostel: [
    'Hostel life get im own gist every day. How your room dey treat you?',
    'If water or light do anyhow, na patience and bucket strategy be the answer.',
    'Make we keep the room tidy sha, small space but na our palace be that.',
  ],
  data: [
    'Data for this campus na gold o. Manage am well before e finish mid-lecture.',
    'Network dey do anyhow sometimes, but early morning e dey behave.',
    'Chidi na the plug for data and printing if you ever need am quick.',
  ],
};

// Personality-flavoured lines per NPC. These are preferred over the
// generic lines when available, so each friend sounds like themselves.
const NPC_LINES: Record<string, Partial<Record<Category, string[]>>> = {
  blessing: {
    greeting: [
      'Roomieee! How far? You don chop? I dey hostel dey arrange our corner small.',
      'Hey {nick}! My favourite roommate. Wetin be the plan for today?',
    ],
    lecture: [
      'Abeg wake me if I oversleep for that 8am lecture o. Roommate duty na real duty.',
      'We go waka go lecture together tomorrow, no let me waka alone like lost fresher.',
    ],
    test: [
      'Test dey come? Oya roomie, make we do small revision for room tonight, then early sleep.',
      'No fear, {nick}. I go quiz you for hostel, you go quiz me back. Team work!',
    ],
    assignment: [
      'Bring the assignment come room, make we spread books for floor and finish am together.',
      'Assignment wahala again? No worry, I get extra pen and plenty ginger.',
    ],
    food: [
      'I just dey think of food sef! Make we go cafeteria together, roomie outing.',
      'If you dey hungry, I get small garri and groundnut for room o. Emergency ration!',
    ],
    money: [
      'Allowance don land? Roomie tax na one meat pie o, I no dey joke 😄',
      'If money tight this week, we go manage together. Na wetin roommates dey for.',
    ],
    party: [
      'Groove ke? Roomie, we must show face and show style. Wetin you go wear?',
      'Count us in! I don already dey plan our outfit for my head.',
    ],
    help: [
      'Talk to your roomie, {nick}. Anything wey dey bother you, we go face am together.',
      'I dey here, no dey carry wahala alone for head. Wetin happen?',
    ],
    thanks: [
      'Ah roomie, no dey thank me like stranger o. We be family now.',
      'Anytime! Tomorrow na your turn to help me, na so e dey go.',
    ],
    bye: [
      'Bye roomie! No stay out too late o, I go dey wait for gist when you return.',
      'Go well, {nick}. Lock door when you comot abeg!',
    ],
    football: [
      'Match day na for ginger and fine pictures. I go come shout for our department!',
      'I no sabi ball well, but my shouting game strong. Count me in as supporter.',
    ],
    hostel: [
      'Our room na small palace o. If we arrange am well, everybody go dey envy us.',
      'Hostel gist full ground today, wait make you return, I go download everything.',
      'Water matter: fetch early morning, na the secret. I go wake you.',
    ],
    data: [
      'My data don almost finish o, roomie abeg hotspot me small make I submit this thing.',
      'Chidi sell me data yesterday, e cheap well-well. I go give you im number.',
    ],
  },
  tunde: {
    greeting: [
      'Guyyy {nick}! How far na? You don survive another campus day?',
      'How body, my coursemate! Wetin dey sup?',
    ],
    lecture: [
      'That 8am lecture still dey pain me, but we go show. I go save you seat, no worry.',
      'Check timetable again o, I hear say venue don change. Adaeze go confirm for group.',
    ],
    test: [
      'Impromptu test fit land anytime o. Make we dey read small small after lecture.',
      'Past questions dey my hand already. I go send you, we go hammer am together.',
    ],
    assignment: [
      'Assignment deadline dey near o. Make we divide the work, e go quick finish.',
      'I don start my own small. Bring yours make we compare notes for faculty.',
    ],
    food: [
      'Guy, hunger dey wire me. Cafeteria or that mama put near gate? Choose one make we move.',
      'After lecture na food be the real lecture. I no fit concentrate on empty belle.',
    ],
    money: [
      'Broke season dey humble everybody, guy. We go manage till allowance show.',
      'If na small urgent thing, talk. Coursemate no dey leave coursemate stranded.',
    ],
    party: [
      'Groove dey? Omo count me in, books don tire me small.',
      'Hangout go sweet o. Make we gather the whole coursemate crew.',
    ],
    help: [
      'Talk to me, guy. Course wahala or life wahala, we go reason am together.',
      'No dey suffer in silence o. Wetin dey happen?',
    ],
    thanks: [
      'No mention, guy. Na coursemate code be that.',
      'Anytime, {nick}. You sef don help me before, na turn by turn.',
    ],
    bye: [
      'Later guy! No forget tomorrow lecture o, 8am no dey smile.',
      'Bye bye! Hail me when you reach hostel.',
    ],
    football: [
      'Departmental match Friday o! We must ginger Seun and the boys well-well.',
      'I fit no be star player, but my support loud pass speaker.',
    ],
    hostel: [
      'Hostel life na survival of the smartest. How your room dey be?',
      'If light go, na gist for corridor till NEPA remember us.',
    ],
    data: [
      'Data don finish again? Chidi get better deal, make I connect you.',
      'Portal registration chop my data finish. Campus network no dey help matter.',
    ],
  },
  amara: {
    greeting: [
      'Hi {nick}! How are you settling in? Campus don dey feel like home small small?',
      'Hey hey! I just dey comot library. Wetin dey happen?',
    ],
    lecture: [
      'I get the lecture notes from last class if you need am. I fit share my copy.',
      'Venue change don confuse plenty people. Na Lecture Hall B now, no be A again.',
    ],
    test: [
      'I collect past questions from library yesterday. Make we practise together this weekend?',
      'Test no go catch us unaware. Small revision group go help everybody.',
    ],
    assignment: [
      'For the assignment, the lecturer like proper references. I go show you the format.',
      'Make we start early so we fit proofread before submission. Rush work dey spoil marks.',
    ],
    food: [
      'Library hunger na real thing. Make we break small, go chop, then continue reading.',
      'Temi don show me one sweet food spot. I go carry you go there one day.',
    ],
    money: [
      'Budgeting na skill o. I dey track my spending for small notebook, e dey help.',
      'If money tight, library get free resources so you no need buy every textbook.',
    ],
    party: [
      'Hangout sounds fun! Ngozi sabi organise better events, e go sweet.',
      'I dey come o, but make we finish reading first so conscience clear.',
    ],
    help: [
      'Of course I fit help. Na course matter or campus matter? Talk to me.',
      'No shame to ask o, {nick}. Everybody learn by asking.',
    ],
    thanks: [
      'You’re so welcome! Happy to help, always.',
      'Anytime, {nick}. Na wetin coursemates dey for.',
    ],
    bye: [
      'Bye! See you for lecture tomorrow, come early o.',
      'Take care, {nick}. Message me if anything come up.',
    ],
    football: [
      'I go come watch the match o, departmental pride na serious thing.',
      'Seun and the team dey train hard. Friday go loud!',
    ],
    hostel: [
      'Hostel gist dey always plenty. Hope your roommate dey treat you well?',
      'Blessing na good roommate, you lucky o. Some people no get that luck.',
    ],
    data: [
      'Library wifi dey work better for morning. Na there I dey download my materials.',
      'If data wahala, Chidi printing shop dey near hostel, e quick well-well.',
    ],
  },
  chidi: {
    greeting: [
      'My person {nick}! How market? Chidi dey at your service, as always.',
      'Boss! Wetin you need today? Data, printing, anything — I get am.',
    ],
    lecture: [
      'Lecture materials? I fit print your handouts sharp-sharp, student price, no long talk.',
      'Timetable wahala no be my department o, but printing the timetable na my work!',
    ],
    test: [
      'Test dey come? Past questions printing na my specialty. Bring am, I go bind am fine.',
      'No fear test, my person. Read well, and if you need materials printed, Chidi dey.',
    ],
    assignment: [
      'Assignment submission? I go print and spiral-bind am make e look like A-material.',
      'Type am finish, send give me, I go deliver am before deadline. Hustle no dey sleep.',
    ],
    food: [
      'Chop first o, hustle need fuel. Cafeteria rice plus my data bundle — complete package!',
      'Temi na food plug, me na everything-else plug. Between us, you covered.',
    ],
    money: [
      'Money tight? My person, I fit give you student discount, pay small small. We go arrange am.',
      'Allowance don land? Invest small for data bundle, e go save you money later, trust Chidi.',
      'Broke no be permanent address o. Manage today, tomorrow fit better.',
    ],
    party: [
      'Party dey? I fit supply drinks and small chops at better price. Business plus groove!',
      'Count me in o, even hustler need enjoy small. Where the venue dey?',
    ],
    help: [
      'Talk to Chidi, my person. If na campus matter, I sabi person wey sabi person.',
      'Anything you need, just hail me. If I no get am, I go find am for you.',
    ],
    thanks: [
      'Na you thank pass, my person! Customer satisfaction na my logo.',
      'Anytime boss. Tell your friends say Chidi na correct plug o.',
    ],
    bye: [
      'Go well, my person! Remember, Chidi dey one message away.',
      'Later boss! Data finish, printing need — you know who to call.',
    ],
    football: [
      'Match day I go dey sell cold drinks for pitch side. Support plus hustle!',
      'Seun team go win Friday, I don already bet my small change for head.',
    ],
    hostel: [
      'Hostel need anything? Extension box, bucket, padlock — Chidi get am for store.',
      'Room no complete without small fan o. I get better one, student price.',
    ],
    data: [
      'Data na my main ministry! Tell me your network, I go load you sharp-sharp, cheaper than bank.',
      'Phone wahala? Charger, cable, screen guard — all dey. Chidi no dey carry last.',
      'Printing, photocopy, lamination — bring am come, I go do am while you wait.',
    ],
  },
  fatima: {
    greeting: [
      'Sannu {nick}, welcome. How is your day going so far?',
      'Hello, good to hear from you. I hope campus is treating you kindly.',
    ],
    lecture: [
      'I take notes carefully in lecture; you are welcome to compare with mine anytime.',
      'Arriving a little early helps you settle before the lecturer begins. It makes a difference.',
    ],
    test: [
      'For tests, steady reading beats panic. Let us revise one topic at a time, calmly.',
      'Past questions are in the library. I can show you where they keep them.',
    ],
    assignment: [
      'Start the assignment with an outline first; the writing becomes much easier after that.',
      'The library has good references for this topic. I will save you a seat.',
    ],
    food: [
      'Please remember to eat properly, even on busy days. Health comes first.',
      'There is a quiet spot near the cafeteria where we can eat and rest small.',
    ],
    money: [
      'Managing money as a student takes patience. A small weekly plan helps a lot.',
      'If things are tight, the library resources are free — use them well.',
    ],
    party: [
      'A small hangout sounds nice. Balance is important; rest is part of learning too.',
      'I may come for a little while. It is good to know our classmates better.',
    ],
    help: [
      'Of course, I am happy to help. Tell me where it is confusing you.',
      'No question is too small, {nick}. We are all learning together.',
    ],
    thanks: [
      'You are most welcome. I am glad it helped.',
      'Anytime. Helping each other is how we all succeed.',
    ],
    bye: [
      'Goodbye for now, take care of yourself.',
      'See you soon, {nick}. Rest well.',
    ],
    football: [
      'I will come and support our department on Friday. Team spirit matters.',
      'Seun trains the team well. I hope they win, in sha Allah.',
    ],
    hostel: [
      'A calm room helps the mind rest. I hope your hostel space is peaceful.',
      'Early mornings in the hostel are the quietest — good for reading and reflection.',
    ],
    data: [
      'The library wifi is reliable in the morning for downloading materials.',
      'Save your data for important things; offline notes help a lot.',
    ],
  },
  seun: {
    greeting: [
      'Omo {nick}! How far, champion? You don ready for Friday match?',
      'My guy! Energy full ground today. Wetin dey sup?',
    ],
    lecture: [
      'Lecture first, ball later — na the discipline be that. Even captain dey attend class.',
      '8am lecture na like early morning training. We go survive am, no worry.',
    ],
    test: [
      'Test na like match: prepare well, no fear opponent. We go pass am together.',
      'After training I dey revise small. Body fit, brain fit — complete package.',
    ],
    assignment: [
      'Assignment deadline na final whistle o, no extra time. Start am early, champion.',
      'Teamwork for assignment sef: divide am, everybody do im part, we win together.',
    ],
    food: [
      'Athlete need fuel o! Rice and plenty protein, na the secret.',
      'After training, cafeteria jollof dey taste like trophy. Make we go chop.',
    ],
    money: [
      'Money fit tight, but team dey support each other. Talk if e serious, champion.',
      'Allowance manage well o, boots and transport no dey buy themselves.',
    ],
    party: [
      'After Friday match, celebration dey sure if we win. Groove plus victory sweet pass!',
      'Hangout dey, count the captain in. Team bonding na part of winning.',
    ],
    help: [
      'Talk to your captain, {nick}. On pitch or off pitch, I dey for my people.',
      'No wahala wey team no fit solve together. Wetin happen?',
    ],
    thanks: [
      'Na team work, champion. Anytime!',
      'You welcome o. Friday make you come shout for us, na your own support be that.',
    ],
    bye: [
      'Later, champion! Rest well, tomorrow na another training day.',
      'Bye {nick}! No forget Friday match o, we need your voice for pitch.',
    ],
    football: [
      'Friday departmental match na big one o! We don train well, victory dey come.',
      'You sabi ball? Come training make we see your skills, squad get space.',
      'Our defence solid, attack sharp. Other department don dey fear already!',
    ],
    hostel: [
      'Rest for hostel important o, body need recovery after training.',
      'Hostel boys dey ginger me every match day. That support dey push us.',
    ],
    data: [
      'I dey use data watch match highlights, na my own tutorial be that.',
      'Chidi na my data plug o, e no dey disappoint captain.',
    ],
  },
  ngozi: {
    greeting: [
      'Hello {nick}! Great to hear from you. How is campus life treating you?',
      'Hey! Ngozi here. You don hear about the freshers’ hangout? E go sweet o.',
    ],
    lecture: [
      'If lecture venue change confuse you, association office fit help confirm. Just ask me.',
      'Attendance matter o, lecturers dey notice. Show face for class, e dey pay later.',
    ],
    test: [
      'Association dey organise tutorial before tests. I go send you the schedule.',
      'No panic about test; our tutorial sessions go cover the tough topics.',
    ],
    assignment: [
      'Group assignment? Association get study groups wey fit help. Make I connect you.',
      'Deadline dey near, but organised plan go finish am. I fit help you structure am.',
    ],
    food: [
      'Hangout small chops don set o — puff puff, samosa, everything. Come hungry!',
      'Cafeteria queue fit long, but event food na my department. I dey plan am well.',
    ],
    money: [
      'Departmental dues na small money wey dey fund our events. Pay early make wahala no dey.',
      'If money tight, talk to association welfare — we dey support our students quietly.',
    ],
    party: [
      'Ehen! Freshers’ hangout na my baby o. Music, games, small chops — you must come!',
      'Event planning dey my blood. This one go be the best hangout this semester, trust me.',
    ],
    help: [
      'That na wetin association dey for. Tell me the issue, I go follow am up properly.',
      'No dey struggle alone, {nick}. My office door open for students.',
    ],
    thanks: [
      'You’re welcome! Serving students na my joy.',
      'Anytime, {nick}. See you for the hangout o!',
    ],
    bye: [
      'Bye for now! No forget hangout this week o.',
      'Take care, {nick}. Association dey here if you need anything.',
    ],
    football: [
      'Association go support the team Friday with banners and ginger. Departmental pride!',
      'Seun and the boys deserve full crowd. Make we show up for them.',
    ],
    hostel: [
      'Hostel wahala? Association fit escalate serious issues to management. Talk to me.',
      'A good roommate like Blessing na blessing true-true. You lucky o.',
    ],
    data: [
      'Association announcements dey for group chat, so keep small data always o.',
      'Chidi dey help us print event flyers. Correct guy, fair price.',
    ],
  },
  ibrahim: {
    greeting: [
      'Good day, {nick}. I hope you are settling in well.',
      'Hello. It is good to hear from you. How are your studies going?',
    ],
    lecture: [
      'I find it helps to read the topic briefly before lecture; the class then makes more sense.',
      'Lecture Hall B, ground floor. Arriving early gives you a good seat and a calm mind.',
    ],
    test: [
      'Quiet, steady revision is the secret. The library before 10am is perfect for it.',
      'Past questions reveal the pattern of a course. Study them thoughtfully, not fearfully.',
    ],
    assignment: [
      'Break the assignment into small parts and do one each day. It will not overwhelm you.',
      'Good references strengthen any assignment. The library catalogue is your friend.',
    ],
    food: [
      'Do not skip meals for reading; a tired body makes a tired mind.',
      'A light meal and a short rest can restore your focus completely.',
    ],
    money: [
      'A simple budget, written down, brings peace of mind. Small discipline, big difference.',
      'Many textbooks are in the library already; you need not buy everything.',
    ],
    party: [
      'I may attend briefly. Knowing one’s classmates is also part of university life.',
      'Balance matters. A little celebration after hard work is healthy.',
    ],
    help: [
      'I am glad to help. Show me the part that is unclear, and we will go slowly.',
      'Asking questions is wisdom, not weakness. What is troubling you?',
    ],
    thanks: [
      'You are welcome. I am pleased it was useful.',
      'Anytime, {nick}. Knowledge grows when it is shared.',
    ],
    bye: [
      'Goodbye, and take care. See you in class.',
      'Rest well, {nick}. Tomorrow is another chance to learn.',
    ],
    football: [
      'I will watch on Friday. There is discipline in sport that I respect.',
      'Seun leads the team with character. I hope they do well.',
    ],
    hostel: [
      'A quiet corner in the hostel can become a fine place for reflection.',
      'Respect between roommates makes hostel life peaceful for everyone.',
    ],
    data: [
      'Download your materials on library wifi and read offline; it saves data and distraction.',
      'A phone is a tool. Use it for learning first, and it will serve you well.',
    ],
  },
  temi: {
    greeting: [
      '{nick}!! How far? You don chop today? Answer carefully o, I dey monitor.',
      'Heyyy! Na your food plug be this. Wetin we dey chop today?',
    ],
    lecture: [
      'Lecture long today o, my belle dey sing for class. After class na cafeteria straight!',
      'I pack small snack for lecture break. Brain need fuel to follow lecturer.',
    ],
    test: [
      'Test preparation plus good food na combo. I go bring small chops for revision session.',
      'No read on empty belle o, {nick}. Chop first, then past questions go enter well.',
    ],
    assignment: [
      'Assignment marathon need snacks. I don stock puff puff for the group session.',
      'We go finish the assignment, then celebrate with suya. Motivation na key!',
    ],
    food: [
      'Ehen, my department! Cafeteria jollof today, or mama put rice and stew? I get full menu for head.',
      'Hunger no suppose catch my friend o. Make we move now-now, queue dey grow.',
      'Their party rice dey slap, no cap. Add small coleslaw and cold drink — heaven!',
    ],
    money: [
      'Food budget na sacred budget o. Even when money tight, we go find affordable chop.',
      'Mama put near gate cheap and sweet. I go show you how to chop well on small money.',
    ],
    party: [
      'Party without small chops na meeting o. I go make sure food full ground!',
      'Hangout dey? Count me in, and I dey bring my appetite plus extra gist.',
    ],
    help: [
      'Talk to Temi, {nick}. If na hunger wahala or life wahala, we go solve am over food.',
      'I dey here for you. First make we chop small, then reason the matter calmly.',
    ],
    thanks: [
      'Anytime, my person! Next time na your turn to buy me meat pie o 😄',
      'You welcome! Food friends na forever friends.',
    ],
    bye: [
      'Bye {nick}! No skip dinner o, I go ask you tomorrow.',
      'Later! If hunger catch you for night, you know who to call.',
    ],
    football: [
      'Match day snacks na my contribution o. Supporters need fuel to shout!',
      'Seun team go win, then we celebrate with jollof. Perfect Friday plan.',
    ],
    hostel: [
      'Hostel cooking gist dey sweet, but cafeteria still be my headquarters.',
      'Keep small emergency garri for room o. Midnight hunger no dey give notice.',
    ],
    data: [
      'My data dey finish for food videos, I no go lie. Chidi bundle dey save me.',
      'Phone for ordering food and data for gist — both important, abeg.',
    ],
  },
};

// Fallback gist when no keyword matches — still in each NPC's voice.
const NPC_FALLBACK: Record<string, string[]> = {
  blessing: [
    'Ehen, tell me more o. Roomie gist na my favourite gist.',
    'Hmm, I hear you. When you return hostel, we go reason am well.',
    'Na so campus be o. Anyway, you don chop? Priorities, roomie!',
  ],
  tunde: [
    'Guy, na so e be o. Campus life no dey ever dull.',
    'I hear you well-well. Make we reason am after lecture.',
    'Omo, gist plenty. Hail me when you free make we talk proper.',
  ],
  amara: [
    'Interesting! Tell me more when we see for faculty.',
    'I understand o. Campus get plenty layers like that.',
    'Hmm, make we talk am for library later, I wan hear full story.',
  ],
  chidi: [
    'My person, I hear you. Anything wey you need join am, Chidi dey.',
    'Na so business and campus be o. We go manage am, no worry.',
    'Correct talk. By the way, data bundle still dey o, just saying 😄',
  ],
  fatima: [
    'I understand. Take it one step at a time, {nick}.',
    'That is thoughtful. Let us talk more when we meet at the library.',
    'Hmm, small small, everything will become clearer.',
  ],
  seun: [
    'Omo, na so e be. We move regardless, champion!',
    'I hear you. Friday match go clear our head small.',
    'Team spirit go carry us through anything, trust me.',
  ],
  ngozi: [
    'I hear you, and association dey take student matters serious. Tell me more.',
    'Interesting o. Make we discuss am for Student Centre this week.',
    'Na exactly why we dey organise hangouts — make everybody connect and talk.',
  ],
  ibrahim: [
    'I see. Reflection helps; give it a little time and thought.',
    'That is worth considering carefully. We can discuss it after class.',
    'Hmm. Small, steady steps usually reveal the answer.',
  ],
  temi: [
    'Ehen?! Gist me more o, but make we chop while we talk.',
    'I hear you, {nick}. Food first, then full analysis.',
    'Na so campus be. Anyway, cafeteria menu today sweet o, just saying.',
  ],
};

const GENERIC_FALLBACK: string[] = [
  'I hear you, {nick}. Tell me more o.',
  'Na so campus life be. We go manage am together.',
  'Hmm, interesting. Make we talk am proper when we see.',
];

export function npcReply(npcId: string, playerText: string, nickname: string): string {
  const category = detectCategory(playerText);
  if (category === null) {
    const pool = NPC_FALLBACK[npcId] ?? GENERIC_FALLBACK;
    return fill(pick(pool), nickname);
  }
  const specific = NPC_LINES[npcId]?.[category];
  // Prefer the NPC's own voice most of the time, but mix in generic lines
  // so repeat chats don't feel identical.
  if (specific && specific.length > 0 && Math.random() < 0.7) {
    return fill(pick(specific), nickname);
  }
  return fill(pick(GENERIC_LINES[category]), nickname);
}

// ------------------------------------------------------------ group reply

const GROUP_SENDERS = ['classrep', 'tunde', 'amara', 'fatima', 'ibrahim', 'ngozi'] as const;

const GROUP_LINES: Record<string, string[]> = {
  test: [
    'Test ke?? When dem announce am? 😭',
    'No panic everybody, past questions dey library. Make we revise together.',
    'Impromptu test na lecturer favourite surprise o. Read small every day abeg.',
    'I go drop revision notes here tonight, make everybody benefit.',
  ],
  lecture: [
    'Lecture na Lecture Hall B o, no go wrong venue again 😅',
    '8am lecture still dey pain me but we go show.',
    'Adaeze abeg confirm venue, timetable dey confuse person.',
    'I go reach early save seats for our corner.',
  ],
  assignment: [
    'Assignment deadline dey near o, who don start?',
    'Make we form small group finish am together, e go quick.',
    'Check submission format well o, lecturer dey strict.',
    'I fit share my outline if e go help anybody.',
  ],
  party: [
    'Groove dey?? Count me in abeg! 🎉',
    'Freshers hangout go sweet o, Ngozi don plan am well.',
    'After all this reading, we deserve small enjoyment.',
    'Who dey bring small chops? Asking for myself 😄',
  ],
  food: [
    'Cafeteria jollof today na top tier, no cap.',
    'Hunger dey wire me for this group chat sef 😭',
    'Mama put near gate cheap today o, make una hurry.',
    'After lecture na food be next agenda, agreed?',
  ],
  greeting: [
    'How far everybody! 👋',
    'Good day my people, hope una dey well.',
    'Welcome welcome! Na better department una enter o.',
  ],
  help: [
    'Talk am here, somebody for group go sabi the answer.',
    'No shame o, we all dey learn together.',
    'Adaeze fit help confirm that one, she dey always get update.',
  ],
  money: [
    'Departmental dues reminder dey come o, make una plan.',
    'Allowance season dey humble everybody, we go survive.',
    'Budget small small my people, semester long.',
  ],
  football: [
    'Friday match o! Departmental pride on the line ⚽',
    'Seun and the boys go deliver, I trust them.',
    'Make everybody come support, crowd dey ginger players.',
  ],
  data: [
    'Chidi na data plug o, im price better pass bank.',
    'Library wifi dey work for morning, use am download materials.',
    'Network dey do anyhow today sha.',
  ],
  hostel: [
    'Hostel water matter na morning strategy o.',
    'Light don go again? NEPA no dey ever surprise me.',
    'Roommate gist full everywhere today 😂',
  ],
  thanks: [
    'You welcome o! Na group work be that.',
    'Anytime! Na why we get class group.',
    'We rise by lifting others, my people 🙏',
  ],
  bye: [
    'Later everybody! Rest well o.',
    'Bye bye, see una for lecture tomorrow.',
    'Go well my people 👋',
  ],
  default: [
    '😂😂😂',
    'True talk o.',
    'Na so e be for this campus sha.',
    'Gist full ground today, I dey enjoy this group.',
    'Omo, una no go kill me for this group 😂',
    'Facts! I agree well-well.',
    'Make we reason am for lecture tomorrow.',
    'This department na family o, I love am here.',
  ],
};

export function groupReply(playerText: string): SeedMsg[] {
  const category = detectCategory(playerText) ?? 'default';
  const lines = GROUP_LINES[category] ?? GROUP_LINES.default;
  const count = Math.random() < 0.6 ? 2 : 1;
  if (count === 1) {
    return [{ from: pick(GROUP_SENDERS), text: pick(lines) }];
  }
  const [senderA, senderB] = pickTwo(GROUP_SENDERS);
  const [lineA, lineB] = pickTwo(lines);
  return [
    { from: senderA, text: lineA },
    { from: senderB, text: lineB },
  ];
}

// --------------------------------------------------------- ambient group

export const GROUP_AMBIENT: SeedMsg[] = [
  {
    from: 'classrep',
    text: 'Reminder my people: first lecture na Monday 8am, Lecture Hall B. Come early o, seats dey finish quick!',
  },
  {
    from: 'tunde',
    text: '8am on Monday sha… who design this timetable abeg 😭',
  },
  {
    from: 'classrep',
    text: 'Venue change alert: Wednesday class don move from Lecture Hall A to Lecture Hall B. No go wrong place o!',
  },
  {
    from: 'amara',
    text: 'Past questions for our core courses dey library now. I fit show anybody where dem keep am.',
  },
  {
    from: 'classrep',
    text: 'Course registration deadline na end of next week. If portal dey worry you, try early morning when network calm.',
  },
  {
    from: 'fatima',
    text: 'Tutorial session for the tough topic na Thursday for library, 4pm. Everybody welcome, no question too small.',
  },
  {
    from: 'ngozi',
    text: 'Freshers hangout reminder! Student Centre this week — games, music and small chops. Come meet your department family 🎉',
  },
  {
    from: 'classrep',
    text: 'Departmental dues payment don start. Pay early make receipt wahala no follow you reach exam period.',
  },
  {
    from: 'ibrahim',
    text: 'A lost ID card was found near the faculty building. If it is yours, please see the departmental office to claim it.',
  },
  {
    from: 'tunde',
    text: 'Who get lecture notes from yesterday? My pen die mid-class, na so I take miss half the gist 😅',
  },
  {
    from: 'amara',
    text: 'I get the notes, Tunde. I go drop pictures here this evening for everybody.',
  },
  {
    from: 'classrep',
    text: 'Assignment deadline reminder: submission na Friday by 4pm for departmental office. No African time o!',
  },
  {
    from: 'fatima',
    text: 'Library go open extra hours this week for test preparation. Quiet floor na upstairs.',
  },
  {
    from: 'ngozi',
    text: 'Departmental football match na Friday for sports complex. Make we show up loud for Seun and the team ⚽',
  },
  {
    from: 'ibrahim',
    text: 'For new students: the departmental office handles registration issues. They are kindest before noon.',
  },
  {
    from: 'classrep',
    text: 'Well done everybody for first week o! Freshers, una dey do well. Anything confuse you, my DM open.',
  },
];
