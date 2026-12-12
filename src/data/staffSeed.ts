import { StaffMember } from '../types';
import { F2_TEAM_SEEDS, TEAM_SEEDS } from './teamsSeed';

export function buildInitialStaff(): StaffMember[] {
  const list: StaffMember[] = [];
  const allSeeds = [...TEAM_SEEDS, ...F2_TEAM_SEEDS];
  allSeeds.forEach((t, idx) => {
    const isF2 = idx >= TEAM_SEEDS.length;
    const f1Idx = idx % TEAM_SEEDS.length;
    const base = Math.min(94, t.baseRating + (isF2 ? 8 : 2));
    const salaryScale = isF2 ? 0.18 : 1;
    list.push(
      {
        id: `${t.id}_tc`,
        name: isF2
          ? ['Marco Bellini', 'Sebastien Roy', 'Gareth Hunt', 'Javier Soler', 'Callum Reid', 'Bas Van Dijk', 'Craig Evans', 'Luc Bertrand', 'Andrea Costa', 'Tomas Kral'][f1Idx]
          : ['Pierre Wache-K', 'Enrico Cardini', 'Pete Prodrom', 'Jimmy Allis', 'Adrian "Aero" Newby', 'Jody Egginton-R', 'Dave Sanchez-R', 'Pat Fry-K', 'Andrea De Zordo-K', 'Jan Monchaux-K'][f1Idx],
        nationality: t.hqCountry,
        age: 44 + (idx % 9),
        role: 'TECHNICAL_CHIEF',
        teamId: t.id,
        rating: base,
        driverAffinity: 80,
        salaryAnnual: Math.round((2_800_000 + Math.max(0, base - 70) * 120_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 25, statModifier: 0.6, cause: 'Chassis prep programme on schedule.', suggestedFix: 'Keep workshop maintenance above 75%.' },
        specialty: isF2 ? 'Spec Chassis Mechanical Balance' : 'Underfloor & Cooling Architecture',
      },
      {
        id: `${t.id}_aero`,
        name: isF2
          ? ['Sofia Ferri', 'Theo Garnier', 'Emma Shaw', 'Luis Vega', 'Sam Taylor', 'Niels Bakker', 'Rob Price', 'Chloe Laurent', 'Luca Gallo', 'Eva Novak'][f1Idx]
          : ['Ben Waterhouse-K', 'Diego Tondi-K', 'Neil Houldey-K', 'John Owen-K', 'Dan Fallows-K', 'Tim Goss-K', 'Ciaron Pilbeam-K', 'Adam Kenyon-K', 'Ayao Komatsu-K', 'James Key-K'][f1Idx],
        nationality: t.hqCountry,
        age: 38 + (idx % 7),
        role: 'HEAD_OF_AERO',
        teamId: t.id,
        rating: base - 1,
        driverAffinity: 78,
        salaryAnnual: Math.round((2_400_000 + Math.max(0, base - 70) * 100_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 22, statModifier: 0.5, cause: 'Track correlation within target window.', suggestedFix: 'Maintain simulator & tunnel readiness.' },
        specialty: isF2 ? 'Setup & Ride-Height Window' : 'High-Speed Downforce & Dirty Air',
      },
      {
        id: `${t.id}_sd`,
        name: isF2
          ? ['Paolo Bruni', 'Guillaume Moreau', 'Dave Bennett', 'Carlos Ruiz', 'Andy Clarke', 'Sander Dorp', 'Oliver Oakes-K', 'Francois Sicard', 'Maurizio Salvadori', 'Bob Vavrik'][f1Idx]
          : ['Jonathan Wheatley-K', 'Freddie Vasseur-K', 'Gabi "Stella" Stellari', 'Toto Wolfmann', 'Andy Cowell-K', 'Laurent Mekies-K', 'Ollie Oakes-R', 'James Vowles-K', 'Gunther Steini', 'Mattia Binotto-K'][f1Idx],
        nationality: t.hqCountry,
        age: 44 + (idx % 8),
        role: 'SPORTING_DIRECTOR',
        teamId: t.id,
        rating: base - 2,
        driverAffinity: 82,
        salaryAnnual: Math.round((1_900_000 + Math.max(0, base - 70) * 85_000) * salaryScale),
        contractYearsLeft: 3,
        mentality: { state: 'NEUTRAL', score: 12, statModifier: 0.3, cause: 'Pit crew rotation balanced for season start.', suggestedFix: 'Avoid consecutive high-fatigue pit weeks.' },
        specialty: 'Pit Crew Choreography & Strategy',
      },
      {
        id: `${t.id}_re1`,
        name: isF2
          ? ['Matteo Rossi', 'Julien Blanc', 'Kieran Scott', 'Diego Navarro', 'Matt Green', 'Bram Vermeer', 'Harry Bell', 'Romain Petit', 'Marco Villa', 'Petr Dvorak'][f1Idx]
          : ['GP Lambi', 'Ricci Adamini', 'Willie Joe', 'Georgie’s Eng (Dudley)', 'Chris Cronin-K', 'Mattia Spini-K', 'Josh Peckett-K', 'James Urwin-K', 'Gary Gannon-K', 'Steven Petrik-K'][f1Idx],
        nationality: t.hqCountry,
        age: 34 + (idx % 8),
        role: 'RACE_ENGINEER',
        teamId: t.id,
        assignedCar: 1,
        rating: base,
        driverAffinity: 86 - (idx % 4) * 3,
        salaryAnnual: Math.round((1_250_000 + Math.max(0, base - 70) * 45_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'CONFIDENT', score: 30, statModifier: 0.8, cause: 'Strong radio rapport with Car 1 driver.', suggestedFix: 'Run Setup Calibration in FP1.' },
        specialty: 'Tyre Thermal Window Management',
      },
      {
        id: `${t.id}_re2`,
        name: isF2
          ? ['Fabio Neri', 'Antoine Lefevre', 'Josh Ward', 'Pablo Ortiz', 'Ben Morris', 'Tim Visser', 'Sam Fox', 'Theo Mercier', 'Enzo Longo', 'Jan Horak'][f1Idx]
          : ['Hugh Bird-K', 'Bryan Bozzi-K', 'Tom Stallard-K', 'Pete "Bono" Bonning', 'Ben Michell-K', 'Pierre Hamelin-K', 'Karel Vasseur-K', 'Gaetan Jego-K', 'Ronan O’Hare-K', 'Mark Slade-K'][f1Idx],
        nationality: t.hqCountry,
        age: 33 + (idx % 9),
        role: 'RACE_ENGINEER',
        teamId: t.id,
        assignedCar: 2,
        rating: base - 3,
        driverAffinity: 79 - (idx % 5) * 3,
        salaryAnnual: Math.round((1_100_000 + Math.max(0, base - 70) * 40_000) * salaryScale),
        contractYearsLeft: 2,
        mentality: { state: 'NEUTRAL', score: 15, statModifier: 0.4, cause: 'Building telemetry baseline with Car 2.', suggestedFix: 'Complete full practice runs.' },
        specialty: 'Fuel & ERS Deployment Mapping',
      }
    );
  });

  list.push(
    { id: 'fa_tc_1', name: 'Otmar Szafnauer-K', nationality: 'United States', age: 58, role: 'TECHNICAL_CHIEF', teamId: null, rating: 84, driverAffinity: 78, salaryAnnual: 2_600_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Offer F1 project leadership.' }, specialty: 'Operations & Chassis Integration' },
    { id: 'fa_aero_1', name: 'Mike Elliott-K', nationality: 'United Kingdom', age: 50, role: 'HEAD_OF_AERO', teamId: null, rating: 83, driverAffinity: 75, salaryAnnual: 2_200_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Provide Level 3+ Wind Tunnel.' }, specialty: 'Low-Drag Floor Sealing' },
    { id: 'fa_re_1', name: 'Hannah "Strategy" Schmitz-R', nationality: 'United Kingdom', age: 39, role: 'RACE_ENGINEER', teamId: null, rating: 88, driverAffinity: 82, salaryAnnual: 1_550_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Pair for wet-weather masterclasses.' }, specialty: 'Wet-Weather Crossover Calls' },
    { id: 'fa_re_2', name: 'Bernie Collins-K', nationality: 'United Kingdom', age: 38, role: 'RACE_ENGINEER', teamId: null, rating: 82, driverAffinity: 78, salaryAnnual: 1_100_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Assign to Car 1 or Car 2.' }, specialty: 'Undercut & Pit Window Timing' },
    { id: 'fa_sd_1', name: 'Zack Brownley', nationality: 'United States', age: 53, role: 'SPORTING_DIRECTOR', teamId: null, rating: 86, driverAffinity: 84, salaryAnnual: 2_100_000, contractYearsLeft: 0, mentality: { state: 'NEUTRAL', score: 0, statModifier: 0, cause: 'Available free agent.', suggestedFix: 'Sign for commercial & pit wall gains.' }, specialty: 'Commercial & Pit Stop Consistency' }
  );
  return list;
}
