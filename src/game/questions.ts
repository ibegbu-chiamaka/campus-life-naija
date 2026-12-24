export interface QuizQuestion {
  id: string;
  course: string;
  q: string;
  options: [string, string, string, string];
  answer: number;
  explain: string;
}

export const QUESTION_BANKS: Record<string, QuizQuestion[]> = {
  "Computer Science": [
    { id: "csc-001", course: "CSC 101", q: "What does CPU stand for?", options: ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Control Processing Utility"], answer: 0, explain: "CPU stands for Central Processing Unit, the main processor in a computer." },
    { id: "csc-002", course: "CSC 101", q: "What is the decimal value of the binary number 1010?", options: ["8", "10", "12", "5"], answer: 1, explain: "Binary 1010 equals 8 + 2, which is 10 in decimal." },
    { id: "csc-003", course: "CSC 101", q: "Which of these is an input device?", options: ["Monitor", "Printer", "Keyboard", "Speaker"], answer: 2, explain: "A keyboard sends data into the computer, so it is an input device." },
    { id: "csc-004", course: "CSC 101", q: "What is RAM mainly used for?", options: ["Power supply", "Permanent file archive", "Network connection", "Temporary working storage"], answer: 3, explain: "RAM temporarily holds data and programs that the computer is currently using." },
    { id: "csc-005", course: "CSC 101", q: "What does HTML stand for?", options: ["HighText Machine Language", "HyperText Markup Language", "Hyperlink Text Mode Language", "Home Tool Markup Language"], answer: 1, explain: "HTML stands for HyperText Markup Language and structures web page content." },
    { id: "csc-006", course: "CSC 101", q: "What is an algorithm?", options: ["A computer virus", "A type of hardware", "A step-by-step procedure for solving a problem", "A programming language"], answer: 2, explain: "An algorithm is a clear sequence of steps for completing a task or solving a problem." },
    { id: "csc-007", course: "CSC 101", q: "How many bits are in one byte?", options: ["4", "8", "16", "32"], answer: 1, explain: "One byte is made up of 8 bits." },
    { id: "csc-008", course: "CSC 101", q: "What is CSS mainly used for on a web page?", options: ["Storing database records", "Styling and laying out the page", "Running server hardware", "Encrypting passwords"], answer: 1, explain: "CSS controls the appearance and layout of web page content." },
    { id: "csc-009", course: "CSC 101", q: "Which of these is an operating system?", options: ["Microsoft Word", "Google Chrome", "Linux", "Adobe Photoshop"], answer: 2, explain: "Linux is an operating system that manages computer hardware and software." },
    { id: "csc-010", course: "CSC 101", q: "What is the main purpose of an IP address?", options: ["To identify a device on a network", "To increase screen brightness", "To store files permanently", "To convert AC power to DC power"], answer: 0, explain: "An IP address identifies a device so data can be routed to it on a network." },
  ],
  "Medicine & Surgery": [
    { id: "med-001", course: "ANA 101", q: "Which is the largest organ of the human body?", options: ["Liver", "Skin", "Heart", "Lung"], answer: 1, explain: "The skin is the largest organ of the human body." },
    { id: "med-002", course: "PHS 101", q: "What is the main function of the heart?", options: ["To produce insulin", "To filter urine", "To pump blood around the body", "To digest food"], answer: 2, explain: "The heart pumps blood around the body to deliver oxygen and nutrients." },
    { id: "med-003", course: "PHS 101", q: "Which molecule in red blood cells carries oxygen?", options: ["Haemoglobin", "Insulin", "Collagen", "Keratin"], answer: 0, explain: "Haemoglobin in red blood cells binds and carries oxygen." },
    { id: "med-004", course: "PHS 101", q: "Which temperature is closest to normal human core body temperature?", options: ["33 degrees Celsius", "37 degrees Celsius", "40 degrees Celsius", "42 degrees Celsius"], answer: 1, explain: "Normal human core body temperature is about 37 degrees Celsius." },
    { id: "med-005", course: "ANA 101", q: "Which organ produces insulin?", options: ["Liver", "Spleen", "Pancreas", "Kidney"], answer: 2, explain: "The pancreas produces insulin, which helps regulate blood glucose." },
    { id: "med-006", course: "ANA 101", q: "Where is the femur located?", options: ["Upper arm", "Thigh", "Forearm", "Chest"], answer: 1, explain: "The femur is the long bone of the thigh." },
    { id: "med-007", course: "ANA 101", q: "What is the main role of DNA?", options: ["To carry genetic instructions", "To pump blood", "To produce bile", "To contract muscles"], answer: 0, explain: "DNA carries the genetic instructions for the development and functioning of the body." },
    { id: "med-008", course: "PHS 101", q: "What happens in the alveoli of the lungs?", options: ["Blood is filtered", "Nutrients are absorbed", "Gas exchange takes place", "Hormones are produced"], answer: 2, explain: "Oxygen and carbon dioxide are exchanged between air and blood in the alveoli." },
    { id: "med-009", course: "PHS 101", q: "What is a main role of vitamin D in the body?", options: ["Blood clotting", "Calcium absorption and bone health", "Night vision", "Oxygen transport"], answer: 1, explain: "Vitamin D helps the body absorb calcium, which supports healthy bones." },
    { id: "med-010", course: "PHS 101", q: "Antibiotics are mainly used to treat which type of infection?", options: ["Broken bones", "Viral infections", "Genetic disorders", "Bacterial infections"], answer: 3, explain: "Antibiotics kill or stop the growth of bacteria, so they treat bacterial infections." },
  ],
  "Law": [
    { id: "law-001", course: "LAW 101", q: "What is the supreme law of Nigeria?", options: ["The Criminal Code", "The Constitution", "Customary law", "An Act of the National Assembly"], answer: 1, explain: "The Constitution is the supreme law of Nigeria and other laws must agree with it." },
    { id: "law-002", course: "LAW 101", q: "In a civil case, who is the plaintiff?", options: ["The court clerk", "The judge", "The person who brings the claim", "The police officer"], answer: 2, explain: "The plaintiff is the party who brings a civil claim to court." },
    { id: "law-003", course: "LAW 101", q: "What standard of proof is required in a criminal trial?", options: ["Balance of probabilities", "Beyond reasonable doubt", "Mere suspicion", "Preponderance of evidence"], answer: 1, explain: "In criminal cases the prosecution must prove guilt beyond reasonable doubt." },
    { id: "law-004", course: "LAW 101", q: "In contract law, what is consideration?", options: ["Something of value exchanged by the parties", "A court judgment", "A signature in every contract", "Government approval"], answer: 0, explain: "Consideration is something of value that each party gives in exchange under a contract." },
    { id: "law-005", course: "LAW 101", q: "What is negligence in tort law?", options: ["Intentional harm in every case", "Failure to take reasonable care that causes harm", "Breaking a written contract", "Refusing to testify"], answer: 1, explain: "Negligence is a failure to take reasonable care that results in harm to another person." },
    { id: "law-006", course: "LAW 101", q: "What does the doctrine of stare decisis require courts to do?", options: ["Use trial by jury", "Follow precedent", "Ignore earlier cases", "Allow automatic appeals"], answer: 1, explain: "Stare decisis means courts should follow decisions made in earlier similar cases." },
    { id: "law-007", course: "LAW 101", q: "Which is the highest court in Nigeria?", options: ["Federal High Court", "Court of Appeal", "Supreme Court", "Magistrates Court"], answer: 2, explain: "The Supreme Court is the highest court in Nigeria." },
    { id: "law-008", course: "LAW 101", q: "In which chapter of the 1999 Constitution of Nigeria are fundamental rights contained?", options: ["Chapter II", "Chapter IV", "Chapter VI", "Chapter I"], answer: 1, explain: "Fundamental rights are contained in Chapter IV of the 1999 Constitution." },
    { id: "law-009", course: "LAW 101", q: "What does mens rea mean in criminal law?", options: ["Guilty act", "Guilty mind", "Court order", "Legal remedy"], answer: 1, explain: "Mens rea refers to the guilty mind or mental state behind a crime." },
    { id: "law-010", course: "LAW 101", q: "What is defamation?", options: ["Theft of property", "Breach of contract", "A false statement that harms a person's reputation", "Trespass to land"], answer: 2, explain: "Defamation is a false statement that damages a person's reputation." },
  ],
  "Economics": [
    { id: "eco-001", course: "ECO 101", q: "Other things being equal, when the price of a good rises, quantity demanded usually does what?", options: ["Increases", "Falls", "Stays exactly the same", "Immediately becomes zero"], answer: 1, explain: "The law of demand states that quantity demanded falls as price rises, other things equal." },
    { id: "eco-002", course: "ECO 101", q: "What does GDP measure?", options: ["The total value of final goods and services produced within a country in a period", "The total amount of money in banks", "The value of all imports only", "The number of people employed"], answer: 0, explain: "GDP measures the total value of final goods and services produced within a country over a period." },
    { id: "eco-003", course: "ECO 101", q: "What is inflation?", options: ["A general rise in the price level", "A fall in all prices", "A rise in unemployment only", "An increase in exports"], answer: 0, explain: "Inflation is a general and sustained rise in the overall price level." },
    { id: "eco-004", course: "ECO 101", q: "What is opportunity cost?", options: ["The money price of a good", "The next best alternative forgone", "The total cost of all choices", "The tax paid on a good"], answer: 1, explain: "Opportunity cost is the value of the next best alternative given up when a choice is made." },
    { id: "eco-005", course: "ECO 101", q: "What is a monopoly market structure?", options: ["Many sellers", "Two sellers", "A single seller", "No sellers"], answer: 2, explain: "A monopoly exists when there is only one seller of a product." },
    { id: "eco-006", course: "ECO 101", q: "Fiscal policy refers to government use of what?", options: ["Money supply by the central bank", "Government spending and taxation", "Exchange rates only", "Private saving"], answer: 1, explain: "Fiscal policy uses government spending and taxation to influence the economy." },
    { id: "eco-007", course: "ECO 101", q: "Which institution is Nigeria's central bank?", options: ["First Bank", "Bank of Industry", "Nigerian Exchange", "Central Bank of Nigeria"], answer: 3, explain: "The Central Bank of Nigeria is Nigeria's central bank." },
    { id: "eco-008", course: "ECO 101", q: "What does scarcity mean in economics?", options: ["Unlimited resources", "Limited resources relative to human wants", "No need to make choices", "Excess supply of every good"], answer: 1, explain: "Scarcity means resources are limited while human wants are effectively unlimited." },
    { id: "eco-009", course: "ECO 101", q: "What is frictional unemployment?", options: ["Unemployment while workers are between jobs", "Unemployment caused only by recession", "Unemployment at the end of seasonal farm work", "Unemployment because skills are obsolete"], answer: 0, explain: "Frictional unemployment occurs when workers are temporarily between jobs." },
    { id: "eco-010", course: "ECO 101", q: "Demand is described as elastic when what happens?", options: ["Price never changes", "Quantity demanded stays fixed", "Quantity demanded changes relatively strongly when price changes", "Supply always equals demand"], answer: 2, explain: "Elastic demand means quantity demanded responds relatively strongly to a price change." },
  ],
  "Mass Communication": [
    { id: "mac-001", course: "MAC 101", q: "What is mass communication?", options: ["Writing in a private diary", "Communication to a large, dispersed audience through media", "A private phone call", "Face-to-face chat only"], answer: 1, explain: "Mass communication sends messages to a large and dispersed audience through media channels." },
    { id: "mac-002", course: "MAC 101", q: "What does gatekeeping mean in the media?", options: ["Selling advertisements", "Repairing transmitters", "Selecting and filtering information for publication", "Printing newspapers"], answer: 2, explain: "Gatekeeping is the process of selecting which information is published or broadcast." },
    { id: "mac-003", course: "MAC 101", q: "What is a headline in a news story?", options: ["The caption under a photo", "The main title of the story", "The list of sources", "The page number"], answer: 1, explain: "A headline is the main title that introduces a news story." },
    { id: "mac-004", course: "MAC 101", q: "In communication, what is feedback?", options: ["The audience response to a message", "The first draft of a story", "A printing error", "The price of an advertisement"], answer: 0, explain: "Feedback is the response a receiver gives to a sender's message." },
    { id: "mac-005", course: "MAC 101", q: "What is an editorial in a newspaper?", options: ["A weather report", "An opinion piece expressing the view of the publication", "A sports result", "A classified advertisement"], answer: 1, explain: "An editorial expresses the opinion or position of the newspaper or magazine." },
    { id: "mac-006", course: "MAC 101", q: "Which pair are both broadcast media?", options: ["Radio and television", "Newspaper and magazine", "Billboard and poster", "Book and pamphlet"], answer: 0, explain: "Radio and television are broadcast media because they transmit programmes to audiences." },
    { id: "mac-007", course: "MAC 101", q: "In news values, what does proximity mean?", options: ["A story is very old", "A story has no sources", "A story is near or close to the audience", "A story is in a foreign language"], answer: 2, explain: "Proximity means a news story is more relevant when it happens close to the audience." },
    { id: "mac-008", course: "MAC 101", q: "What is the inverted pyramid style of news writing?", options: ["Background information comes first", "The most important facts come first", "Only quotations are used", "Events are always in chronological order"], answer: 1, explain: "In the inverted pyramid style, the most important facts are presented first." },
    { id: "mac-009", course: "MAC 101", q: "What is the main aim of public relations?", options: ["To build and manage relationships and reputation", "To censor all news", "To sell newspapers only", "To design buildings"], answer: 0, explain: "Public relations builds and manages relationships and reputation between an organisation and its publics." },
    { id: "mac-010", course: "MAC 101", q: "Press freedom generally means the press can do what?", options: ["Own a printing press", "Avoid all laws", "Publish news and opinion without prior government censorship", "Publish falsehoods without any consequence"], answer: 2, explain: "Press freedom generally allows publication without prior government censorship." },
  ],
  "Electrical Engineering": [
    { id: "eee-001", course: "EEE 101", q: "By Ohm's law, voltage V across a resistor equals what?", options: ["I divided by R", "I multiplied by R", "R divided by I", "I plus R"], answer: 1, explain: "Ohm's law states that V equals current multiplied by resistance, V = IR." },
    { id: "eee-002", course: "EEE 101", q: "What is the SI unit of electrical resistance?", options: ["Volt", "Ampere", "Ohm", "Watt"], answer: 2, explain: "Electrical resistance is measured in ohms." },
    { id: "eee-003", course: "EEE 101", q: "What is true of alternating current (AC)?", options: ["It flows in one direction only", "It periodically reverses direction", "It has no frequency", "It cannot be transformed"], answer: 1, explain: "Alternating current periodically reverses its direction of flow." },
    { id: "eee-004", course: "EEE 101", q: "A capacitor stores energy in what form?", options: ["Energy in an electric field", "Magnetic fuel", "Sound waves", "Chemical waste"], answer: 0, explain: "A capacitor stores energy in the electric field between its plates." },
    { id: "eee-005", course: "EEE 101", q: "In a series circuit, the current through each component is what?", options: ["Zero everywhere", "Different in each component", "Present only in the battery", "The same through each component"], answer: 3, explain: "In a series circuit the same current flows through every component." },
    { id: "eee-006", course: "EEE 101", q: "Which formula gives electrical power P?", options: ["P = V divided by I", "P = V multiplied by I", "P = I divided by V", "P = V plus I"], answer: 1, explain: "Electrical power is voltage multiplied by current, P = VI." },
    { id: "eee-007", course: "EEE 101", q: "What does a transformer do?", options: ["Changes the voltage level of AC", "Stores DC charge", "Converts light to sound", "Measures resistance"], answer: 0, explain: "A transformer steps AC voltage up or down." },
    { id: "eee-008", course: "EEE 101", q: "What does a diode mainly do?", options: ["Amplifies all signals", "Stores a large charge", "Generates alternating current", "Allows current mainly in one direction"], answer: 3, explain: "A diode allows current to flow mainly in one direction." },
    { id: "eee-009", course: "EEE 101", q: "What is the SI unit of frequency?", options: ["Hertz", "Ohm", "Volt", "Coulomb"], answer: 0, explain: "Frequency is measured in hertz, meaning cycles per second." },
    { id: "eee-010", course: "EEE 101", q: "What is a short circuit?", options: ["A high-resistance path", "An unintended low-resistance path allowing a large current", "An open switch", "A normal electrical load"], answer: 1, explain: "A short circuit is an unintended low-resistance path that allows excessive current to flow." },
  ],
  "Biochemistry": [
    { id: "bch-001", course: "BCH 101", q: "Which organelle is the main site of ATP production in the cell?", options: ["Ribosome", "Mitochondrion", "Nucleus", "Golgi body"], answer: 1, explain: "The mitochondrion is the main site of ATP production in the cell." },
    { id: "bch-002", course: "BCH 101", q: "Which base is not normally found in DNA?", options: ["Adenine", "Thymine", "Uracil", "Guanine"], answer: 2, explain: "Uracil is found in RNA, while DNA normally contains thymine instead." },
    { id: "bch-003", course: "BCH 101", q: "How does an enzyme speed up a chemical reaction?", options: ["By raising the activation energy", "By lowering the activation energy", "By being used up in the reaction", "By working only in plants"], answer: 1, explain: "Enzymes speed up reactions by lowering the activation energy needed." },
    { id: "bch-004", course: "BCH 101", q: "Glucose is classified as what type of carbohydrate?", options: ["Polysaccharide", "Monosaccharide", "Protein", "Lipid"], answer: 1, explain: "Glucose is a monosaccharide, a simple sugar." },
    { id: "bch-005", course: "BCH 101", q: "Amino acids are the building blocks of what?", options: ["Starch", "DNA", "Fats", "Proteins"], answer: 3, explain: "Amino acids join together to form proteins." },
    { id: "bch-006", course: "BCH 101", q: "At about 25 degrees Celsius, a neutral solution has a pH of what?", options: ["0", "7", "14", "1"], answer: 1, explain: "At about 25 degrees Celsius, a neutral solution has a pH of 7." },
    { id: "bch-007", course: "BCH 101", q: "What is ATP in the cell?", options: ["The genetic code", "An energy-carrying molecule", "A structural protein", "A hormone"], answer: 1, explain: "ATP is the main energy-carrying molecule used to power cell activities." },
    { id: "bch-008", course: "BCH 101", q: "Lipids are generally described as what?", options: ["Easily soluble in water", "Hydrophobic, not readily soluble in water", "Made only of amino acids", "Carriers of the genetic code"], answer: 1, explain: "Lipids are hydrophobic, meaning they do not readily dissolve in water." },
    { id: "bch-009", course: "BCH 101", q: "What is the role of chlorophyll in plants?", options: ["It captures light energy for photosynthesis", "It transports oxygen in blood", "It digests proteins in the stomach", "It forms bone"], answer: 0, explain: "Chlorophyll captures light energy used in photosynthesis." },
    { id: "bch-010", course: "BCH 101", q: "What is denaturation of a protein?", options: ["DNA copies itself", "A cell divides", "The protein loses its normal structure and function", "Glucose is broken down"], answer: 2, explain: "Denaturation is the loss of a protein's normal structure, which usually destroys its function." },
  ],
  "Business Administration": [
    { id: "bus-001", course: "BUS 101", q: "Which set lists the main functions of management?", options: ["Planning, organising, leading and controlling", "Buying, selling and storing only", "Hiring and firing only", "Advertising, pricing and packaging"], answer: 0, explain: "The main management functions are planning, organising, leading and controlling." },
    { id: "bus-002", course: "BUS 101", q: "Marketing is best described as what?", options: ["Advertising only", "Identifying, anticipating and satisfying customer needs", "Keeping financial accounts", "Manufacturing goods"], answer: 1, explain: "Marketing involves identifying, anticipating and satisfying customer needs." },
    { id: "bus-003", course: "BUS 101", q: "In a SWOT analysis, strengths and weaknesses refer to what?", options: ["Internal factors of the organisation", "External factors in the market", "Sales and wages", "Staff and workers"], answer: 0, explain: "Strengths and weaknesses are internal factors, while opportunities and threats are external." },
    { id: "bus-004", course: "BUS 101", q: "A sole proprietorship is a business owned by whom?", options: ["The government", "One person", "Many shareholders", "A cooperative society"], answer: 1, explain: "A sole proprietorship is owned and usually run by one person." },
    { id: "bus-005", course: "BUS 101", q: "At the break-even point, what is true?", options: ["Sales are zero", "Profit is at its maximum", "Costs are zero", "Total revenue equals total cost"], answer: 3, explain: "At break-even, total revenue equals total cost, so there is no profit or loss." },
    { id: "bus-006", course: "BUS 101", q: "Which activities belong mainly to a human resources department?", options: ["Recruitment, training and staff welfare", "Product design only", "Tax collection", "Road construction"], answer: 0, explain: "Human resources handles recruitment, training and staff welfare." },
    { id: "bus-007", course: "BUS 101", q: "In accounting, a liability is what?", options: ["Cash owned by the business", "Profit earned by the business", "An amount owed by the business", "The value of an asset"], answer: 2, explain: "A liability is an amount or obligation owed by a business." },
    { id: "bus-008", course: "BUS 101", q: "What is market segmentation?", options: ["Dividing a market into groups with similar needs", "Setting one price for everyone", "Closing business branches", "Merging two firms"], answer: 0, explain: "Market segmentation divides a market into groups of customers with similar needs." },
    { id: "bus-009", course: "BUS 101", q: "An entrepreneur is someone who does what?", options: ["Avoids all risk", "Organises resources and bears business risk", "Works only for the government", "Only lends money"], answer: 1, explain: "An entrepreneur organises resources to start a business and bears the risk involved." },
    { id: "bus-010", course: "BUS 101", q: "What is a dividend?", options: ["A tax on imports", "A share of profit paid to shareholders", "A manager's salary", "Interest on a loan"], answer: 1, explain: "A dividend is a share of a company's profit paid to its shareholders." },
  ],
  "English & Literary Studies": [
    { id: "eng-001", course: "ENG 101", q: "What is a noun?", options: ["An action word", "A word naming a person, place, thing or idea", "A word describing a verb", "A joining word"], answer: 1, explain: "A noun names a person, place, thing or idea." },
    { id: "eng-002", course: "ENG 101", q: "What is a metaphor?", options: ["A comparison using like or as", "A direct comparison describing one thing as another", "A deliberate exaggeration", "Imitation of a sound"], answer: 1, explain: "A metaphor directly describes one thing as if it were another." },
    { id: "eng-003", course: "ENG 101", q: "Who is the protagonist of a story?", options: ["The main character", "Always the villain", "Always the narrator", "A minor character"], answer: 0, explain: "The protagonist is the main character of a story." },
    { id: "eng-004", course: "ENG 101", q: "Which word is a synonym of begin?", options: ["End", "Start", "Delay", "Avoid"], answer: 1, explain: "Start has a similar meaning to begin, so it is a synonym." },
    { id: "eng-005", course: "ENG 101", q: "What is the simple past tense of go?", options: ["Goes", "Going", "Went", "Go"], answer: 2, explain: "The simple past tense of go is went." },
    { id: "eng-006", course: "ENG 101", q: "Who wrote the play Hamlet?", options: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Chinua Achebe"], answer: 1, explain: "Hamlet was written by William Shakespeare." },
    { id: "eng-007", course: "ENG 101", q: "What is alliteration?", options: ["Repetition of initial consonant sounds in nearby words", "Rhyming at the end of lines", "Words with opposite meanings", "A long speech in a play"], answer: 0, explain: "Alliteration is the repetition of initial consonant sounds in nearby words." },
    { id: "eng-008", course: "ENG 101", q: "What is a stanza?", options: ["A chapter of a novel", "A speech in a play", "A group of lines in a poem", "A sentence in a paragraph"], answer: 2, explain: "A stanza is a group of lines forming a unit in a poem." },
    { id: "eng-009", course: "ENG 101", q: "What does an adjective do?", options: ["Describes a noun or pronoun", "Shows an action", "Replaces a noun", "Connects clauses"], answer: 0, explain: "An adjective describes or gives more information about a noun or pronoun." },
    { id: "eng-010", course: "ENG 101", q: "What is the theme of a literary work?", options: ["The list of characters", "The setting only", "The author's biography", "The central idea or message"], answer: 3, explain: "The theme is the central idea or message explored in a literary work." },
  ],
  "Architecture": [
    { id: "arc-001", course: "ARC 101", q: "What is a scale drawing?", options: ["A drawing made in proportion to the real size", "A drawing always at full size", "A drawing without measurements", "A drawing using only colour"], answer: 0, explain: "A scale drawing represents an object in proportion to its real size." },
    { id: "arc-002", course: "ARC 101", q: "What is the main purpose of a building foundation?", options: ["To decorate the roof", "To transfer building loads to the ground", "To hold the windows", "To paint the walls"], answer: 1, explain: "A foundation transfers the loads of a building safely to the ground." },
    { id: "arc-003", course: "ARC 101", q: "What does an elevation drawing show?", options: ["The exterior of a building from one side", "An underground pipe map", "A top-down view of the roof only", "A list of interior furniture"], answer: 0, explain: "An elevation drawing shows the exterior face of a building from one side." },
    { id: "arc-004", course: "ARC 101", q: "What is a load-bearing wall?", options: ["A purely decorative wall", "A wall always made of glass", "A wall that supports structural loads", "A wall that holds no weight"], answer: 2, explain: "A load-bearing wall supports structural loads from above, such as floors or a roof." },
    { id: "arc-005", course: "ARC 101", q: "What does a floor plan show?", options: ["A top-down layout of rooms, walls and openings", "A side view of the facade", "A cost estimate", "A material sample"], answer: 0, explain: "A floor plan is a top-down drawing showing the layout of rooms, walls and openings." },
    { id: "arc-006", course: "ARC 101", q: "What is a cantilever?", options: ["A beam or slab projecting out and supported at one end only", "A vertical column", "A roof tile", "A door hinge"], answer: 0, explain: "A cantilever projects outwards and is supported at only one end." },
    { id: "arc-007", course: "ARC 101", q: "What is ventilation in a building?", options: ["Painting the exterior", "Laying the foundation", "Measuring the land", "The movement of fresh air through a space"], answer: 3, explain: "Ventilation is the movement of fresh air into and through a building space." },
    { id: "arc-008", course: "ARC 101", q: "What is the facade of a building?", options: ["The front exterior face of the building", "The interior courtyard only", "A roof beam", "A stair railing"], answer: 0, explain: "The facade is the front exterior face of a building." },
    { id: "arc-009", course: "ARC 101", q: "What is a column in building construction?", options: ["A horizontal beam", "A vertical structural support", "A window frame", "A floor finish"], answer: 1, explain: "A column is a vertical structural element that supports loads from above." },
    { id: "arc-010", course: "ARC 101", q: "What does a site plan show?", options: ["The position of a building within its plot and surroundings", "Only the bedroom furniture", "A list of site workers", "Workers' salaries"], answer: 0, explain: "A site plan shows where a building sits within its plot and surroundings." },
  ],
};

export const GST_QUESTIONS: QuizQuestion[] = [
  { id: "gst-001", course: "GST 103", q: "In which year did Nigeria gain independence from Britain?", options: ["1957", "1960", "1963", "1970"], answer: 1, explain: "Nigeria gained independence on 1 October 1960." },
  { id: "gst-002", course: "GST 103", q: "What is the capital city of Nigeria?", options: ["Lagos", "Abuja", "Kano", "Port Harcourt"], answer: 1, explain: "Abuja is the capital city of Nigeria." },
  { id: "gst-003", course: "GST 103", q: "What is the official language of Nigeria?", options: ["Hausa", "Yoruba", "English", "Igbo"], answer: 2, explain: "English is the official language of Nigeria." },
  { id: "gst-004", course: "GST 103", q: "What is the currency of Nigeria?", options: ["Cedi", "Naira", "Rand", "Shilling"], answer: 1, explain: "The naira is the currency of Nigeria." },
  { id: "gst-005", course: "GST 103", q: "What does ECOWAS stand for?", options: ["Economic Community of West African States", "East African Community of States", "European Community of West African States", "Economic Council of West African Students"], answer: 0, explain: "ECOWAS stands for the Economic Community of West African States." },
  { id: "gst-006", course: "GST 103", q: "The Durbar festival is most closely associated with which part of Nigeria?", options: ["Northern Nigeria", "The Niger Delta", "The south-west coast", "The south-east"], answer: 0, explain: "The Durbar is a traditional festival of the emirate cities of northern Nigeria." },
  { id: "gst-007", course: "GST 103", q: "Iri Ji, the New Yam Festival, is most closely associated with which people?", options: ["Igbo people", "Hausa people", "Yoruba people", "Efik people"], answer: 0, explain: "Iri Ji is the New Yam Festival celebrated by the Igbo people." },
  { id: "gst-008", course: "GST 101", q: "In communication studies, what is noise?", options: ["The sender of a message", "Feedback from the receiver", "Loud music only", "Anything that interferes with understanding a message"], answer: 3, explain: "Noise is anything that interferes with the accurate understanding of a message." },
  { id: "gst-009", course: "GST 101", q: "What does active listening involve?", options: ["Interrupting often", "Paying attention and responding appropriately", "Avoiding all eye contact", "Only planning your reply"], answer: 1, explain: "Active listening means paying full attention and responding appropriately to the speaker." },
  { id: "gst-010", course: "GST 101", q: "Choose the correct sentence: She ___ to school every day.", options: ["go", "goes", "going", "gone"], answer: 1, explain: "With the singular subject she, the correct verb form is goes." },
  { id: "gst-011", course: "GST 101", q: "Which word is a synonym of rapid?", options: ["Slow", "Fast", "Weak", "Late"], answer: 1, explain: "Fast has a similar meaning to rapid." },
  { id: "gst-012", course: "GST 101", q: "Which word is an antonym of transparent?", options: ["Clear", "Opaque", "Bright", "Thin"], answer: 1, explain: "Opaque is the opposite of transparent because light cannot pass through it." },
  { id: "gst-013", course: "GST 101", q: "What is plagiarism?", options: ["Citing your sources", "Presenting another person's work or ideas as your own", "Summarising in your own words with credit", "Quoting with a citation"], answer: 1, explain: "Plagiarism is presenting another person's work or ideas as if they were your own." },
  { id: "gst-014", course: "GST 103", q: "In which Nigerian city do the Rivers Niger and Benue meet?", options: ["Lokoja", "Jos", "Enugu", "Sokoto"], answer: 0, explain: "The Rivers Niger and Benue meet at Lokoja in Kogi State." },
  { id: "gst-015", course: "GST 103", q: "The Eyo festival is associated with which Nigerian city?", options: ["Lagos", "Kano", "Calabar", "Ibadan"], answer: 0, explain: "The Eyo festival is a traditional festival of Lagos." },
];

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function withShuffledOptions(question: QuizQuestion): QuizQuestion {
  const order = shuffle([0, 1, 2, 3]);
  const options = order.map((index) => question.options[index]) as [
    string,
    string,
    string,
    string,
  ];
  return {
    ...question,
    options,
    answer: order.indexOf(question.answer),
  };
}

/**
 * Pick a mixed set of department and GST questions (aiming for roughly
 * 4 department + 1 GST in a set of 5), avoiding previously seen questions
 * whenever enough unseen ones are available. Both the question order and
 * each question's options are shuffled, with the answer index updated.
 */
export function pickQuestions(
  department: string,
  seen: string[],
  count = 5,
): QuizQuestion[] {
  if (count <= 0) return [];

  const departmentPool = QUESTION_BANKS[department] ?? [];
  const isSeen = (question: QuizQuestion) => seen.indexOf(question.id) !== -1;

  // Aim for about one GST question in every five (at least one in any
  // multi-question set), with the rest from the department bank.
  let gstTarget: number;
  if (departmentPool.length === 0) {
    gstTarget = count;
  } else if (count === 1) {
    gstTarget = 0;
  } else {
    gstTarget = Math.max(1, Math.round(count / 5));
  }
  gstTarget = Math.min(gstTarget, GST_QUESTIONS.length, count);
  const departmentTarget = count - gstTarget;

  const unseenDepartment = shuffle(
    departmentPool.filter((question) => !isSeen(question)),
  );
  const unseenGst = shuffle(
    GST_QUESTIONS.filter((question) => !isSeen(question)),
  );

  const picked: QuizQuestion[] = [];
  const pickedIds: string[] = [];
  const take = (pool: QuizQuestion[], amount: number) => {
    for (const question of pool) {
      if (amount <= 0) break;
      if (pickedIds.indexOf(question.id) !== -1) continue;
      picked.push(question);
      pickedIds.push(question.id);
      amount--;
    }
  };

  // First pass: hit the department/GST mix using unseen questions only.
  take(unseenDepartment, departmentTarget);
  take(unseenGst, gstTarget);

  // Second pass: if one bank ran short of unseen questions, fill the gap
  // from the other bank's unseen questions before reusing any seen ones.
  if (picked.length < count) {
    take([...unseenDepartment, ...unseenGst], count - picked.length);
  }

  // Final pass: only reuse seen questions if there are not enough unseen.
  if (picked.length < count) {
    const seenPool = shuffle(
      [...departmentPool, ...GST_QUESTIONS].filter((question) =>
        isSeen(question),
      ),
    );
    take(seenPool, count - picked.length);
  }

  return shuffle(picked).map(withShuffledOptions);
}
