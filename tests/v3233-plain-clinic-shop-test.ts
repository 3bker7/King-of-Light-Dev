// V3.233 plain clinic/shop slice: short simple Arabic on the clinic
// and shop texts only, no treatment/goods/price/mechanic invented and
// no economic rule/limit change. Fixed truths kept: no treatment
// without a clinic (doctor + medicine), the shop is a real broker,
// shop capacity 20 kg and warehouse 40 kg, warehouse serves only its
// owner's shops. The clinic/shop panels have no disabled buttons;
// their blocked reasons are shown from the same existing conditions
// that stop treatment or empty the shelf.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const strings = readFileSync('src/game/strings.ts', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const health = readFileSync('src/game/health.ts', 'utf8');
const houses = readFileSync('src/game/houses.ts', 'utf8');
const storage = readFileSync('src/game/storageDistribution.ts', 'utf8');
const panels = readFileSync('src/components/HousePanels.tsx', 'utf8');
const chains = readFileSync('src/game/chains.ts', 'utf8');

for (const s of [
  'يبيع التاجر الملابس اللي توصله من المصنع للمواطنين بفلوسهم، واللي يشتريه المواطن يلبسه فعلًا.',
  'مخزن سعته 40 كيلو/80 لتر، يخدم محلات صاحبه بس ويوزع عليها وقت النقص.',
  'محل وسيط سعته 20 كيلو/40 لتر: يشتري ويبيع كل حاجة بهامش، ولكل سلعة وزن وحجم. لو امتلأ، ابنِ محل تاني أو مخزن يخدم محلاتك.',
  'تعالج المرضى بدواء من مخزونها وبطبيب مقابل رسوم، وترفع صحة السكان كل شهر، وتقلل خسارة السكان للنص وقت تراجع الأحوال.',
  'العيادة تعالج المرضى وتقلل خسارة السكان للنص.',
]) ok(strings.includes(s), `plain clinic/shop string: ${s}`);

for (const s of [
  '>محل الملابس</span>', 'فيه ملابس', 'مفيش ملابس',
  'ملابس في المحل:', 'أحذية في المحل:', 'اتباع في المملكة كلها:',
  'المحل ده مفيهوش أحذية على الرف: مش هيبيع أحذية لحد ما توصل، والمواطن ممكن يشتري من محل ملابس تاني مخزّن.',
  'المحل ده مفيهوش ملابس على الرف: مش هيبيع ملابس لحد ما توصل، والمواطن ممكن يشتري من محل ملابس تاني مخزّن.',
  '>أكل المحل</span>', 'فيه أكل', 'مفيش أكل',
  'مفيش أكل في المحل: المواطنون مش هيقدروا يشتروا لحد ما يوصل نقل من مخزن صاحب المحل أو احتياطي القصر. البيع بالجملة بس، مفيش بيع مباشر للأسرة.',
  '>العيادة</span>', 'مش شغالة', 'الدواء الموجود:', 'المرضى دلوقتي:',
  'اتعالج الشهر اللي فات:', 'استنى من غير علاج:', 'أدوات الطبيب:',
]) ok(inspector.includes(s), `plain inspector clinic/shop text: ${s}`);

for (const s of [
  'العيادة واقفة عشان الصيانة مش مدفوعة: مش هتعالج لحد ما تتدفع.',
  'مفيش طبيب في العيادة: الدواء موجود بس مفيش حد يعالج المرضى.',
  'الدواء خلص من العيادة: بيستورد كل شهر من الخزينة لو فيها فلوس.',
  'لسه ما ظهرتش أعراضه', 'اتعالج في العيادة', 'محتاج علاج في العيادة:',
  'لسه ما اتعالجش', 'مرض خفيف يخف بالراحة والوقت — مش محتاج دواء العيادة',
]) ok(health.includes(s), `plain health text: ${s}`);

// Blocked reasons stay wired to the same existing conditions.
ok(health.includes('if (degraded) {'), 'clinic degraded reason tied to degraded condition');
ok(health.includes('} else if (!staffed) {'), 'no-doctor reason tied to staffed condition');
ok(health.includes('} else if (stock <= 0 && kingdomSick > 0) {'),
  'no-medicine reason tied to stock/sick condition');
ok(inspector.includes('!clothingShopStatus.hasStock'), 'empty clothes reason tied to hasStock');
ok(inspector.includes('foodShopStatus.totalOnShelf === 0'), 'empty food reason tied to shelf total');
ok(inspector.includes('clinicView.blockerAr'), 'clinic blocker reason shown in panel');

for (const s of [
  'ممتلئ: سعته', 'كيلو/', 'والسبب', 'وقف عند حد العدد القديم', 'ده مش امتلاء',
  'صاحب المحل:', 'صاحب المحل: الملك',
  'الدفتر من صفقات حقيقية بس: مبيعات الجملة والتجزئة، ناقص المشتريات والأجور والصيانة والضريبة.',
  'محل الملك: مبيعاته تدخل الخزينة على طول، مفيش دفتر ربح خاص.',
  'في المخزن:', 'في الطريق للمخزن:', 'راجعة لحد ما يفضى مكان',
  'صاحب المخزن:', 'يخدم محلات الملك بس',
  'فوق السعة: خروج بس لحد ما يرجع جوه 40 كيلو/80 لتر، ومفيش حاجة بتتصادر.',
  'جوه السعة: الدخول والخروج بحد الوزن والحجم معًا.',
  'يخدم محلات صاحبه بس', 'مفيش محلات لنفس الصاحب لسه، ومش بيخدم محل غيره.',
  'الملك ما يقدرش يسحب من مخزن المواطن:', 'مخزن الملك: سحبه لمحلات الملك استخدام داخلي.',
]) ok(houses.includes(s), `plain houses shop/warehouse text: ${s}`);

for (const s of [
  'فوق السعة: المتبقي وزن', 'المتبقي: وزن', 'كيلو وحجم',
]) ok(storage.includes(s), `plain capacity text: ${s}`);

for (const s of [
  'المحل — المبيعات والربح', 'السعة {view.capacityKg} كيلو/', 'الموجود:',
  '>المخزن</div>', 'المخزن فاضي',
]) ok(panels.includes(s), `plain house panel text: ${s}`);

for (const s of [
  'الملابس طريقها: مزرعة قطن أو كتان ← ورشة نسيج ← مصنع ملابس ← محل ملابس. اللي يوصل المحل بس هو اللي المواطن يقدر يشتريه ويلبسه.',
  'المواطن يشتري ملابسه من المحل بفلوسه ويلبس اللي اشتراه فعلًا. الملابس بتبلى مع الشهور فيرجع يشتري.',
  'طريق الأكل: المنتج ← مخزن المملكة بالجملة ← المحلات بنقل مدفوع ← الأسرة. مفيش شراء مباشر من المخزن، واللي مش في المحل مش بيتباع.',
  'العيادة والدواء',
  'عيادة من غير طبيب أو دواء مش بتعالج حد وبتقول السبب.',
  'الطبيب بيعالج لحد 12 مريض في الشهر، والأشد مرضًا الأول. افتح العيادة تشوف الدواء ومين اتعالج ومين استنى.',
]) ok(chains.includes(s), `plain clinic/shop card text: ${s}`);

for (const s of [
  'رفّ الملابس', 'الرفّ ممتلئ', 'الرفّ فارغ', 'على الرفّ', 'رفّ الغذاء',
  'العيادة — الدواء والعلاج', 'دواء في المخزن', 'مرضى المملكة الآن',
  'عالجت الشهر الماضي', 'انتظر بلا علاج', 'عدّة الطبيب',
]) ok(!inspector.includes(s), `long inspector text gone: ${s}`);

for (const s of [
  'تقلّص خسارة', 'مخزن الشخصية لا يستمد', 'الامتلاء يدفع لبناء',
  'ما يبتاعه المواطن',
]) ok(!strings.includes(s), `long clinic/shop string gone: ${s}`);

for (const s of [
  'العيادة متدهورة لعجز الصيانة', 'لا أحد يصفه للمرضى', 'يُستورد شهريًا',
  'تلقّى العلاج', 'لم يتلقَّ علاجًا بعد', 'لا يحتاج دواء العيادة',
]) ok(!health.includes(s), `long health text gone: ${s}`);

for (const s of [
  'ممتلئ فعلًا بسعة', 'حدّ العدد القديم', 'ملكية صريحة', 'محل تاج',
  'دفتر من صفقات حقيقية فقط', 'دفعة على الرف', 'دفعة واردة في الطريق',
  'لا يُصادَر', 'سحب الملك من مخزن الشخصية ممنوع',
]) ok(!houses.includes(s), `long houses text gone: ${s}`);

for (const s of ['بيت المحل — دفتر', 'بيت المخزن — دفعات', 'لا دفعات: المخزن فارغ', 'على الرف:'])
  ok(!panels.includes(s), `long house panel text gone: ${s}`);

for (const s of [
  'قناة الغذاء والرفوف', 'العيادة ودواؤها', 'ما ليس على الرف لا يُباع',
  'وسجله الأبدي يكتب اسم مرضه', 'درجة اهترائها',
]) ok(!chains.includes(s), `long clinic/shop card text gone: ${s}`);

// No English technical words inside the Arabic player texts of the
// clinic/shop blocks (identifiers/comments excluded: only quoted
// Arabic-bearing literals in the touched clinic/shop regions).
const arabicLiterals = (src: string) =>
  [...src.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'|`([^`\n]*[؀-ۿ][^`\n]*)`/g)]
    .map((m) => m[1] ?? m[2]);
const clinicBlock = strings.slice(strings.indexOf("    clinic: {"), strings.indexOf("    school: {"));
const shopBlock = strings.slice(strings.indexOf("    shop: {"), strings.indexOf("    grand_market: {"));
const warehouseBlock = strings.slice(
  strings.indexOf("    warehouse_bldg: {"), strings.indexOf("    workshop: {"));
const clothingBlock = strings.slice(
  strings.indexOf("    clothing_shop: {"), strings.indexOf("    forest: {"));
const clinicCard = chains.slice(chains.indexOf("    id: 'clinic',"), chains.indexOf("    id: 'citizen_drive',"));
const foodCard = chains.slice(
  chains.indexOf("    id: 'food_channel',"), chains.indexOf("    id: 'share_trading',"));
for (const [name, src] of [
  ['clinic strings', clinicBlock], ['shop strings', shopBlock],
  ['warehouse strings', warehouseBlock], ['clothing shop strings', clothingBlock],
  ['clinic card', clinicCard], ['food channel card', foodCard],
] as const)
  for (const lit of arabicLiterals(src))
    ok(!/[A-Za-z]{2,}/.test(lit.replace(/\$\{[^}]*\}/g, '')),
      `${name} Arabic text has no English word: ${lit}`);

console.log(`v3233 plain clinic/shop: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
