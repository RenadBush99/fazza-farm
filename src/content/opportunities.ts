/**
 * The giving opportunities, as published in the association's store.
 * Titles, sections and addresses were read from store.fazzah.org.sa on 27 December 2026.
 * `npm run check:links` opens every address again and compares the titles.
 *
 * The store also lists snap, snap1 and SMS_KB: the same two opportunities under
 * addresses its campaigns use. They are left out so campaign figures stay true.
 */
export const STORE = "https://store.fazzah.org.sa";
export const ALL_OPPORTUNITIES = `${STORE}/products`;

export type Fruit = "orange" | "lemon" | "fig" | "pomegranate";
export type Opportunity = { id: string; title: string; about: string; url: string; art: string; alt: string; /** where its fruit hangs, as a share of the tree picture */ at: [number, number] };
export type Orchard = { id: string; fruit: Fruit; title: string; short: string; about: string; url: string; items: Opportunity[] };

const product = (slug: string) => encodeURI(`${STORE}/products/${slug}`);
const category = (path: string) => `${STORE}/categories/${path}`;

export const orchards: Orchard[] = [
  {
    id: "guests", fruit: "orange", title: "في ضيافة زوّار النبي ﷺ", short: "ضيافة الزوّار",
    about: "ماء بارد، ودليل يعرف الطريق، ولسان يفهم الزائر.",
    url: category("1759924/guests-of-alrahman"),
    items: [
      { id: "water", title: "سقيا الماء لضيوف الرحمن", about: "عبوات ماء باردة تصل إلى زوّار المدينة المنورة وهم في مسيرهم تحت الحر.", url: product("سقيا-الماء-لضيوف-الرحمنبسمة-ضيافة"), art: "water", alt: "جرّة فخارية تسكب الماء في حوض تحت نخلة", at: [0.78, 0.171] },
      { id: "hospitality", title: "برنامج بسمة ضيافة", about: "مياه باردة ومظلات ووجبات خفيفة يقدّمها المتطوعون لمن وصل بعد رحلة طويلة.", url: product("برنامج-بسمة-ضيافة"), art: "hospitality", alt: "دلّة قهوة وفنجان وصحن تمر على بساط", at: [0.231, 0.179] },
      { id: "guide", title: "برنامج مرشد الطريق", about: "متطوعون يدلّون الزائر الحائر في ساحات المسجد النبوي والمنطقة المركزية.", url: product("برنامج-مرشد-الطريق"), art: "guide", alt: "فانوس مضيء معلّق فوق طريق بين النخيل", at: [0.218, 0.549] },
      { id: "language", title: "برنامج لغة العالم", about: "متطوعون يتقنون عدة لغات، يترجمون بين الزائر ومن يخدمه.", url: product("برنامج-لغة-العالم"), art: "language", alt: "طيور مختلفة الألوان تتحادث على غصن", at: [0.603, 0.528] },
    ],
  },
  {
    id: "support", fruit: "lemon", title: "كن أنت السند بعد الله", short: "سند المتطوعين",
    about: "خلف كل خدمة متطوع يحتاج من يقف معه.",
    url: category("1759925/volunteer-sponsorship"),
    items: [
      { id: "sponsor", title: "برنامج كفالة المتطوع", about: "كفالة تعين المتطوعين المتميزين على مواصلة عطائهم وخدمة مجتمعهم.", url: product("برنامج-كفالة-المتطوع"), art: "sponsor", alt: "إبريق يسقي شجرة صغيرة مسنودة بوتد", at: [0.418, 0.106] },
      { id: "backing", title: "دعم المتطوعين – مساندة", about: "مساهمة تساند متطوعي فزعة ليواصلوا خدمة ضيوف الرحمن والمجتمع.", url: product("دعم-المتطوعين-مساندة"), art: "support", alt: "كرمة عنب تتسلّق عريشة تحملها", at: [0.7, 0.327] },
      { id: "companions", title: "برنامج رفقاء الدرب", about: "مرافقة ومساندة لكبار السن وذوي الإعاقة من ضيوف الرحمن في مناسكهم وتنقّلهم.", url: product("برنامج-رفقاء-الدرب"), art: "companions", alt: "نخلة شابة تقف بجانب نخلة مسنّة مائلة", at: [0.422, 0.518] },
    ],
  },
  {
    id: "lasting", fruit: "fig", title: "أثرًا يدوم", short: "أثر يدوم",
    about: "مهارات وأفكار تبقى تعمل بعد يوم العطاء.",
    url: category("1759926/empowerment-innovation"),
    items: [
      { id: "empower", title: "برنامج تمكين", about: "تأهيل الشباب وتنمية مهاراتهم، ثم ربطهم بفرص تطوعية عملية.", url: product("برنامج-تمكين"), art: "empower", alt: "نبتة ثم شجيرة ثم شجرة مثمرة على درجات صاعدة", at: [0.5, 0.294] },
      { id: "innovation", title: "برنامج فزعة للابتكار الاجتماعي", about: "اكتشاف الأفكار المبتكرة ودعم أصحابها حتى تصير حلولًا عملية مستدامة.", url: product("برنامج-فزعة-للابتكار-الاجتماعي"), art: "innovation", alt: "بذرة مضيئة تحت التراب خرجت منها نبتة", at: [0.865, 0.329] },
      { id: "tech", title: "برنامج تقنية الخدمة", about: "متطوعون تقنيون يعينون ضيوف الرحمن على تطبيقات الحج والعمرة الرسمية.", url: product("برنامج-تقنية-الخدمة"), art: "tech", alt: "هاتف يعرض طريقًا ومؤشر موقع بين أغصان برتقال", at: [0.122, 0.361] },
    ],
  },
  {
    id: "giving", fruit: "pomegranate", title: "عطاؤك يصل", short: "صدقة وعطاء عام",
    about: "برّ بوالديك، أو خبيئة بينك وبين الله، أو عطاء يذهب حيث الحاجة أشد.",
    url: category("1759927/general-support"),
    items: [
      { id: "parents", title: "صدقة الوالدين داخل حد الحرم", about: "صدقة بنيّة البرّ بوالديك، تُصرف على المصاريف التشغيلية التي تقوم عليها خدمة ضيوف الرحمن.", url: product("صدقة-الوالدين-داخل-حد-الحرم"), art: "parents", alt: "زيتونة معمّرة من جذعين متعانقين", at: [0.593, 0.083] },
      { id: "hidden", title: "الخبيئة الصالحة داخل حد الحرم", about: "صدقة سرّ تدعم المصاريف التشغيلية وتنظيم جهود المتطوعين.", url: product("المصاريق-التغشيلية-للكيان"), art: "hidden", alt: "رمّانة مفتوحة تكشف حبّاتها", at: [0.326, 0.329] },
      { id: "general", title: "تبرع عام", about: "مساهمة توجّهها الجمعية إلى برامجها الأكثر احتياجًا.", url: product("تبرع-عام"), art: "general", alt: "حزمة من سبع سنابل قمح", at: [0.826, 0.512] },
    ],
  },
];

export const count = orchards.reduce((n, o) => n + o.items.length, 0);
export const generalGiving = orchards[3].items[2];
