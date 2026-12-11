// Nepal's 7 provinces and 77 districts.
// Each district is [English name, Nepali name]; the slug comes from the English name.

export interface ProvinceSeed {
  code: number;
  nameEn: string;
  nameNe: string;
  districts: [string, string][];
}

export const provinces: ProvinceSeed[] = [
  {
    code: 1,
    nameEn: "Koshi",
    nameNe: "कोशी",
    districts: [
      ["Bhojpur", "भोजपुर"],
      ["Dhankuta", "धनकुटा"],
      ["Ilam", "इलाम"],
      ["Jhapa", "झापा"],
      ["Khotang", "खोटाङ"],
      ["Morang", "मोरङ"],
      ["Okhaldhunga", "ओखलढुंगा"],
      ["Panchthar", "पाँचथर"],
      ["Sankhuwasabha", "संखुवासभा"],
      ["Solukhumbu", "सोलुखुम्बु"],
      ["Sunsari", "सुनसरी"],
      ["Taplejung", "ताप्लेजुङ"],
      ["Terhathum", "तेह्रथुम"],
      ["Udayapur", "उदयपुर"],
    ],
  },
  {
    code: 2,
    nameEn: "Madhesh",
    nameNe: "मधेश",
    districts: [
      ["Bara", "बारा"],
      ["Dhanusha", "धनुषा"],
      ["Mahottari", "महोत्तरी"],
      ["Parsa", "पर्सा"],
      ["Rautahat", "रौतहट"],
      ["Saptari", "सप्तरी"],
      ["Sarlahi", "सर्लाही"],
      ["Siraha", "सिराहा"],
    ],
  },
  {
    code: 3,
    nameEn: "Bagmati",
    nameNe: "बागमती",
    districts: [
      ["Bhaktapur", "भक्तपुर"],
      ["Chitwan", "चितवन"],
      ["Dhading", "धादिङ"],
      ["Dolakha", "दोलखा"],
      ["Kathmandu", "काठमाडौं"],
      ["Kavrepalanchok", "काभ्रेपलाञ्चोक"],
      ["Lalitpur", "ललितपुर"],
      ["Makwanpur", "मकवानपुर"],
      ["Nuwakot", "नुवाकोट"],
      ["Ramechhap", "रामेछाप"],
      ["Rasuwa", "रसुवा"],
      ["Sindhuli", "सिन्धुली"],
      ["Sindhupalchok", "सिन्धुपाल्चोक"],
    ],
  },
  {
    code: 4,
    nameEn: "Gandaki",
    nameNe: "गण्डकी",
    districts: [
      ["Baglung", "बागलुङ"],
      ["Gorkha", "गोरखा"],
      ["Kaski", "कास्की"],
      ["Lamjung", "लमजुङ"],
      ["Manang", "मनाङ"],
      ["Mustang", "मुस्ताङ"],
      ["Myagdi", "म्याग्दी"],
      ["Nawalpur", "नवलपुर"],
      ["Parbat", "पर्वत"],
      ["Syangja", "स्याङ्जा"],
      ["Tanahun", "तनहुँ"],
    ],
  },
  {
    code: 5,
    nameEn: "Lumbini",
    nameNe: "लुम्बिनी",
    districts: [
      ["Arghakhanchi", "अर्घाखाँची"],
      ["Banke", "बाँके"],
      ["Bardiya", "बर्दिया"],
      ["Dang", "दाङ"],
      ["Gulmi", "गुल्मी"],
      ["Kapilvastu", "कपिलवस्तु"],
      ["Palpa", "पाल्पा"],
      ["Parasi", "परासी"],
      ["Pyuthan", "प्युठान"],
      ["Rolpa", "रोल्पा"],
      ["Rukum East", "रुकुम पूर्व"],
      ["Rupandehi", "रुपन्देही"],
    ],
  },
  {
    code: 6,
    nameEn: "Karnali",
    nameNe: "कर्णाली",
    districts: [
      ["Dailekh", "दैलेख"],
      ["Dolpa", "डोल्पा"],
      ["Humla", "हुम्ला"],
      ["Jajarkot", "जाजरकोट"],
      ["Jumla", "जुम्ला"],
      ["Kalikot", "कालिकोट"],
      ["Mugu", "मुगु"],
      ["Rukum West", "रुकुम पश्चिम"],
      ["Salyan", "सल्यान"],
      ["Surkhet", "सुर्खेत"],
    ],
  },
  {
    code: 7,
    nameEn: "Sudurpashchim",
    nameNe: "सुदूरपश्चिम",
    districts: [
      ["Achham", "अछाम"],
      ["Baitadi", "बैतडी"],
      ["Bajhang", "बझाङ"],
      ["Bajura", "बाजुरा"],
      ["Dadeldhura", "डडेल्धुरा"],
      ["Darchula", "दार्चुला"],
      ["Doti", "डोटी"],
      ["Kailali", "कैलाली"],
      ["Kanchanpur", "कञ्चनपुर"],
    ],
  },
];

export const districtSlug = (nameEn: string) => nameEn.toLowerCase().replace(/\s+/g, "-");
