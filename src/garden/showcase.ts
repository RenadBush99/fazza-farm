import { chooseSpot } from "./plan";
import { createRng } from "./random";
import type { TreeType } from "./species";
import type { GardenInfo, GardenTree } from "./types";

/**
 * The garden on the home page. It is a sample, and labelled as one in the
 * interface: nobody's real dedications are shown here.
 */
const SAMPLES: [TreeType, string, string][] = [
  ["orange", "نورة", "كل عام وأنتِ البهجة التي تجمعنا حول المائدة."],
  ["lemon", "سارة", "لصديقة العمر.. حضورك يغيّر طعم الأيام."],
  ["palm", "أبو خالد", "إلى والدي، علّمتني أن العطاء جذر قبل أن يكون ثمرة."],
  ["olive", "عائلة العمري", "عشرون عامًا من الجيرة الطيبة، والقادم أجمل."],
  ["palm", "ريم", "نجاحك فرحتنا كلنا. مبارك التخرّج يا دكتورة!"],
  ["mango", "عبدالله", "شكرًا لأنك كنت الظلّ في أصعب أيامي."],
  ["orange", "لمى", "لأختي الكبرى.. ازدان البيت بك."],
  ["palm", "فهد", "رفيق الدرب، هذي نخلة تكبر معنا."],
  ["lemon", "هند", "مبارك المولود، جعله الله من مواليد السعادة."],
  ["olive", "أم سلمان", "دعواتي لك في كل سجدة يا بنتي."],
  ["palm", "يوسف", "سلامتك يا خال، نورت بيتك."],
  ["orange", "دانة", "كل برتقالة هنا ضحكة من ضحكاتك."],
  ["mango", "تركي", "بيت العمر مبارك، عامر بأهله."],
  ["palm", "منيرة", "إلى جدتي.. رائحة المدينة وتمرها."],
  ["lemon", "جود", "زميلتي التي تجعل الصباح أخف."],
  ["olive", "ماجد", "السلام الذي تتركه خلفك يبقى."],
  ["palm", "العنود", "كبرنا وما زلتِ أول من أتصل به."],
  ["orange", "سلطان", "عيدك مبارك، وأيامك كلها عيد."],
  ["palm", "بدر", "لمعلمي الأول، غرسُك أثمر."],
  ["mango", "غادة", "أمي.. كل الظلال أنتِ."],
  ["lemon", "رهف", "لا تنسي تضحكين اليوم."],
  ["palm", "أحمد", "على العهد يا صديقي."],
  ["olive", "وجدان", "شفاءٌ لا يغادر سقمًا بإذن الله."],
  ["orange", "مشاري", "فزعتك ما تنّسى."],
  ["palm", "شهد", "لبيتٍ يفتح بابه قبل أن نطرق."],
  ["lemon", "نواف", "شكرًا على كل مرة سألت فيها."],
  ["palm", "حصة", "طابت أيامك كما طاب قلبك."],
  ["mango", "إبراهيم", "إلى أخي، كتفي الثاني."],
  ["palm", "لولوة", "أول نخلة في مزرعتك مني!"],
  ["olive", "خديجة", "جعل الله عمرك كالزيتون، مباركًا."],
  ["palm", "سعد", "تستاهل بستان."],
  ["orange", "أروى", "صباحاتك برتقال."],
  ["palm", "طلال", "من المدينة مع المحبة."],
  ["lemon", "بشرى", "وجودك نعمة."],
];

export function showcaseGarden(): GardenInfo {
  const rng = createRng(29);
  const trees: GardenTree[] = [];
  const day = 86_400_000;
  // Rounded to the day so server and client agree
  const today = Math.floor(Date.now() / day) * day;
  SAMPLES.forEach(([type, sender, message], i) => {
    const spot = chooseSpot(trees, null, rng);
    if (!spot) return;
    trees.push({ id: `sample-${i}`, type, sender, message, x: spot.x, z: spot.z, rotation: rng() * 6.283, createdAt: new Date(today - (6 + i * 5) * day).toISOString() });
  });
  return { key: "showcase", title: "مزرعة فزعة", trees };
}
