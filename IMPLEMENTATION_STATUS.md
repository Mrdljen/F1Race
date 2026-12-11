# Apex Principal — Design Specification Implementation Status

**Stored Design Document:**  
`public/assets/aistudio/F1_Manager_Master_Game_Design_Specification_v5.1_df48311d.md` (~83.7 KB, 1,536 lines — stored in full in the workspace).

**Overall Coverage Estimate:**  
- **Overall Master v5.1 Specification:** **~60% – 65%** implemented  
- **Core Playable Management & Race Weekend Loop (P0):** **~85%** implemented  
- **Deep / Late-Career / Secondary Polish Features (P1–P2):** **~35% – 40%** implemented  

---

## 1. What Is Done

### §0–§2. Architecture, IP Isolation, Entry Modes & Career Persistence
- **Recognizable Nickname-Style Motorsport World (Trademark-Safe):** Recognizable sound-alike & nickname constructors (*Red Crest Racing*, *Scuderia Maranello*, *Papaya Works GP*, *Silver Arrows GP*, *Silverstone Green GP*, *Prema Corse F2*, *ART Tricolore F2*, *Invicta Racing UK*, etc.), drivers (*Maxie "Mad Max" Verhoeven*, *Charly Leclair*, *Lando Norcross*, *Ozzie Pastori*, *Lewie Hammerton*, *Georgie Russ*, *Kimi Antinelli*, etc.), staff, suppliers (*Brixworth Silver HPP*, *Maranello Cavallino PU*, *Milton Keynes Red-Tech*, *Viry Alpine E-Tech*, *Nevers Spec V6 Turbo (F2)*), and 12 closed-spline circuits (*Sakhir*, *Jeddah*, *Albert Park*, *Suzuka*, *Shanghai*, *Monte Carlo*, *Montreal*, *Spielberg*, *Silverstone*, *Spa*, *Monza*, *Yas Marina*).
- **Guided 4-Stage F2 → F1 Progressive Tutorial:**
  - **Stage 1 (Rounds 1–2 · F2 Spec Basics):** Starts in Formula 2 (`GP2`) with streamlined Spec Dallara Garage, Drivers, and 55%-distance Race Weekends (hiding $135M Cost Cap & 6-slider R&D until unlocked).
  - **Stage 2 (Rounds 3–5 · Team Operations):** Unlocks HQ Staff/Ops buildings, Driver Market & Scouting, and secondary F2 sponsors.
  - **Stage 3 (Rounds 6–8 · F1 Transition Prep):** Unlocks for Top-3 F2 contenders (or via optional $1.50M FIA F1 Entry Bond) to pick Season-2 F1 Powertrain/Aero Concept, upgrade Aero Campus buildings, and spend F2 cash + starter ATR (160h WT / 800 CFD) on Next-Season F1 Research.
  - **Stage 4 (Season 2+ · Full Formula 1):** Graduating F2 teams join an 11-team (22-car) F1 grid with carried-over R&D expertise boosts, full $135M Cost Cap Dual Ledgers, Powertrain Pool limits, and WMC Rule Votes.
- **Offline Persistence (`localStorage`):** Deterministic career state autosaved locally (`saveVersion: 2`), including custom team entry and mid-career reload.
- **4 Entry Modes on Title Screen:**
  - *F2 Road to F1 (Guided)* (`FEEDER_LADDER`, default F2 10-team start with 4-stage onboarding)
  - *Existing F1 Constructor* (10 F1 constructors with Board Mandate & financial tier)
  - *Create-a-Team* (custom name, livery accent, F1 engine supplier, driver lineup)
  - *Scenario Mode* (playable challenges: `WET_CROSSOVER` & `COST_CAP_CRUNCH`)
- **Interactive `[TUNE]` Engine Config:** Built-in JSON tune parameter editor & validator in `Rules & Records`.

### §3. Physics, Tyre/Fuel/ERS & Telemetry
- **20 Hz Fixed-Timestep Simulation (`physics.ts`):**
  - Fuel burn physics (`0.035 s/kg` mass penalty) and circuit-accurate starting fuel calculation (`baseFuelTarget`).
  - `4.0 MJ` ERS battery (`Recharge`, `Neutral`, `Deploy`, `Overtake`) + lap harvest/deploy caps.
  - 5 tyre compounds (`SOFT`, `MEDIUM`, `HARD`, `INTER`, `WET`) with thermal operating windows (°C), grip curves, and structural cliff degradation.
  - Semi-quadratic dirty-air aero loss when following closely, DRS zones with detection/activation triggers, slipstream drag reduction, and drying racing line grip dynamics.
- **Track Telemetry & Strategy Tools:**
  - Live `TrackCanvas` 2D closed-spline circuit map with car markers, sector lines, track moisture/rubber state, and pit-exit projected ghost positions.
  - Weather, track temperature, water depth (mm), and Safety Car / VSC neutralisation.

### §4. Cars, R&D, ATR, Powertrain & Spares
- **Open Expertise R&D Loop (`CarsRnDView.tsx` & `economy.ts`):**
  - 6 car component categories (`FRONT_WING`, `REAR_WING`, `UNDERFLOOR`, `SIDEPODS`, `SUSPENSION`, `CHASSIS`).
  - **6 Focus Sliders** (`lowSpeed`, `mediumSpeed`, `highSpeed`, `topSpeed`, `cooling`, `tyrePreservation`) driving both part `statsContribution` and the 10 Track Performance Ratings.
  - Anti-Meta consecutive identical profile alert & `-25%` efficiency check across all 6 sliders, plus a one-click `Vary Focus Sliders` helper and live `Active Projects Queue`.
  - Design, Next-Year Research, and Physical `Manufacture` spares modes.
  - ATR Wind Tunnel Hours & CFD allocation with Jan 1 & July 1 seasonal resets and CFD-to-track correlation reveal (`correlationRevealed`) via FP1 stints.
- **Warehouse Spares & Powertrain Allocation:**
  - Physical spare parts ledger with Cost Cap exclusion logic for manufacturing inventory vs. track-fitted usage.
  - Powertrain pool tracking (`ICE 4/yr`, `ERS 2/yr`, `Gearbox 4/yr`), wear degradation, and automatic/prompted Grid Penalty modal when exceeding season limits.

### §5–§6. Personnel, Feeder Pipeline, HQ & Dual Financial Ledgers
- **Personnel & Mentality (`PersonnelView.tsx`):**
  - Drivers, Race Engineers, Head of Aerodynamics, and Technical Director with attribute ratings and driver-engineer affinity/chemistry.
  - Capped `±2.5` Mentality system with explicit Cause & Fix breakdowns.
  - Free-agent scouting/signing and 1-click Affiliate promotion to main seats.
  - GP2/GP3 Champion Graduation pipeline between seasons.
- **Finances, Sponsors & 15 HQ Facilities (`FinancesFacilitiesView.tsx`):**
  - Dual Ledgers separating **Cost Cap Spend** from **Excluded Operations** (driver/top-3 salaries, facility upgrades, marketing).
  - 15 upgradeable HQ facilities (Aero/CFD, Factory, Pit Crew Training, Simulator, Medical/Hospitality, etc.) with upkeep and seasonal bonuses.
  - Sponsor obligations, race payout settlement, and board confidence tracking.

### §7–§9. Race Weekend Flow, Pit Wall AI, Rules & Career Records
- **Race Weekend (`RaceWeekendView.tsx`):**
  - Practice (`FP1` stint & setup/correlation calibration), Qualifying (`Q1`–`Q3` knockout / grid order), and Race strategy + live Pit Wall controls (`1x`/`2x`/`4x`/`8x` + `Sim to Finish`).
  - Pit Wall AI race engineer logs, pit call & compound/fuel overrides, and 15-lap radio message cooldown enforcement.
- **Rules & Records (`RulesRecordsView.tsx`):**
  - WMC Regulation Votes & seasonal rule changes (e.g., tyre blankets, refueling/ERS/points rule proposals).
  - WDC Drivers Championship, WCC Constructors Championship, and Career Record Book (all-time wins, poles, championships, race history).

---

## 2. What Is Partial or Still Needs To Be Done

### Entry Modes, World Depth & Feeder Ladder
- [ ] **Create-a-Team Depth:** Add Custom Origin background sliders (heritage/funding/aero bias), custom emblem/badge creator, race suit & helmet color/pattern editor, and an interactive initial hiring draft screen.
- [ ] **Dedicated Feeder Calendar:** Add independent GP2/GP3 race calendars, standings simulations, and separate junior part-wear economics (currently feeder starts simulate within the main progression loop).
- [ ] **Scenario Mode & Sandbox:** Add scenario scorecards/star ratings, more scripted challenges (e.g., mid-race floor damage recovery, late Safety Car restart shootout), and a full Sandbox / Custom Championship pre-career rules & grid editor.
- [ ] **24-Circuit World Calendar:** Expand from the current 12 closed-spline tracks to the full 24-circuit Master calendar.

### R&D, Autonomous AI & Testing
- [ ] **Autonomous AI Team R&D:** AI constructors currently tick pre-existing projects and season resets; implement autonomous AI part project creation, budget allocation, and July 1 AI next-year research pivot behavior.
- [ ] **GPRO Paid Private Testing Pipeline:** Add off-weekend paid private test sessions for rookies/affiliates and extra correlation/setup data.
- [ ] **Multi-Variant Comparison Drawer:** Add side-by-side spec & weight/aero comparison drawer across built part variants on Car 1 vs. Car 2.

### Race Weekend, Cameras, Radar & Audio
- [ ] **Full FP1 / FP2 / FP3 Structure & Programmes:** Split Practice into FP1, FP2, and FP3 sessions with selectable Practice Programmes (Quali Sim, Race Long-Run, Tyre Deg Test, Aero Flow) and Wet-Weather Setup switching.
- [ ] **Sprint Weekend Execution:** `isSprintWeekend` exists on calendar data, but `SQ1`–`SQ3` Sprint Shootout and 100 km Sprint Race session flows still need to be wired.
- [ ] **Red Flag Stoppage & Restart Flow:** Implement full Red Flag suspension (free tyre change/repair rules, standing/rolling restart queue) beyond VSC/SC.
- [ ] **Live Race HUD Additions:**
  - Dedicated 20/40/60-minute Weather Radar forecast timeline bar
  - 5 distinct camera/onboard views (`T-Cam`, `Visor Cam`, `Nose Cam`, `Chase Cam`, `Broadcast`)
  - Top-Left Picture-in-Picture (PiP) Replay window for overtakes/incidents
  - `Battle Assist` UI toggle & Front Wing flap angle adjustment (`-2` to `+2`) on pit calls
  - WebAudio engine/kerb/pit-stop SFX & synthesized radio chatter.

### Personnel, Contracts & Cost Cap Enforcement
- [ ] **Advanced Contract Clauses:** Buyout clauses, guaranteed #1 driver status, performance exit clauses, and facility upgrade promises.
- [ ] **Extended Staff & Transfers:** Staff poaching notices, Scouting Sub-Team assignments, `Chief Mechanic`, `Commercial Director`, and `Finance Director` roles, plus mid-season driver/staff transfers, retirements, and procedural newgen youth generation.
- [ ] **Automated Year-End Cost Cap Enforcement & Board Game Over:** `evaluateCostCapStatus` already computes fines, ATR cuts, points deductions, and aero freezes, but automated end-of-season audit triggers and a Board Ultimatum / Sacking Game Over flow need full UI wiring.

### Visual Presentation, Replay, Saves & Accessibility
- [ ] **Interactive 2.5D/3D HQ Bay Background:** Upgrade the HQ dashboard backdrop with an interactive facility bay view.
- [ ] **Post-Race Replay & Lap-Time Telemetry Chart:** Deterministic post-race lap chart, tyre stint history visual, and lap-by-lap replay scrubber.
- [ ] **Multi-Slot Manual Save & JSON Export/Import:** Support multiple named career save slots plus downloadable/importable JSON save backups.
- [ ] **Settings & Onboarding:** Add Audio volume, UI Text-Scale, and Colour-Blind palette toggles in Settings, plus step-by-step interactive onboarding tooltips across Practice, Qualifying, and Race.
