import type { Jobs, Roles } from '#lib/generated/prisma-client/client';

export const roleOptions = [
	['Tank', 'components:selectTank'],
	['MeleeDPS', 'components:selectMeleeDps'],
	['PhysRangedDPS', 'components:selectPhysRangedDps'],
	['MagicRangedDPS', 'components:selectMagicRangedDps'],
	['Healer', 'components:selectHealer'],
	['AllRounder', 'components:selectAllRounder']
] as const satisfies readonly [Roles, string][];

export const phantomJobOptions = [
	['PhantomBard', 'components:selectPhantomBard'],
	['PhantomBerserker', 'components:selectPhantomBerserker'],
	['PhantomCannoneer', 'components:selectPhantomCannoneer'],
	['PhantomChemist', 'components:selectPhantomChemist'],
	['PhantomFreelancer', 'components:selectPhantomFreelancer'],
	['PhantomGeomancer', 'components:selectPhantomGeomancer'],
	['PhantomKnight', 'components:selectPhantomKnight'],
	['PhantomMonk', 'components:selectPhantomMonk'],
	['PhantomOracle', 'components:selectPhantomOracle'],
	['PhantomRanger', 'components:selectPhantomRanger'],
	['PhantomSamurai', 'components:selectPhantomSamurai'],
	['PhantomThief', 'components:selectPhantomThief'],
	['PhantomTimeMage', 'components:selectPhantomTimeMage']
] as const satisfies readonly [Jobs, string][];

const roleLabels = {
	Tank: 'components:roleTank',
	MeleeDPS: 'components:roleMeleeDPS',
	PhysRangedDPS: 'components:rolePhysRangedDPS',
	MagicRangedDPS: 'components:roleMagicRangedDPS',
	Healer: 'components:roleHealer',
	AllRounder: 'components:roleAllRounder',
	PhantomJob: 'components:rolePhantomJob',
	Bench: 'components:labelBench',
	Late: 'components:labelLate',
	Tentative: 'components:labelTentative',
	Absence: 'components:labelAbsence'
} as const satisfies Record<Roles, string>;

export function getSignupLabelKey(signup: Jobs | Roles): string {
	if (Object.hasOwn(roleLabels, signup)) return roleLabels[signup as Roles];
	return `jobs:${signup.toLowerCase()}`;
}
