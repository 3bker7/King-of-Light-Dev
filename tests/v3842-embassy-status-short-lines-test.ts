// V3.842 — embassy status/accept-note facts were joined into visual
// lines past احمد's under-12 law (2026-12-17), and the embassy panel
// swallowed the embedded line breaks in works/fee/status texts.
import { readFileSync } from 'node:fs';
import { embassyAllianceView } from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldEmbassies';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const shortLines = (s: string) => s.split('\n').every((l) => words(l) < 12);

const mk = (patch: Partial<EmbassyAgreement>): EmbassyAgreement => ({
  id: 'a1', hostUid: 'h', guestUid: 'g', status: 'pending',
  priceAgreed: 500, priceSettled: false, feeArrearsMonths: 0,
  ...patch,
} as EmbassyAgreement);

const view = embassyAllianceView([], 100);
check(shortLines(view.worksAr), 'works lines under 12');
check(shortLines(view.doesNotWorkAr), 'does-not-work lines under 12');
check(shortLines(view.feeAr), 'fee lines under 12');
check(shortLines(embassyAllianceView([], null).feeAr), 'unknown fee lines under 12');
check(shortLines(view.statusAr(mk({}))), 'pending status lines under 12',
  view.statusAr(mk({})));
check(shortLines(view.statusAr(mk({ status: 'suspended', feeArrearsMonths: 2 }))),
  'suspended status lines under 12',
  view.statusAr(mk({ status: 'suspended', feeArrearsMonths: 2 })));
check(shortLines(view.statusAr(mk({ status: 'active', priceSettled: true }))),
  'active settled status lines under 12');
check(shortLines(view.statusAr(mk({ status: 'active', feeArrearsMonths: 1 }))),
  'active arrears status lines under 12',
  view.statusAr(mk({ status: 'active', feeArrearsMonths: 1 })));
check(shortLines(view.statusAr(mk({ status: 'dissolved' }))),
  'dissolved status lines under 12');

const overlay = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
check(!overlay.includes('يبقى مستحقًا على الضيف ويتحصّل بعد تسديده؛ والرسم الشهري بعد كده من الضيف لقصر الشعب'),
  'joined accept note gone');
check((overlay.match(/whitespace-pre-line/g) ?? []).length >= 5,
  'panel preserves line breaks',
  String((overlay.match(/whitespace-pre-line/g) ?? []).length));

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
