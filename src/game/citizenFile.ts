// V3.1054 — one citizen file, visible or not. Search indexes every
// registry citizen and the hotel lists tenants by citizenId, but
// only 36 bodies stand on screen (peopleAgents cap); resolving a
// press to a live agent only made «مواطن — يفتح ملفه» a dead press
// for everyone past the cap. Law: his live agent file when he is
// visible, his own registry file when he is not, never another
// citizen's file on an id mismatch, never a file for the absent.
import { displayRoleForIdentity, visualIdentityForCitizen } from './citizenLook';
import { computeCitizenMood, moodBandAr } from './decisions';
import type { Citizen, ThemeId } from './types';
import type { CitizenInfo, CitizenRoleId } from '../components/CitizenCard';

const ROLE_LABELS_AR: Record<CitizenRoleId, string> = {
  farmer: 'مزارع', fisher: 'صياد', miner: 'عامل منجم', woodcutter: 'حطّاب',
  baker: 'خبّاز', miller: 'طحّان', shopkeeper: 'تاجر', manager: 'إداري',
  man: 'مواطن', woman: 'مواطنة', child: 'طفل', elder: 'شيخ كبير',
  police: 'حارس أمن داخلي',
};
const ROLE_LABELS_AR_FEMALE: Record<CitizenRoleId, string> = {
  farmer: 'مزارعة', fisher: 'صيادة', miner: 'عاملة منجم', woodcutter: 'حطّابة',
  baker: 'خبّازة', miller: 'طحّانة', shopkeeper: 'تاجرة', manager: 'إدارية',
  man: 'مواطنة', woman: 'مواطنة', child: 'طفلة', elder: 'شيخة كبيرة',
  police: 'حارسة أمن داخلي',
};

/** His registry file header: real name, role, mood — no live body
 *  is invented, and the destination line says so plainly. The card
 *  body itself reads the same registry record either way. */
export function registryCitizenInfo(
  citizen: Citizen,
  totalMonths: number
): CitizenInfo {
  const role = displayRoleForIdentity(
    visualIdentityForCitizen(citizen, totalMonths)
  ) as CitizenRoleId;
  const mood = computeCitizenMood(citizen, totalMonths);
  return {
    id: -citizen.id,
    citizenId: citizen.id,
    name: citizen.name,
    role,
    roleLabelAr: citizen.gender === 'f'
      ? ROLE_LABELS_AR_FEMALE[role] : ROLE_LABELS_AR[role],
    destinationAr: 'ملفه من السجل — جسمه مش ظاهر دلوقتي',
    moodAr: moodBandAr(mood),
    moodTone: mood >= 15 ? 'good' : mood <= -15 ? 'low' : 'neutral',
    workThemeId: (citizen.jobThemeId ?? null) as ThemeId | null,
    prayerStatus: null,
    x: 0,
    z: 0,
    liveAgent: false,
  };
}

export type CitizenFileSelection =
  | { kind: 'agent'; agentId: number; info: CitizenInfo }
  | { kind: 'registry'; citizenId: number; info: CitizenInfo };

export function resolveCitizenFile(input: {
  citizenId: number;
  citizens: ReadonlyArray<Citizen>;
  totalMonths: number;
  agentId: number | null;
  agentInfo: CitizenInfo | null;
}): CitizenFileSelection | null {
  const citizen = input.citizens.find((c) => c.id === input.citizenId);
  if (!citizen) return null;
  // The live path only when the body IS this citizen — a stale or
  // mismatched agentId must never open another citizen's file.
  if (
    input.agentId !== null &&
    input.agentInfo !== null &&
    input.agentInfo.citizenId === input.citizenId
  ) {
    return { kind: 'agent', agentId: input.agentId, info: input.agentInfo };
  }
  return {
    kind: 'registry',
    citizenId: citizen.id,
    info: registryCitizenInfo(citizen, input.totalMonths),
  };
}
