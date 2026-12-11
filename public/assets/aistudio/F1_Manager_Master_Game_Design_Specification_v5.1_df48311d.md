# Master Game Design & Technical Specification: Premier Open-Wheel Motorsport Management Simulation

**Document Version:** 5.1 (Reconciled Production Master --- Design Brief
Audit, Evidence Labels & Expanded Acceptance Criteria)\
**Research & Baseline Snapshot:** 11 December 2026\
**Primary Mechanical & Presentation References:** *F1 Manager
2022--2024* (Frontier Developments, including Update 1.11 Customisation
Baseline), *GPRO (Grand Prix Racing Online)*, *Motorsport Manager*
(Playsport), *Football Manager* (Sports Interactive)\
**Integrated Critiques, Reviews & Community Benchmarks:** *The Race*
Series Retrospective (27 Nov 2024), Critic Reviews (*PC Gamer*,
*Tweakers*, *Motorsport.com*, *Top Gear*, *RaceFans*, *TechRadar*, *IGN
Nordic*, *Jump Dash Roll*, *Game8*, *Traxion*), *Realistic Racing 5.0*,
*Extended UI / New Race Leaderboard*, *Pit Wall AI*, *Database Editor /
MrOnly Mentality & AI Fixes*, *Formation Lap & Safety Car Start*,
*Paddock Wire*, *Realistic Transfers Lite*, *Driver Swap*, *Wet Weather
Setups Lite*, and *F1 Manager Engineer*.

------------------------------------------------------------------------

## 0. Read This First: Product Definition, Ground Rules & Player Promise

### 0.1 Product Definition & Core Fantasy

Build a definitive, single-player, season-spanning premier open-wheel
motorsport management simulation. The player is the **Team Principal**
of a racing organisation---not merely controlling two cars on Sunday,
but managing an entire multi-year enterprise across **tablet (landscape
primary), phone (portrait and landscape adaptive), and PC**.

Across up to 24 race weekends per season and multi-decade careers, the
player recruits and develops drivers, affiliate talent, and technical
leadership; designs, researches, tests, and manufactures car parts;
upgrades and maintains headquarters facilities; manages cashflow and
strict Cost Cap accounting; satisfies sponsors and board expectations;
navigates winter regulation shocks and FIA rule votes; and commands live
practice, qualifying, sprint, and Grand Prix sessions from the pit wall.

### 0.2 Non-Negotiable Ground Rules & Platform Mandates

1.  **Touch-First Adaptive Multi-Platform Architecture:**
    -   **Tablet (Landscape) & PC:** Full split-screen
        broadcast/tactical view flanked by the left Timing Tower, top
        Race Control/Weather bar, and bottom-left/bottom-right Dual
        Driver Control Decks.
    -   **Phone (Portrait & Landscape):** One-handed ergonomic layout
        where the top 40% displays the 2D/3D track map and broadcast
        action feed, the middle 30% displays the compact configurable
        Timing Tower, and the bottom 30% provides swipeable/tabbed Car 1
        & Car 2 control cards with large finger-sized Pace, Fuel, ERS,
        and Pit buttons.
    -   **Dual Render Modes:** Toggleable between a **broadcast-style 3D
        track presentation** and a **lightweight 2D tactical top-down
        race view** (ensuring smooth 60 FPS performance and low battery
        drain on mid-range tablets and phones).
2.  **Strictly Single-Player & Offline-First:**
    -   Zero mandatory online connection, zero accounts, zero
        matchmaking, zero loot boxes, and zero pay-to-win mechanics
        (explicitly rejecting the predatory mobile monetization and
        online requirements criticized in *F1 Clash*).
    -   Optional offline/local reproducible scorecards for Scenario Mode
        only.
3.  **Flexible Play Pacing (`Live Control` vs. `Quick Simulation`):**
    -   Players can run every session live (`~20–30 minutes` per race
        weekend) or delegate/simulate practice, qualifying, or entire
        race weekends (`~8–10 minutes` per weekend) via staff. Both play
        styles must be fully supported, transparent, and balanced.
4.  **Fictional World Identity with Day-One Real-Data Moddability:**
    -   Base shipping content uses invented teams, drivers, staff,
        sponsors, circuits, and original broadcast/UI graphics and audio
        (respecting all trademark and IP boundaries; never extracting or
        reusing proprietary assets from Frontier or Formula 1).
    -   All rosters, ratings, liveries, calendars, and regulations live
        in unencrypted SQLite/JSON files (`/Data/`) so players can load
        real-world season packs and custom databases on day one.
5.  **Every Numeric Value Is an Exposed Tuning Dial (`[TUNE]`):**
    -   Zero balance constants are buried in compiled code. Every
        `[TUNE]` parameter is exposed in external JSON/SQLite
        configuration files for playtest iteration and player sandbox
        customisation.
6.  **Numbers Explain Themselves:**
    -   Every attribute change, morale shift, Cost Cap deduction, grid
        penalty, setup recommendation, and race strategy outcome must
        surface its exact cause in plain language. No hidden catch-up
        rubber-banding and no silent penalty traps.

> **The Core Player Promise:** Every decision has a reason, a cost, a
> risk, a consequence, and a visible result---now or later in the
> season. The player must always be able to explain why their car gained
> pace, why a driver lost confidence, why a rival beat them, why
> cashflow tightened, or why a race strategy succeeded or failed.

### 0.3 Strict Priority Order for Every Design Decision

1.  **Systemic Depth & Consequences** (meaningful engineering
    trade-offs, design philosophy jeopardy, real financial and sporting
    sanctions)
2.  **Clarity & Self-Explaining Numbers** (open expertise values,
    explicit morale causes/fixes, pre-action grid-drop/Cost Cap
    confirmation dialogs)
3.  **Sporting & Financial Rules Accuracy** (6-month ATR resets,
    accurate Cost Cap exclusions for warehouse spares, mandatory
    feeder-series champion graduation)
4.  **Broadcast Presentation & Audio Immersion** (automated TV director,
    contextual cooldown-governed radio, responsive touch/desktop HUD)

------------------------------------------------------------------------

## 1. Empirical Synthesis: Reference Games, Critiques & Community Mods

### 1.1 What Each Reference Game Teaches Us

-   ***F1 Manager 2022--2024* (Frontier Developments):** The structural
    and visual baseline for the fantasy---weekend flow (FP1--FP3,
    Q1--Q3, Sprint, Race), 6-part aero development + research, staff
    hierarchy, Create-a-Team (11th grid team), mentality system, driver
    academy/affiliates, mechanical failures across sessions, staff
    poaching, and broadcast-style race presentation.
-   ***GPRO (Grand Prix Racing Online)*:** The benchmark for data-driven
    engineering depth---interactive **setup-by-driver-feedback** with
    per-lap attempt costs, a slow multi-race
    **testing-to-R&D-to-engineering pipeline**, **per-part wear vs. risk
    economics** (gambling on worn parts vs. paying to replace them),
    **circuit telemetry accumulation** across visits, and a **multi-tier
    promotion/relegation division ladder** up to an Elite tier.
-   ***Motorsport Manager* (Playsport):** The touch-friendly UI
    ergonomic reference---accessible pace/fuel/tyre controls, Strategy
    Director weekend delegation, and Steam Workshop mod longevity.
-   ***Football Manager* (Sports Interactive):** The gold standard for
    optional granular depth---transparent staff delegation, interlocking
    systems (scouting, facilities, morale, recruitment), active AI
    transfer markets, and multi-season career memory.
-   **Solo-Dev Indies (*Paddock Chief*, *Team Principal*, *Chicane
    Manager*, *Race Manager*):** Prove the viability of lightweight 2D
    top-down race views, fictional grids, multi-tier
    promotion/relegation ladders, and deep player-editable rule physics
    (tyre wear, dirty air, points systems).

### 1.2 What Critics & Community Mods Reveal (Empirical Evidence)

  --------------------------------------------------------------------------------
  Benchmark / Mod             Approx. Downloads / Core Player Demand Integrated
                                           Source into Base Game
  ----------------------- ----------------------- --------------------------------
  **Database Editor**          #1 Most Downloaded Editable transfers, contracts,
                                                  driver numbers, car stats, team
                                                  comparisons, and season
                                                  analytics screens.

  **2025 / 2026 Season            64,500 / 42,000 Living, data-driven grids,
  Updates**                                       regulation cycles, liveries,
                                                  helmets, and ratings refreshed
                                                  across seasons.

  **F1M24 Real Sponsor                     38,500 Authentic commercial branding
  Logos**                                         and cohesive sponsor decal
                                                  placement across chassis and
                                                  suits rather than generic
                                                  placeholders.

  **Extended UI**                          33,200 High-density live timing tower:
                                                  `LEADER / INTERVAL / RELATIVE`
                                                  gaps, exact tyre wear/temps,
                                                  last lap, and sector splits.

  **Realistic Racing                      22,000+ Credible deterministic physics,
  (v5.0)**                                        realistic pace-mode spreads,
                                                  semi-quadratic dirty air,
                                                  mechanical reliability, and
                                                  track evolution.

  **Formation Lap &                        2,000+ Full formation laps (tyre
  Safety Car Start**                              warm-up), standing starts,
                                                  SC-led rolling starts, and
                                                  rule-accurate restart
                                                  procedures.

  **Paddock Wire /                       Hundreds Event-driven paddock journalism,
  Realistic Transfers /                           transfer rumours, active AI
  Driver Swap**                                   poaching, and direct mid-season
                                                  affiliate-to-race-seat swaps.

  **Wet Weather Setups              Community Mod Dedicated wet-weather setup
  Lite**                                          profiles and AI weather-specific
                                                  setup adaptation.

  **Strategy Director /               Top MM Mods Optional weekend delegation for
  Chaos (MM)**                                    small screens/quick play +
                                                  configurable incident/variance
                                                  tuning dials.
  --------------------------------------------------------------------------------

### 1.3 Complete Catalogue of 13 Ranked Problems Solved in This Specification

1.  **Repetition & Missing Long-Term Arc:** Solved via optional
    **feeder-tier career progression** (start in F3/F2-tier teams and
    earn promotion), **winter regulation shocks** with aerodynamic
    concept risks, event-driven narrative dilemmas, and replayable
    **Scenario Mode**.
2.  **Hidden Math & "Solved Meta" in R&D:** Solved by displaying **Part
    Expertise** openly (`0–100`), forcing AI teams to use identical
    slider/research rules, adding **CFD-to-track correlation variance
    (`75%–98%`)**, and applying **`-25%` diminishing returns** to
    repeated identical slider profiles.
3.  **Unconvincing Race AI & Pace/Fuel Exploits:** Solved by binding AI
    cars to the exact same tyre thermal/wear, `0.035 s/kg` fuel mass,
    and `4.0 MJ` ERS physics as the player, plus circuit-aware
    overtaking probabilities.
4.  **Tedious Setup Sliders:** Solved by transforming setup into a
    **touch-friendly GPRO-inspired feedback puzzle** (limited attempts,
    engineer feedback clarity, physical wing/camber trade-offs) plus
    optional one-click **Auto-Setup**.
5.  **Opaque & Overpowered Mentality Swings:** Solved by capping
    mentality stat modifiers at **`±2.5` points**, applying mentality
    equally to AI teams, and attaching a **plain-language cause and
    suggested fix** to every mood shift.
6.  **Punishing/Buggy Early Economy & Toothless Cost Cap:** Solved with
    a **live Cost Cap forecast meter**, pre-commitment overspend
    warnings, exclusion of unused warehouse spares from the cap,
    guaranteed Create-a-Team prize money, tiered sporting sanctions, and
    a forgiving Season 1 buffer.
7.  **Contract & Economy Soft-Locks:** Solved with sane salary price
    curves, **Quick + Advanced negotiation paths**, transparent
    acceptable ranges, and clear rejection reasons.
8.  **No Junior-Series Team Principal Path:** Solved via a **multi-tier
    championship ladder** with promotion and relegation.
9.  **Low Race HUD Information Density:** Solved natively with a
    configurable timing tower (`Compact` vs. `Extended` telemetry
    drawer) and **Pit Wall AI** automation.
10. **Silent Penalty Traps:** Solved with mandatory **confirmation
    dialogs** warning of grid drops (e.g., exceeding the 2-ERS season
    limit), Cost Cap breaches, or parc fermé locks before committing
    changes.
11. **Generated Staff/Driver Presentation Gaps:** Solved by ensuring
    generated personnel have full portraits, personality traits, and
    contextual radio/communication templates.
12. **Over-Easy Overtaking & Unbreakable DRS Trains:** Solved via
    semi-quadratic dirty air, calibrated DRS deltas, and an exposed
    **Overtake Probability tuning dial**.
13. **Mobile-Genre Monetization Traps:** Strictly offline,
    single-purchase, zero pay-to-win, zero loot boxes.

------------------------------------------------------------------------

## 2. Visual Identity, Reference Links & Adaptive UI/UX Blueprint

### 2.1 Visual Reference Gallery & External Design Benchmarks

Before implementing UI layouts, 3D/2D camera feeds, or livery editors,
reference these official showcases and community UI layouts for visual
hierarchy, telemetry density, and presentation standards:

-   **Live Race HUD, Telemetry & Broadcast Presentation:**
    -   Official *F1 Manager 2024* Features Overview (broadcast camera
        cuts, HUD layout, weather effects):
        https://www.f1manager.com/2024/news/features-overview
    -   *Extended UI* Mod Visual Gallery (high-density timing tower
        intervals, tyre age/wear badges, sector splits):
        https://www.overtake.gg/downloads/extended-ui.70901/
    -   *Formation Lap & Safety Car Start* UI Visuals (top-centre
        `FORMATION LAP` / `STARTING TYRES` / `RACE CONTROL` banners):
        https://www.overtake.gg/downloads/formation-lap-safety-car-start-mod.87455/
-   **Car Development, R&D Sliders & Setup UI:**
    -   Official *Car Development & Research Guide* (6-part aero
        hierarchy, ATR Wind Tunnel/CFD sliders, Grid Rank comparison):
        https://www.f1manager.com/2024/news/car-development-research-guide
    -   *F1 Manager Engineer* Visual Gallery (visual focus slider
        guides, part evolution charts, setup feedback targets):
        https://www.overtake.gg/downloads/f1-manager-engineer-in-game-development-and-setup-assistant-ue4ss.87653/
    -   *SimRacingSetup* Visual Setup Guide (5 setup sliders and driver
        confidence feedback bands):
        https://simracingsetup.com/f1-manager/f1-manager-2024-setup-guide/
-   **Create-a-Team Livery Editor, Sponsors & Headquarters:**
    -   Official *How to Create a Team* Visual Showcase (Team Origins,
        badge creator, multi-layer livery editor, sponsor decal slots):
        https://www.f1manager.com/2024/news/how-create-team
    -   *F1M24 Real Sponsor Logos* Visual Comparison (authentic sponsor
        branding across chassis, wings, and race suits):
        https://www.overtake.gg/downloads/f1m24-real-sponsor-logos.70884/
    -   Official *Improving Marketability & Sponsorships* Guide (sponsor
        engagement plans and Team Hub visuals):
        https://www.f1manager.com/2024/news/improving-marketability-f1r-manager-2024

### 2.2 Visual Aesthetic, Color System & Accessibility

-   **Theme:** Modern dark-mode motorsport telemetry interface inspired
    by live F1 broadcast graphics and pit-wall engineering terminals.
-   **Color Palette:**
    -   Primary Canvas: Deep Slate / Obsidian (`#0B0E14`)
    -   Secondary Panels / Cards: Carbon Navy (`#141923`) with `1px`
        border (`#232B3A`)
    -   Primary Text: Crisp White (`#F4F6F9`) \| Secondary Telemetry
        Labels: Muted Steel (`#8E9BAE`)
    -   Semantic Accents:
        -   Session Green / Optimal: `#00D26A`
        -   Yellow Flag / Caution / Medium Wear: `#FFB800`
        -   Red Flag / Critical / Overheating: `#FF2E4C`
        -   DRS / ERS Active Cyan: `#00E5FF`
        -   Dynamic Team Accent: Pulled dynamically from the player's
            selected or custom-created team primary hex color.
-   **Accessibility & Usability Standards:** Colour-blind-safe palette
    presets, scalable UI and text (`80%–140%`), minimum `44x44pt` touch
    targets on mobile/tablet, keyboard/mouse shortcuts on PC, pause and
    simulation speed controls (`1x`, `2x`, `4x`, `8x`, `16x`),
    reduced-motion camera toggles, and clear icon tooltips.

### 2.3 3D/2D Track Presentation & Broadcast Camera System

-   **24 Functional Circuits:** Distinct elevation profiles, kerbs,
    runoff zones, pit-lane loss times, straight-line lengths,
    corner-speed distributions, and dynamic track surface evolution
    (`grip = 0.92` green track in FP1 building to `1.00` along the
    racing line as rubber lays down; rain washes rubber away and resets
    grip).
-   **Dynamic Weather & Water Depth:** Ambient and track temperatures
    (driven by sun angle and cloud cover), wind speed/direction, and
    track water depth (`0.0 mm` dry to `4.0+ mm` standing water),
    visually rendering drying racing lines as water disperses.
-   **Automated TV Broadcast Director & PiP Replays:** An AI director
    continuously scores every car for "action value" (gap `< 0.8s`,
    overtake attempt, pit entry/exit, yellow-flag sector, fastest lap)
    and cuts across trackside telephoto lenses, crane cams, helicopter
    cams, and onboard feeds unless the player locks onto a specific car.
    Major off-camera incidents trigger a **Picture-in-Picture (PiP)
    Replay Window** in the top-left corner.
-   **5 Player-Selectable Car Cameras (in 3D Mode) + 2D Tactical View:**
    1.  `T-Cam (Roll Hoop)`: Elevated broadcast onboard view showing
        front tyres, halo, and apex visibility.
    2.  `Helmet / Visor Cam`: Eye-level immersive driver perspective
        with subtle G-force head movement and visor rain droplets.
    3.  `Front Wing / Nose Cam`: Low-to-ground speed perspective for
        judging dirty air and slipstream proximity.
    4.  `Chase / Rear Cam`: Elevated third-person view behind the rear
        wing.
    5.  `Heli / Trackside Broadcast Cam`: Dynamic tracking camera locked
        to the selected driver.
    6.  `2D Top-Down Tactical View`: Crisp vector circuit overlay with
        real-time car markers, tyre badges, DRS zones, and sector flags
        (default option for low-power mobile/battery-saving play).

### 2.4 Headquarters & Management Hub Architecture (7 Core Modules)

-   **Interactive 3D/2.5D Engineering Bay:** Renders the team's
    garage/factory in the background with active team livery, newly
    fitted aero parts on the chassis, and evolving HQ buildings.
-   **Contextual Action Sidebar & "Continue" Button:** One primary
    **Continue** button advances days automatically (`1x`, `2x`, `4x`)
    and auto-pauses when an actionable email arrives, a
    design/manufacturing batch finishes, a contract deadline hits, a
    sponsor cycle resets, an FIA rule vote opens, or a Race Weekend
    begins.
-   **Top-Level Navigation Modules:**
    1.  `Home (Principal Dashboard)`: Answers *What needs my attention
        now? How is the team performing? Are we financially safe? What
        happens before the next race? What are our long-term
        projects?*---displaying prioritized inbox dilemmas (with
        explicit consequence ranges on every choice), board confidence,
        cash/Cost Cap forecast meters, active R&D/facilities, Paddock
        Media feed, and next-race countdown.
    2.  `Cars`: Car 1 & Car 2 loadouts, 6-part aero design, next-season
        research, warehouse inventory (with visible part lifespan
        meters), and powertrain pool.
    3.  `Drivers & Staff`: Main drivers, affiliate/academy drivers, race
        engineers, senior leadership, scouting, and streamlined contract
        negotiations.
    4.  `Race Weekend`: Circuit telemetry profile (corner-speed
        distribution, pit loss, historical circuit telemetry data, tyre
        stress), tyre allocations, weather forecast, and strategy
        planner.
    5.  `Finances & Sponsors`: Operating cashflow ledger, live Cost Cap
        ledger, 1 Main + up to 5 Secondary sponsor slots, 6-week
        engagement plans, and prize money projections.
    6.  `Facilities`: 15 upgradeable and refurbishable HQ buildings with
        condition meters and construction queues.
    7.  `Rules & Standings`: WDC/WCC standings, F2/F3 feeder tables,
        active sporting/technical regulations, FIA rule votes, and
        permanent Career Record Book.

### 2.5 Live Race HUD Blueprint (Native *Extended UI* + *Pit Wall AI*)

-   **Top-Left --- Dynamic Timing Tower:**
    -   Displays Position (`1–20` or `1–22`), Position Change arrow
        (`▲/▼`), 3-Letter Driver Code, Team Color Strip, Current Tyre
        Compound Badge (`S`, `M`, `H`, `I`, `W`) + Tyre Age in laps, Pit
        Stop Count, Active Penalties, and Gap.
    -   **Single-Click Interval Mode Toggle:** Switches gaps instantly
        between `LEADER` (gap to P1), `INTERVAL` (gap to car ahead), and
        `RELATIVE` (live time delta relative to the player's currently
        selected driver, highlighting pit-window re-entry position).
    -   **Configurable Density / Expandable Telemetry Drawer:** Reveals
        live sector times (`S1`, `S2`, `S3`), last lap time, best lap
        time, and DRS status (`ACTIVE` / `IN RANGE`).
-   **Top-Center --- Session & Flag Status Banner:** Displays Session
    (`FP1–Q3`, `SPRINT`, `RACE`), Lap Counter (`LAP 24/58` or
    `FORMATION LAP / STARTING TYRES`), Track Flag (`GREEN`,
    `YELLOW SECTOR 2`, `VSC`, `SAFETY CAR`, `RED FLAG`), and Race
    Control notification ticker.
-   **Top-Right --- Weather & Strategic Track Map:** Displays Track Temp
    (`°C`), Air Temp (`°C`), Track Water Depth (`0.0 mm`), Grip Level
    (`Optimal`), scrollable 20/40/60-minute radar forecast bar (accuracy
    scaled by HQ Weather Centre level), and live track map with
    **Projected Pit Exit Ghost Markers** showing where Car 1 and Car 2
    would rejoin traffic if pitted on the current lap.
-   **Bottom-Left & Bottom-Right --- Dual Driver Control Decks (Car 1
    Left, Car 2 Right):**
    -   **Live Telemetry Readouts:** Exact Tyre Wear (`84%`), **Exact
        Surface & Carcass Temperatures (`98°C / 94°C`)** color-coded
        against optimal compound operating windows (`Blue = Cold`,
        `Green = Optimal`, `Amber = Warm`, `Red = Overheating`), Fuel
        Delta (`+0.4 LAPS / +0.6 kg`), ERS Battery Charge (`72%` + net
        charge/deploy arrow), Driver Confidence Bar (`Low`, `Neutral`,
        `High`, `Peak`), and Team Radio Audio Waveform / Transcript
        button.
    -   **Tactical Sliders & Toggles:**
        -   *Tyre Pace (5 levels):* `Conserve` \| `Light` \| `Standard`
            \| `Aggressive` \| `Attack`
        -   *Fuel Mode (3 levels):* `Conserve` \| `Balanced` \| `Push`
        -   *ERS Mode (4 levels + toggle):* `Harvest` \| `Neutral` \|
            `Deploy` \| `Top-Up` + `[Battle Assist ON/OFF]`
        -   *Driver Orders:* `Hold Position`, `Don't Fight Teammate`,
            `Clean Air (Lift & Coast)`, `Defend Always`, `Pit This Lap`
            (compound + front-wing flap adjustment + target lap).
    -   **Mandatory Upgrade --- Pit Wall AI Toggle
        (`[PIT WALL AI: OFF / AUTO]`):** Delegates real-time pace, fuel,
        and ERS adjustments to the assigned Race Engineer to keep tyres
        inside their thermal operating window and execute the player's
        planned pit strategy, logging every decision in a collapsible
        mini-feed
        (`"Lap 18: Switched to Light Pace to cool front-left carcass below 105°C"`)
        while allowing instant manual override.

------------------------------------------------------------------------

## 3. Game Modes, Macro Career Loop & Difficulty Customisation

### 3.1 Core Game Modes

1.  **Existing Team Career:** Select any established constructor with
    authentic starting HQ facilities, car baselines, driver/staff
    contracts, cash reserves, and board expectations. Each competitive
    tier presents distinct management challenges rather than a uniform
    progression curve.
2.  **Feeder-Tier Career Ladder (GPRO / *Motorsport Manager*
    Progression):** Start as Team Principal of a budget-constrained
    junior-tier team (F3/F2 equivalent), manage tight per-lap and
    part-wear economics, win promotion to the next tier, and climb to
    the premier championship.
3.  **Create-a-Team Mode (11th Grid Team):**
    -   **Identity & Livery Customizer:** Custom team name, 3-letter
        code, HQ country, badge creator, multi-layer livery editor
        (base, secondary, accent, metallic/matte/gloss sliders, sponsor
        decal slots), race suits, and helmets.
    -   **5 Starting Origin Archetypes + Custom Sliders:**
        -   *Backmarker Underdog ("Hungry Newcomer"):* `$15M` starting
            cash, Level 1--2 facilities, lowest grid car, patient board
            (`P9–P10` target).
        -   *Technical Innovator ("Technical Breakthrough"):* `$25M`
            starting cash, Level 3 Wind Tunnel/CFD, strong aero
            baseline, weak hospitality facilities.
        -   *Midfield Contender:* `$40M` starting cash, balanced Level 3
            facilities, midfield car, regular points target (`P6–P7`).
        -   *Commercial Giant:* `$65M` starting cash, Level 4
            hospitality/tour facilities, high sponsor revenue, mediocre
            initial chassis.
        -   *Works Manufacturer:* `$80M` starting cash, Level 4--5
            facilities, top-tier car, ruthless board demanding podiums
            in Year 1 and titles by Year 2.
        -   *Custom Origin:* Unlocks direct sliders for starting cash,
            facility levels, powertrain tier, and baseline car stats.
    -   **Powertrain Selection & Initial Hiring Draft:** Choose from 4
        engine suppliers (`Ferrari`, `Mercedes`, `Red Bull Powertrains`,
        `Renault` at `$10M–$18M/yr`) differentiated by **Power**, **Fuel
        Efficiency**, **Cooling Demand**, and **Durability**, then hire
        2 Main Drivers, up to 4--10 Affiliates, 2 Race Engineers, 1
        Technical Chief, 1 Head of Aero, and 1 Sporting Director within
        budget.
4.  **Custom Championship / Sandbox Mode:** Configure custom teams,
    driver/staff line-ups, calendar length and track order, sprint
    weekend count, points systems, technical/financial rulesets,
    starting budgets, and equal-performance toggles before starting a
    save.
5.  **Scenario & Challenge Mode:** Reproducible tactical crises with
    fixed simulation seeds and optional offline scorecards (e.g.,
    defending points with floor damage, wet-dry crossover pit calls,
    surviving a Cost Cap audit, or managing a late-race Safety Car
    restart).

### 3.2 Granular Difficulty, Variance & Delegation Controls

-   **Race AI Difficulty:** `Easy`, `Standard`, `Hard`, `Veteran`,
    `Legend` (scales AI tyre/ERS optimization, undercut timing, and
    overtake decisiveness---never hidden grip or horsepower).
-   **Car Development AI Aggressiveness:** `Standard`
    vs. `Hyper-Competitive` (controls how aggressively AI teams optimize
    R&D sliders and shift capacity to next-year research).
-   **Financial & Board Strictness:** `Forgiving` (recommended for
    Season 1 onboarding), `Standard`, `Unforgiving`.
-   **Mentality Sensitivity Multiplier:** `0% (Disabled)` to
    `100% (Default ±2.5 Cap)`.
-   **Chaos / Variance Dial:** Adjusts mechanical failure and on-track
    incident probabilities (`Low`, `Realistic`, `High Chaos`).
-   **Transparent Staff Delegation & Assists:** Toggle
    auto-refurbishment for facilities at `75%` condition, one-click
    Auto-Setup in practice, and Strategy Director weekend simulation
    (Quick Mode).

### 3.3 Weekly, Monthly & Yearly Macro Rhythm

-   **Weekday Operations:** Actionable emails arrive (each dilemma
    displays sender, subject, deadline, auto-resolve default, and exact
    cost/benefit consequence ranges---zero hidden traps). Car design,
    research, manufacturing, and facility upgrades tick daily.
-   **Race Weekend:** Friday FP1/FP2 -\> Saturday FP3/Qualifying -\>
    Sunday Grand Prix (or Sprint compressed format).
-   **Monthly Accounting (1st of Month):** Board budget and
    Constructors' prize money arrive; monthly salaries, facility upkeep,
    and sub-team costs are deducted.
-   **Per Race Weekend:** Sponsors pay weekend retainers and evaluate
    race-day performance targets.
-   **Off-Season / Year-End:** Winter regulation changes erode affected
    Part Expertise; next-year Research lands; contracts expire and rival
    poaching occurs; the Board conducts its annual performance review
    (capable of issuing ultimatums or dismissal).

------------------------------------------------------------------------

## 4. Car Architecture, R&D Pipeline & Regulation Cycles

### 4.1 Car Parts & Attribute Mapping (6 Aero + 3 Powertrain -\> 10 Track Stats)

-   **6 In-House Developed Aero/Chassis Parts:**
    1.  **Chassis:** `Top Speed`, `Acceleration`, `Airflow Front`,
        `Engine Cooling`, `Minimum Lifespan`
    2.  **Front Wing:** `Low-Speed Downforce`, `Airflow Front`,
        `Airflow Sensitivity`, `Brake Cooling`
    3.  **Rear Wing:** `High-Speed Downforce`, `Drag Reduction`,
        `DRS Delta`
    4.  **Sidepods:** `Medium-Speed Downforce`, `Airflow Middle`,
        `Drag Reduction`, `Engine Cooling`
    5.  **Underfloor:** `Low/Medium/High-Speed Downforce`,
        `Airflow Sensitivity`, `Tyre Preservation`
    6.  **Suspension:** `Low-Speed Downforce`, `Tyre Preservation`,
        `Brake Cooling`, `Minimum Lifespan`
-   **3 Supplier Powertrain Components (Season Pool Limits):**
    -   **Engine (`ICE`, `4/yr`):** `Power Output`, `Fuel Efficiency`,
        `Thermal Degradation`
    -   **ERS (`2/yr`):** `Energy Recovery Rate`,
        `Deployment Efficiency`, `Thermal Degradation`
    -   **Gearbox (`4/yr`):** `Acceleration Shift Time`,
        `Mechanical Reliability`
    -   *(Mandatory UX Safeguard: Replacing any pool-limited
        component---especially ERS---triggers an explicit confirmation
        dialog displaying exact grid-drop penalties and Cost Cap impact
        before confirming).*
-   **10 Player-Facing Track Performance Stats:** `Top Speed`,
    `Acceleration`, `DRS Effectiveness`,
    `Low-Speed Cornering (<110 km/h)`,
    `Medium-Speed Cornering (110–190 km/h)`,
    `High-Speed Cornering (>190 km/h)`, `Dirty Air Tolerance`,
    `Tyre Preservation`, `Engine Cooling`, and `Brake Cooling`.
-   **Per-Part Lifespan & Wear Risk Economics (GPRO-Inspired):** Every
    aero and powertrain part displays its live condition and minimum
    race lifespan on the main `Cars` screen. Players can shave up to
    `1.5 kg` of part weight (`~0.045s/lap` gain) at the cost of shorter
    lifespan, or gamble on running a worn part one extra race while
    weighing rising failure/scrutineering risk against replacement cost.

### 4.2 Design, Manufacture, Research & GPRO-Style Testing Pipeline

1.  **Open Part Expertise (`0–100` Visible Scale):** Roughly `80%` of a
    part's performance derives from the team's **Part Expertise**
    (displayed openly in the UI rather than hidden), with the remaining
    `20%` coming from Technical Chief/Head of Aero ratings, HQ
    facilities, and Wind Tunnel/CFD allocation.
2.  **Design Projects (Current Season):** Assign `1–6` engineers,
    allocate Wind Tunnel hours and CFD (`MAUh`), tune **9 Focus
    Sliders** + **Weight/Lifespan Slider**, and select pace (`Normal`,
    `Intense` `+50%` cost / `+25%` speed / `1.5x` expertise gain, or
    `Rushed` `+100%` cost / `+50%` speed / reduced expertise gain).
    Players can keep multiple part variants (e.g., low-drag Monza wing
    vs. high-downforce Monaco wing).
3.  **Manufacture & Warehouse Inventory:** Produce `1–6` physical units
    via `Normal` (`14 days`), `Rush` (`7 days`, `2x` cost), or
    `Emergency` (`1 day`, `4x` cost), showing exact delivery dates
    relative to upcoming race weekends.
4.  **Next-Season Research & Staged Testing Pipeline:**
    -   Unlocks when the FIA announces next year's regulation changes
        (around Race 5--6), building next-year **Base Part Expertise**
        to offset winter regulation nerfs.
    -   Optional **Private/In-Season Testing Pipeline (GPRO-Inspired):**
        Running paid test laps wears test components (blocked if any
        part exceeds `90%` wear) and converts **Test Points -\> R&D
        Points -\> Engineering Character Points** over subsequent race
        weekends, decaying gradually if testing stops.

### 4.3 Eliminating the "Solved R&D Meta" & Design Philosophy Jeopardy

-   **Twice-Yearly ATR Resets:** Wind Tunnel and CFD pools reset on
    **January 1 and July 1**, scaled by reverse Constructors'
    Championship order (`70%` baseline for P1 up to `115%` for P10/P11).
    Unused hours expire at each 6-month cutoff.
-   **CFD-to-Track Correlation Variance:** Every newly designed part has
    a hidden `Actual Performance` vs. `Projected Performance`.
    Correlation accuracy scales from `75%` (worn Level 1 Wind
    Tunnel/CFD) to `98%` (100%-condition Level 5 Wind Tunnel/CFD + elite
    Head of Aero), revealed only when running laps in FP1.
-   **Concept Philosophy Choice & Diminishing Returns:** Before major
    regulation cycles, teams commit to an aerodynamic concept philosophy
    (e.g., *Outwash High-Rake*, *Downwash Coanda*, *Zero-Pod Low-Drag*).
    Picking a concept that clashes with new regulations or repeating the
    exact same slider profile on consecutive iterations (`-25%`
    efficiency penalty) creates genuine multi-race catch-up jeopardy.
-   **Active AI R&D:** AI teams evaluate their lowest-ranked car stats
    relative to the grid, adjust focus sliders dynamically, shift
    `>=40%` of capacity into Research after the July 1 ATR reset during
    major rule changes, and auto-refurbish R&D facilities below `70%`
    condition.

------------------------------------------------------------------------

## 5. Race Weekend Simulation, Physics & Strategy

### 5.1 Practice Sessions (FP1--FP3) & Touch-Friendly Setup Puzzle

-   **Structured Practice Programmes & Per-Attempt Economics:** Before
    each stint, select tyre compound, fuel load, and programme
    (`Track Acclimatisation`, `Setup Calibration`, `Tyre Compound Data`,
    or `Long-Run Race Pace`). Running practice laps builds **Circuit
    Telemetry Knowledge** (improving fuel/wear predictions for current
    and future visits) while incurring modest operational/wear costs.
-   **Hybrid Setup System (Feedback Puzzle + Physical Trade-Offs):**
    -   Players adjust **5 Setup Sliders** (`Front Wing`, `Rear Wing`,
        `Anti-Roll Distribution`, `Tyre Camber`, `Toe-Out`) across
        limited practice runs.
    -   After each run, the driver provides plain-language feedback on
        entry, mid-corner, exit, braking, and straight-line balance,
        narrowing target bands (feedback clarity scales with **Race
        Engineer Affinity**).
    -   **Dual Effect:** Hitting the driver's optimal sweet spot
        maximizes **Setup Confidence** (part of the `+0` to `+15`
        Preparation Bonus), while slider positions also apply physical
        trade-offs (`±4 km/h` top speed from wing angles; `+5%`
        inner-shoulder tyre wear from aggressive camber) plus dedicated
        **Wet-Weather Setup** profiles. Casual or phone players can
        trigger **One-Click Auto-Setup** via their Race Engineer.

### 5.2 Qualifying (Q1--Q3), Sprint Weekends & Start Procedures

-   **Knockout Qualifying (`Q1` 18 min -\> `Q2` 15 min -\> `Q3` 12
    min):** Models track grip evolution, clean-air release windows
    (`0.2s–0.6s` dirty-air penalty in traffic), banker laps vs. final
    flyers, and a **Qualifying Risk Dial** (trading extra tenths against
    lock-up/track-limits error risk).
-   **Sprint Weekends (6/season):** `FP1` -\>
    `Sprint Qualifying (SQ1–SQ3)` -\>
    `Sprint Race (100 km, top 8 score 8–1 pts)` -\> `GP Qualifying` -\>
    `Grand Prix`.
-   **Formation Laps & Restart Procedures:** Full formation laps (where
    drivers warm tyre carcass temperatures), standing starts,
    safety-car-led rolling starts in heavy rain, and rule-accurate
    Safety Car / VSC / Red Flag restart protocols.

### 5.3 Deterministic `20 Hz` Race Physics Parameters

1.  **Tyre Compounds, Non-Linear Wear Cliff & Thermal Windows:**
    -   Dry slicks (`C1–C5` mapped per weekend to `Soft`, `Medium`,
        `Hard`) plus `Intermediate` and `Full Wet`.
    -   **Wear Cliff:** Gradual grip loss from `100%` to `35%`, followed
        by a steep exponential cliff below `30%` (`+1.5s to +3.0s/lap`
        loss and rising puncture/spin risk).
    -   **Thermal Window:** Exceeding optimal carcass temperatures
        (`>110°C` Soft, `>115°C` Medium, `>120°C` Hard) multiplies wear
        rate by `1.4x–2.2x`. Running Intermediates below `0.5 mm` water
        or Full Wets below `1.8 mm` water causes rapid thermal
        overheating and chunking.
2.  **Tyre Pace Modes (5 Tiers --- `0.95s/lap` Total Spread):**
    -   `Conserve`: `-0.45s/lap`, `0.72x` wear, `-6°C` target carcass
        temp.
    -   `Light`: `-0.22s/lap`, `0.86x` wear, `-3°C` target carcass temp.
    -   `Standard`: `0.00s/lap` baseline, `1.00x` wear, neutral temp.
    -   `Aggressive`: `+0.25s/lap`, `1.22x` wear, `+4°C` target carcass
        temp.
    -   `Attack`: `+0.50s/lap`, `1.50x` wear, `+9°C` target carcass
        temp.
3.  **Fuel Mass & Modes:**
    -   Adjustable starting fuel load (allowing 1--2 lap underfueling
        strategies) with a **`0.035 seconds per kg` mass penalty**
        (overfueling gives zero free power).
    -   `Conserve` (`-0.25s/lap`, `-0.15 kg/lap`), `Balanced`
        (baseline), `Push` (`+0.20s/lap`, `+0.18 kg/lap`, higher ICE
        heat).
4.  **ERS Battery (`4.0 MJ` Capacity):**
    -   Max `2.0 MJ/lap` harvest; max `4.0 MJ/lap` deployment. `Deploy`
        mode delivers `~100 kW` smoothly across `~40s` of full-throttle
        acceleration zones per lap (`+0.35s/lap`), while `Battle Assist`
        boosts output to `~120 kW` on straights to complete or defend an
        overtake.
5.  **Semi-Quadratic Dirty Air & Calibrated DRS:**
    -   Following within `1.5s` reduces downforce semi-quadratically
        (`-8%` at `1.0s`, `-18%` at `0.5s`, `-28%` at `0.2s`), scaled by
        the leader's rear wing angle and the follower's
        `Dirty Air Tolerance`. DRS (`<1.000s` at detection point after
        Lap 1) is calibrated by circuit straight length and an exposed
        **Overtake Probability tuning dial** to eliminate endless
        unbreakable DRS trains.
6.  **Mechanical Reliability, Pit Crew & Radio Deduplication:**
    -   Powertrains carry a non-zero Race-1 reliability curve scaled by
        supplier durability, operating temperatures, and kerb
        strikes---producing sensor derates, fluid leaks, or terminal
        blowups that trigger contextual Yellows, VSC, Safety Cars, or
        Red Flags.
    -   Pit stops range from `1.95s` (fresh elite crew) to `3.20s+`
        (fatigued/rookie crew); `>70%` crew fatigue raises wheel-gun
        error probability from `2%` to `18%+`.
    -   **Radio Engine:** Enforces a strict **15-lap cooldown** per
        voice line, assigns distinct voice profiles per person
        (including generated drivers/staff), and validates actual
        telemetry states before triggering driver complaints.

------------------------------------------------------------------------

## 6. Personnel, Mentality, Feeder Series & FIA Politics

### 6.1 Driver & Staff Attribute Model (Visible `1–5` Tiers + Underlying `1–100` Precision)

-   **Visible Tier + Decimal Clarity:** Ratings display as clear **`1–5`
    star/tier bands** (so every tier step produces a tangible,
    noticeable race effect) with the underlying **`1–100` precision
    score** inspectable in detail drawers.
-   **Driver Attributes:** `Cornering`, `Braking`, `Reactions`,
    `Control`, `Smoothness`, `Adaptability`, `Overtaking`, `Defending`,
    `Accuracy`, plus `Stamina/Energy` (long-run resistance),
    `Aggression` (`Low/Medium/High`), `Marketability` (`1–100`), and
    `Development Potential` (`1–100`).
-   **Key Staff Roles & Sub-Teams:**
    -   *4 Core Leadership Roles:* `Technical Chief`,
        `Head of Aerodynamics`, `Sporting Director`, `2x Race Engineers`
        (with `0–100%` **Driver Affinity** accelerating Setup Confidence
        gain).
    -   *3 Sub-Teams:* `Engineering`, `Scouting`, `Pit Crew`.
    -   *Optional/Delegable Extended Roles:*
        `Chief Mechanic / Operations Lead` (garage prep & reliability),
        `Commercial Director` (sponsor activation), and
        `Finance Director` (budgeting & Cost Cap forecasting).
-   **Sane Contract Negotiations:** Offers a **Quick Path** (transparent
    acceptable salary/term range) and an **Advanced Path** (bonuses,
    buyout clauses, number-one status promises, facility commitments)
    with explicit reasons for any rejection and realistic salary curves
    for generated talent.

### 6.2 Mandatory Career Ecosystem Rules

1.  **Capped, Self-Explaining Mentality System:** Morale (`Despondent`
    to `Enthusiastic`, tracked across Personal Situation, Team
    Performance, and Team Principal areas) caps its attribute modifier
    at **`±2.5` points maximum**, applies identically to AI teams,
    evaluates results relative to car rank, and attaches a
    **plain-language cause and suggested fix** to every mood shift.
2.  **One-Click Affiliate-to-Race-Seat Promotion:** Contracted Affiliate
    Drivers (up to 4--10 academy slots, competing in F2/F3 and mandatory
    rookie FP1 sessions) can be promoted directly into a Main Race Seat
    mid-season or between seasons via a single contract action.
3.  **Mandatory Feeder Series Champion Graduation:** Full background
    **F2 and F3** simulations enforce a hard rule barring the F2
    Champion from re-entering F2 (graduating to F1 or external series)
    and promoting the F3 Champion out of F3---eliminating multi-year
    junior grid stagnation.
4.  **Realistic Driver Aging & Rational FIA Voting:** Peak performance
    spans ages `24–33`, with gradual regression starting at `34–35`.
    Four times per season, AI Team Principals vote on sporting/technical
    rule proposals based on their current car rank and next-year
    research progress.
5.  **Event-Driven Paddock Media Layer:** Generates concise paddock
    news, transfer rumours, teammate rivalries, and Record Book entries
    strictly derived from actual simulation events.

------------------------------------------------------------------------

## 7. Finances, Cost Cap Governance & 15 HQ Facilities

### 7.1 Dual Financial Ledger Architecture

Players manage two distinct financial ledgers simultaneously: 1.
**Operating Cashflow Ledger:** Tracks bank balance, monthly board
stipends, monthly Constructors' prize money (`~$140M` for P1 down to
`~$60M` for P10/P11, including newly created teams), and **3-Pillar
Sponsorship Deals** (1 Main + up to 5 Secondary sponsors: Upfront Lump
Sum, 6-week Engagement Plans, and Race-Day Performance Bonuses) against
monthly wages, upkeep, and per-weekend operational expenses. 2. **FIA
Cost Cap Ledger (`$135M` Base Cap for 24 Races):** \* **Included in
Cap:** Car part design, wind tunnel/CFD operational fees, manufactured
parts **fitted to cars on race weekends**, race engineer & general staff
salaries, sub-team upkeep, and crash damage repairs. \* **Excluded from
Cap:** Top 2 Main Driver salaries, top 3 Executive salaries
(`Technical Chief`, `Head of Aero`, `Sporting Director`), standardized
`$15M` Powertrain supply lease, hospitality/marketing facilities, and
**unused spare parts sitting in the Warehouse**.

### 7.2 Tiered Cost Cap Sanctions & Board Jeopardy

-   **Live Cap Forecast & Pre-Approval Warnings:** Every R&D project,
    manufacturing order, or contract displays its exact Cost Cap impact
    and warns before exceeding the cap.
-   **Minor Breach (`<5%` over cap, up to `$6.75M`):** `1.5x` financial
    fine (paid outside cap) **PLUS** a `10%–15%` ATR Wind Tunnel & CFD
    cut for 12 months.
-   **Material Breach (`>=5%` over cap):** Immediate **WCC Points
    Deduction (`-25` to `-75` pts)** and **WDC Points Deduction (`-10`
    to `-25` pts)** in the current season, **PLUS** a `25%` ATR ban and
    `60-day` Aerodynamic Design Freeze next season.
-   **Insolvency & Board Ultimatums:** Running negative cashflow across
    two consecutive accounting periods or missing board objectives
    triggers a fair warning state (emergency sponsor restructuring,
    spending freeze, or contract release options) before **Board
    Dismissal / Game Over**.

### 7.3 15 Official HQ Facilities (3 Categories)

-   **Car Development (6):** `Design Centre` (project & engineer
    capacity; part performance), `Wind Tunnel` (aero efficiency per ATR
    hour), `CFD Simulator` (computational efficiency per ATR unit),
    `Test Centre` (part performance & reliability validation),
    `Suspension Simulator` (mechanical/tyre-wear part performance),
    `Factory` (manufacturing speed & concurrent project slots).
-   **Staff & Drivers (3):** `Race Simulator` (driver XP & preparation
    rate), `Team Hub` (staff development, mentality & attractiveness),
    `Scouting Department` (concurrent scouting slots & report accuracy).
-   **Operations & Revenue (6):** `Weather Centre` (live race radar
    forecast accuracy), `Board Room` (board confidence & patience),
    `Tour Centre` (marketability & weekly passive income),
    `Memorabilia Room` (marketability, attractiveness & mentality),
    `Helipad` (marketability & sponsor target payouts),
    `Hospitality Area` (sponsor attractiveness & commercial revenue).

------------------------------------------------------------------------

## 8. Technical Architecture, Data Schemas & Tuning Dials

### 8.1 Decoupled Simulation Core & Day-One Modding

-   **Presentation Layer:** Adaptive UI framework supporting **Unreal
    Engine 5.3+** or **Unity 6 HDRP** (with toggleable 3D broadcast view
    and lightweight 2D top-down tactical view for mobile devices).
-   **Headless Deterministic Core (`20 Hz`):** All race physics, tyre
    thermal/wear curves, AI decision trees, R&D math, and financial
    ledgers run in a decoupled C++ / C# library at a fixed `20 Hz`
    (`0.05s`) tick, guaranteeing deterministic replayability from
    identical save seeds across PC, tablet, and phone.
-   **Unencrypted SQLite / JSON Database (`/Data/`):** Exposes all
    teams, drivers, staff, circuits, regulations, Cost Cap rules, and
    `[TUNE]` balance dials for direct modding and custom season packs.

### 8.2 Exposed Balance & Sandbox Tuning Dials (`tuning_config.json`)

`tyre_wear_multiplier`, `tyre_thermal_sensitivity`,
`fuel_mass_penalty_sec_per_kg` (`0.035`), `ers_deploy_kw` (`100`),
`overtake_probability_scale`, `incident_chaos_multiplier`,
`ai_aggression_scale`, `expertise_growth_rate`,
`slider_diminishing_return_pct` (`0.25`), `atr_reset_months` (`6`),
`regulation_nerf_magnitude`, `cost_cap_limit_usd` (`135000000`),
`mentality_stat_cap` (`2.5`), and `contract_salary_curve_scale`.

### 8.3 Core Simulation Data Structures (JSON/Struct Reference)

``` json
{
  "DriverSchema": {
    "id": "string",
    "name": "string",
    "code": "string (3 chars)",
    "age": "int",
    "contract_type": "MAIN | AFFILIATE | FREE_AGENT",
    "team_id": "string | null",
    "salary_annual": "int",
    "attributes": {
      "cornering": "int (1-100)",
      "braking": "int (1-100)",
      "reactions": "int (1-100)",
      "control": "int (1-100)",
      "smoothness": "int (1-100)",
      "adaptability": "int (1-100)",
      "overtaking": "int (1-100)",
      "defending": "int (1-100)",
      "accuracy": "int (1-100)",
      "stamina": "int (1-100)"
    },
    "aggression": "LOW | MEDIUM | HIGH",
    "marketability": "int (1-100)",
    "development_potential": "int (1-100)",
    "mentality_score": "float (-100.0 to +100.0)",
    "mentality_stat_cap": "float (default 2.5)",
    "mentality_causes": ["string"]
  },
  "CarPartDesignSchema": {
    "part_id": "string",
    "part_type": "CHASSIS | FRONT_WING | REAR_WING | SIDEPODS | UNDERFLOOR | SUSPENSION",
    "iteration": "int",
    "open_expertise": "float (0.0-100.0)",
    "weight_kg": "float",
    "lifespan_races": "float",
    "projected_attributes": "map<AttributeEnum, float>",
    "actual_attributes": "map<AttributeEnum, float>",
    "correlation_revealed": "bool"
  },
  "LiveCarTelemetryTick": {
    "car_id": "string",
    "lap": "int",
    "spline_progress": "float (0.0-1.0)",
    "speed_kph": "float",
    "tyre_compound": "SOFT | MEDIUM | HARD | INTER | WET",
    "tyre_wear_pct": "float (0.0-100.0)",
    "tyre_surface_temp_c": "float",
    "tyre_carcass_temp_c": "float",
    "fuel_remaining_kg": "float",
    "ers_charge_pct": "float (0.0-100.0)",
    "drs_active": "bool",
    "dirty_air_downforce_loss_pct": "float",
    "pace_mode": "CONSERVE | LIGHT | STANDARD | AGGRESSIVE | ATTACK",
    "fuel_mode": "CONSERVE | BALANCED | PUSH",
    "ers_mode": "HARVEST | NEUTRAL | DEPLOY | TOP_UP",
    "pit_wall_ai_enabled": "bool"
  }
}
```

------------------------------------------------------------------------

## 9. Phased Build Order, Scope Tiers & Release-Gate Acceptance Criteria

### 9.1 Scope Priority Tiers (`P0` / `P1` / `P2`)

-   **P0 --- Core Ship Blockers:** Multi-season career, Existing Team +
    Create-a-Team, drivers/staff/contracts/academy, 6-part R&D + open
    Part Expertise + 6-month ATR resets + CFD correlation, `20 Hz` race
    physics (tyre thermal/wear curves, `0.035 s/kg` fuel, `4.0 MJ` ERS,
    semi-quadratic dirty air, mechanical failures, SC/VSC/Red Flag),
    dual Cashflow + Cost Cap ledgers with sporting penalties, 15 HQ
    facilities, adaptive touch/desktop HUD + extended timing tower + Pit
    Wall AI, toggleable 3D/2D race views, and deterministic save/load
    stability.
-   **P1 --- High-Value Differentiators:** Feeder-Tier Career Ladder
    (promotion/relegation), Custom Championship/Rules Editor, Formation
    Laps & Safety Car Rolling Starts, GPRO-style Testing Pipeline &
    Circuit Telemetry accumulation, Scenario/Challenge Mode, Paddock
    Media narrative layer, extended staff roles (`Chief Mechanic`,
    `Commercial Director`, `Finance Director`), and documented
    SQLite/JSON modding tools.
-   **P2 --- Post-Core Expansion:** Interactive 3D HQ walkthroughs,
    regional F4 feeder tiers, sponsor activation minigames, and press
    interview trees.

### 9.2 Priority-First Build Sequence (Simulation & Economy Before Visual Scale)

1.  **Phase 1 --- Headless `20 Hz` Race Simulation & Monte Carlo
    Validator (Weeks 1--6):** Prove deterministic lap times, tyre
    thermal/wear cliffs, `0.035 s/kg` fuel penalty, `4.0 MJ` ERS
    deployment, semi-quadratic dirty air, circuit-aware overtaking,
    mechanical failures, and AI parity across 1,000-race batch
    simulations.
2.  **Phase 2 --- Race Weekend Loop, Setup Puzzle & Adaptive
    Touch/Desktop HUD (Weeks 7--12):** Build Practice programmes, hybrid
    setup feedback puzzle + Auto-Setup, Qualifying risk dial, Formation
    Laps, `LEADER/INTERVAL/RELATIVE` timing tower, exact °C tyre
    telemetry, and Pit Wall AI.
3.  **Phase 3 --- Management Economy, Open R&D, Cost Cap & People
    Systems (Weeks 13--20):** Implement open Part Expertise, 6-month ATR
    resets, CFD correlation variance, concept philosophy risks, dual
    Cashflow + Cost Cap ledgers with sporting penalties, 15 HQ
    facilities, self-explaining Mentality (`±2.5` cap), streamlined
    contracts, and mandatory F2/F3 champion graduation.
4.  **Phase 4 --- Feeder-Tier Career Ladder, Create-a-Team & Sandbox
    Tools (Weeks 21--26):** Add multi-tier promotion/relegation
    progression, Create-a-Team livery/origin editor, Scenario Mode,
    Paddock Media feed, and unencrypted SQLite/JSON modding tools.
5.  **Phase 5 --- Broadcast 3D/2D Presentation, TV Director & Contextual
    Audio (Weeks 27--32):** Integrate 24 circuits, dynamic wet/dry
    racing lines, 5 onboard/broadcast cameras + 2D top-down view,
    action-scoring TV Director + PiP replays, and 15-lap-cooldown voice
    radio.
6.  **Phase 6 --- Multi-Season Soak Tests & Release-Gate Certification
    (Weeks 33--36):** Run 10-season automated career soak tests, mobile
    tablet/phone touch usability checks, and adversarial exploit sweeps.

### 9.3 Mandatory "Done When" Release-Gate Acceptance Criteria

-   **Race Credibility Gate:** Zero position teleportation or
    implausible multi-corner side-by-side clipping; overtake rates
    differ realistically between high-downforce street circuits and
    power tracks; all 5 tyre compounds have viable windows; overfueling
    gives zero free pace; Safety Car, VSC, Red Flag, and DNF rates match
    historical distributions over 1,000 simulated races.
-   **Economy & R&D Anti-Exploit Gate:** Pre-approval cash and Cost Cap
    forecasts match actual ledger deductions; unused warehouse spares
    are excluded from the Cost Cap; breaches enforce exact tiered fines,
    ATR cuts, points deductions, and aero freezes; automated strategy
    sweeps confirm no single R&D slider profile or pace/fuel exploit
    dominates across circuits.
-   **People, UI & Stability Gate:** Every mentality change displays a
    plain-language cause and fix and never exceeds `±2.5` points; F2/F3
    champions graduate automatically; identical non-critical radio clips
    never repeat within 15 laps; confirmation dialogs warn before any
    grid-drop or Cost Cap trap; 10-season automated soak tests complete
    with zero save corruption or soft-locks across PC, tablet, and phone
    layouts.

------------------------------------------------------------------------

## 10. Complete Reference & Source Bibliography

1.  **The Race --- "Doomed from the start or missed potential? F1
    Manager's demise"** (27 Nov 2024):
    https://www.the-race.com/gaming/doomed-from-the-start-or-missed-potential-f1-managers-demise/
2.  **Frontier Official --- *F1 Manager 2024* Features Overview & Deep
    Dives**: https://www.f1manager.com/2024/news/features-overview
3.  **Frontier Official --- *F1 Manager 2024* Beginner's Guide**:
    https://www.f1manager.com/2024/news/beginners-guide-f1r-manager-24
4.  **Frontier Official --- *F1 Manager 2024* Car Development & Research
    Guide**:
    https://www.f1manager.com/2024/news/car-development-research-guide
5.  **Frontier Official --- *F1 Manager 2024* How to Create a Team**:
    https://www.f1manager.com/2024/news/how-create-team
6.  **Frontier Official --- *F1 Manager 2024* Managing Mentality**:
    https://www.f1manager.com/features/new/managing-mentality
7.  **Frontier Official --- *F1 Manager 2024* Season Customisation Deep
    Dive**:
    https://www.f1manager.com/2024/news/season-customisation-feature-deep-dive
8.  **Frontier Official --- *F1 Manager 2024* Improving Marketability**:
    https://www.f1manager.com/2024/news/improving-marketability-f1r-manager-2024
9.  **Frontier / Steam Community --- *F1 Manager 2024* Update 1.11
    Notes**:
    https://steamcommunity.com/app/2591280/discussions/0/591764228809967540/
10. **Steam Community --- *F1 Manager 2024* Design and Research
    Mechanics Guide**:
    https://steamcommunity.com/sharedfiles/filedetails/?id=3295235386
11. **OverTake.gg --- *Extended UI* Mod**:
    https://www.overtake.gg/downloads/extended-ui.70901/
12. **OverTake.gg --- *Realistic Racing* Mod**:
    https://www.overtake.gg/downloads/realistic-racing.76578/
13. **OverTake.gg --- *Formation Lap & Safety Car Start* Mod**:
    https://www.overtake.gg/downloads/formation-lap-safety-car-start-mod.87455/
14. **OverTake.gg --- *F1M24 Real Sponsor Logos* Mod**:
    https://www.overtake.gg/downloads/f1m24-real-sponsor-logos.70884/
15. **OverTake.gg --- *F1 Manager Engineer* Development & Setup
    Assistant**:
    https://www.overtake.gg/downloads/f1-manager-engineer-in-game-development-and-setup-assistant-ue4ss.87653/
16. **OverTake.gg --- *Paddock Wire* Media Mod**:
    https://www.overtake.gg/downloads/paddock-wire.89140/
17. **OverTake.gg --- *Realistic Transfers Lite* Mod**:
    https://www.overtake.gg/downloads/realistic-transfers-lite-by-lurz.88767/
18. **SimRacingSetup --- *F1 Manager 2024* Setup Visual Guide**:
    https://simracingsetup.com/f1-manager/f1-manager-2024-setup-guide/
19. **GPRO Documentation --- Rules, Practice & Testing Pipeline Wiki**:
    https://www.gpro.net/gb/GPRORules.asp \|
    https://wiki.gpro.net/index.php/Testing \|
    https://wiki.gpro.net/index.php?title=Practice
20. **Critic Reviews & Industry Benchmarks**: *PC Gamer*
    (https://www.pcgamer.com/f1-manager-2023-review/), *TechRadar*
    (https://www.techradar.com/gaming/f1-manager-24-review), *IGN
    Nordic*
    (https://nordic.ign.com/f1-manager-2024/85174/review/f1-manager-2024-review),
    *Tweakers*
    (https://tweakers.net/reviews/12318/f1-manager-2024-winnen-met-je-eigen-f1-team.html),
    *Motorsport.com*
    (https://www.motorsport.com/gaming/news/f1-manager-2023-review-/10500662/),
    *Top Gear*
    (https://www.topgear.com/car-news/gaming/f1-manager-2023-review-unrealistic-right-places),
    *RaceFans*
    (https://www.racefans.net/2023/07/27/f1-manager-23-reviewed-a-successful-upgrade-package/),
    *Jump Dash Roll*
    (https://www.jumpdashroll.com/article/f1-manager-2024-review),
    *Game8* (https://game8.co/articles/reviews/f1-manager-2024-review),
    *Traxion* (https://traxion.gg/f1-manager-2024-tips-and-tricks/), and
    *PocketGamer.biz*
    (https://www.pocketgamer.biz/interview/74368/how-f1-manager-achieved-350000-daily-active-users/).

------------------------------------------------------------------------

# 11. Completeness Reconciliation & Additional Design Requirements (Version 5.1)

*This section reconciles the Master against the earlier Racing Manager
Game --- Design Brief. It does not replace the core specification. Where
a requirement below conflicts with an earlier section, the resolution in
§11.5 takes precedence until the owner records a different decision.*

## 11.1 What the Master already covers

The Master already contains the central design pillars from the Design
Brief, with greater depth in several areas:

-   Two-car, two-driver team-principal career; multi-season progression;
    fictional world and editable data.
-   F1 Manager-style weekend structure, practice setup, qualifying,
    sprint events and live race control.
-   Six developed car parts, supplier powertrain components, expertise,
    design/research, ATR, regulation shocks and part variants.
-   Drivers, race engineers, leadership, affiliates, contracts,
    mentality, poaching and feeder-series progression.
-   Operating cashflow, Cost Cap ledger, sponsors, board pressure and
    facilities.
-   Extended race timing, telemetry, Pit Wall AI, 2D/3D presentation and
    broadcast direction.
-   GPRO-inspired setup feedback, testing, telemetry accumulation and
    part-wear economics.
-   Community-mod lessons: editable databases, season packs,
    sponsor/livery customisation, extended timing, realism,
    formation/restart procedures and delegation.
-   Technical schemas, tuning dials, phased build order and release-gate
    tests.

Do not duplicate these systems in separate documents. Maintain one
canonical requirement for each system and link to it from other
sections.

## 11.2 Baseline parity details to preserve explicitly

The following details from the Design Brief should remain visible as
reference-baseline facts, rather than being lost inside the proposed
redesign. These are reference descriptions, not instructions to copy
proprietary assets or hidden formulas.

### A. Weekend and session structure

-   A standard weekend uses three practice sessions, knockout qualifying
    and a Grand Prix.
-   The reference qualifying format uses Q1, Q2 and Q3, with five
    drivers eliminated in each of the first two segments in a 20-car
    field.
-   Sprint weekends compress the practice schedule and add
    sprint-specific qualifying and a sprint race. The exact format must
    be data-driven by season and ruleset rather than hard-coded.
-   Parc fermé locks most setup changes after the relevant qualifying
    point; permitted changes and penalties must be ruleset-driven.
-   The game must support live control and staff-led simulation for
    practice, qualifying and the race. Simulated sessions must use the
    same underlying simulation rules as live sessions.

**Design requirement:** The player must be able to see the weekend
timetable, remaining session time, tyre allocation, parc fermé state,
available powertrain parts, grid penalties and any decisions that become
irreversible before confirming them.

### B. Practice and setup

Preserve the distinction between the two inspirations:

-   F1 Manager-style practice uses runs, setup sliders, driver feedback
    and setup confidence. Track acclimatisation, car-part knowledge and
    tyre knowledge contribute to race preparation.
-   GPRO-style practice uses a limited number of setup attempts, driver
    feedback that hints at the direction of adjustment, and a cost for
    each attempt. Its six setup variables and eight-lap practice model
    are a separate reference, not automatically the final game rules.

**Design requirement:** The player must understand what each practice
programme teaches, what it costs, what it wears, and how its result
affects qualifying or race preparation. Engineer skill and
driver/engineer affinity should improve the usefulness of feedback, not
reveal a magical perfect setup instantly. Auto-Setup must be optional
and must disclose the expected confidence or performance trade-off.

### C. Race management

The core player control set must remain coherent across both cars:

-   Tyre pace: five levels from Conserve through Attack.
-   Fuel: Conserve, Balanced and Push.
-   ERS: Harvest, Neutral, Deploy and Top-Up, with an optional
    battle-assist behaviour.
-   Pit call: choose the stop timing, tyre compound and any permitted
    repair or setup action.
-   Driver instructions: defend, overtake, hold position, avoid teammate
    fighting and other situational orders.

The player should be able to issue an order to one car without
accidentally changing the other. The UI must make it clear when a
command is per-car, team-wide, temporary or persistent.

### D. Car development baseline

Keep the explicit distinction between: - **Design:** improves the
current-season car. - **Research:** prepares the next-season car and
offsets regulation changes. - **Manufacturing:** turns a completed
design into physical parts that can be fitted to a car. - **Part
inventory:** tracks each physical component, its condition, usage and
availability.

The player should be able to compare a proposed part against the
currently fitted part and all stored variants, including expected
circuit strengths, weaknesses, delivery date, Cost Cap impact and
reliability/lifespan implications.

### E. People and contracts

The Master covers the main personnel system. Retain the Design Brief's
emphasis that: - Driver attributes must affect observable on-track
behaviour, not merely a rating number. - Driver/engineer affinity must
affect feedback and working relationship. - Contracts need a quick,
understandable negotiation path as well as an optional advanced path. -
Rejection reasons, salary expectations, buyout clauses, contract length
and role promises must be understandable. - Generated personnel must
receive complete presentation data: portrait or approved visual,
biography, personality, nationality/fictional identity, attributes and
appropriate radio/communications coverage.

## 11.3 Additional requirements worth adding to the Master

### A. Career records and season history

Add a permanent Career Record Book accessible from the main navigation.
It should retain: - Drivers' career starts, wins, podiums, poles,
fastest laps, titles and team history. - Constructors' standings and
points for every completed season. - Team performance history, best
results, development progress and board outcomes. - Regulation changes,
major rule votes, cost-cap rulings and sporting penalties. - Notable
race events: wins from low grid positions, safety-car strategy wins,
weather-affected races, major reliability failures and
championship-deciding events. - Feeder-series champions, graduates,
promotions and driver progression.

Records must be generated from the simulation's actual event data. Do
not write narrative history that contradicts the results database.

### B. Race replay and post-race analysis

Add a post-race analysis suite: - Replay the full race or selected key
incidents using the same race seed and event log. - Compare both team
cars against each other and against selected rivals. - Show lap-time
progression, stint pace, tyre degradation, tyre temperatures, fuel
delta, ERS deployment, pit-loss time and traffic effects. - Explain
position changes and strategy outcomes with a lap-by-lap event
timeline. - Separate driver performance from car performance, strategy,
pit execution, damage and luck. - Allow the player to save notable race
replays or add them to the Career Record Book.

A replay must be reproducible from the saved race state and event log.
If a replay is approximate rather than deterministic, label it clearly.

### C. Race weekend preparation and tyre allocation

Create one pre-weekend preparation screen per car that consolidates: -
Available tyre sets by compound and condition. - Used versus fresh sets
and the sessions in which each set was used. - Powertrain component
pool, condition and expected remaining life. - Fitted aero parts and
their condition. - Starting fuel, setup profile and expected weather. -
Parc fermé restrictions and any likely grid penalties.

The player must receive a warning before using a tyre or component in a
way that removes a strategically important option later in the weekend.
Exact tyre allocation rules must be editable by championship ruleset.

### D. Save, recovery and career continuity

Treat save integrity as a first-class product requirement: - Autosave at
safe transition points, including before and after each session and
before major career decisions. - Manual save slots and clear save
timestamps. - Recovery from interrupted sessions without duplicating
prize money, wages, penalties, race results or completed projects. - A
save must preserve the random seed, race event log, current simulation
state, contracts, inventories, finances, regulations and pending
decisions. - Version the save format and provide a migration or clear
incompatibility message when a new game version changes it. - Never
silently overwrite the only valid save.

### E. Onboarding and optional depth

Add a first-career onboarding path that teaches the player through real
decisions: - A short explanation of the team dashboard and Continue
flow. - A guided first car-development decision. - A guided
practice/setup run. - A guided qualifying plan. - A guided race strategy
and pit call. - A Cost Cap and cashflow explanation before the first
major spending decision.

Every tutorial must be skippable and replayable from a help/academy
area. Advanced information should be available on demand without forcing
every player through dense spreadsheets.

### F. Accessibility, readability and interaction safeguards

The Master already defines touch targets, scalable UI and colour-blind
presets. Add these explicit checks: - Every critical status uses both
colour and a text/icon label; colour alone must never communicate a
penalty, flag or failure. - Text scaling must not hide critical controls
or truncate important numbers. - Confirmations must distinguish
reversible actions from irreversible actions. - Provide undo where safe;
otherwise show a clear pre-action summary. - Pause and simulation-speed
controls must remain reachable during live races. - Provide
reduced-motion mode, subtitle/transcript access for radio, adjustable
audio levels and an option to disable non-essential camera movement. -
On phone, the player must be able to inspect both cars' critical state
without losing the race view or issuing an accidental order.

### G. Notifications and inbox quality

The inbox should be useful, not a stream of generic noise: - Every
message is tagged by urgency, deadline, category and affected system. -
Critical messages can pause auto-advance; informational messages do
not. - Duplicate or stale notifications are consolidated. - Each
actionable message links directly to the relevant screen and highlights
the affected control. - The player can filter, archive and search
messages. - Auto-resolve behaviour is visible before a deadline passes.

### H. Modding and data-pack documentation

The Master commits to editable SQLite/JSON data. Add a supported
data-pack contract: - Publish a documented schema, required fields,
valid ranges, identifiers and examples. - Validate a pack before loading
it and report errors by file, record and field. - Support safe overrides
and clear conflict resolution when two packs modify the same record. -
Keep gameplay data separate from presentation assets and save data. -
Provide a version field and migration notes for every schema update. -
Make it possible to install, enable, disable and reorder data packs
without corrupting an existing career. - Clearly distinguish
player-created real-world data from officially licensed content. The
base game remains fictional unless appropriate licences are secured.

## 11.4 Research and evidence discipline

The Master is detailed, but some values are design proposals rather than
verified F1 Manager formulas or current FIA rules. To prevent a
developer from treating assumptions as facts, apply these labels
consistently throughout the document:

-   **\[F1M BASELINE\]** --- observed or documented behaviour in F1
    Manager 2022--2024.
-   **\[GPRO BASELINE\]** --- documented GPRO mechanic.
-   **\[MOD EVIDENCE\]** --- feature or change demonstrated by a
    community mod; popularity claims require a dated source.
-   **\[PLAYER REPORT\]** --- anecdotal player report; may be
    version-specific, patched or disputed.
-   **\[OUR DESIGN\]** --- intentional design choice for this game.
-   **\[TUNE\]** --- provisional number to be tuned through simulation
    and playtests.
-   **\[VERIFY\]** --- requires confirmation from an authoritative rules
    source, a current reference-game build, or a controlled test.

Apply the labels at the point of use, not only in the introduction. For
every numerical value, record whether it is: 1. a verified
reference-game value; 2. a real-world sporting rule; 3. a proposed
starting value; or 4. an example used to communicate intent.

Do not describe a proposed value as an official FIA rule. Do not assume
a real-world regulation remains unchanged across seasons. Sporting,
technical, financial and tyre rules must be loaded from a dated ruleset.

### Required verification before production

-   Confirm exact F1 Manager 2024 session durations, qualifying rules,
    sprint formats, tyre allocation, parc fermé restrictions, powertrain
    limits and penalty behaviour against the intended reference version.
-   Confirm the current and historical Cost Cap definitions from the
    relevant FIA regulations, including exclusions, adjustments,
    reporting periods and sanctions. The in-game F1 Manager Cost Cap
    implementation and real FIA rules are not interchangeable.
-   Verify ATR allocation periods and reset dates against the relevant
    season's sporting/technical regulations. Keep the system
    configurable by season.
-   Verify whether each cited mod is compatible with the referenced game
    version and whether its stated feature is actually implemented.
-   Date-stamp mod download counts and review evidence. Do not present
    old download totals as current popularity.
-   Capture reference screenshots/video for each target F1 Manager
    screen and create a visual comparison checklist before UI
    production.

## 11.5 Resolve contradictions and freeze product decisions

The two documents contain a few scope and design tensions. These must be
resolved once and recorded in a decision log; developers must not
independently choose whichever paragraph they notice first.

  -----------------------------------------------------------------------
  Topic                   Conflicting or unclear  Required resolution
                          statements              
  ----------------------- ----------------------- -----------------------
  First release scope     Earlier brief proposes  Use the phased plan in
                          a small V1 and          §9 as the delivery
                          postpones mentality,    authority. Define a
                          facilities, feeder      genuinely playable
                          tiers and custom team   vertical slice before
                          features. Master P0     promising all P0
                          includes a much larger  systems in the first
                          complete game.          public release.

  Create-a-Team           Some earlier scope      Owner decision: include
                          notes defer it; the     it in the first full
                          Master places it in P0. career release, but do
                                                  not let the livery
                                                  editor block the
                                                  simulation prototype.

  Feeder series           Earlier brief places it Keep it P1 unless the
                          in a later version;     owner explicitly makes
                          Master classifies it    junior-team promotion
                          P1.                     the core career
                                                  fantasy. Affiliate
                                                  development and
                                                  champion graduation
                                                  rules can still be
                                                  designed early.

  3D presentation         Master requires 3D and  2D tactical view is the
                          2D, but the build plan  minimum playable
                          correctly puts          presentation. 3D
                          simulation before       broadcast presentation
                          broadcast visuals.      is a staged production
                                                  layer; it must not
                                                  delay proving the race
                                                  model.

  24 circuits             Master describes 24     Launch with a smaller,
                          circuits while earlier  high-quality set if
                          brief suggests 12--15   necessary; build
                          for V1.                 circuit data so more
                                                  circuits can be added
                                                  without changing
                                                  simulation code.

  Race simulation         Master specifies a      Treat 20 Hz as \[OUR
  frequency               deterministic 20 Hz     DESIGN\]/\[TUNE\].
                          core. This is a         Validate it against
                          proposed architecture,  lap-time stability,
                          not a proven            overtaking, pit timing,
                          requirement for         replay determinism and
                          believable racing.      performance before
                                                  locking it.

  Sprint count and format Master gives six sprint Load sprint count,
                          weekends and a specific session sequence,
                          sequence. These vary by points and qualifying
                          season and              rules from the selected
                          championship.           championship ruleset.

  Cost Cap figures and    Master supplies a       Treat all amounts and
  sanctions               \$135M cap and detailed sanctions as \[TUNE\]
                          points/ATR penalties.   until checked against a
                          These can be            dated ruleset. Provide
                          season-specific and are a ruleset editor and a
                          not universally valid.  transparent audit
                                                  ledger.

  Component and spare     The documents           Implement a
  treatment               distinguish fitted      configurable accounting
                          parts from unused       table; do not hard-code
                          warehouse spares, while the exclusion without
                          exact cap treatment     legal/rules
                          depends on the chosen   verification.
                          ruleset.                

  Staff roles and         Some descriptions use   Use the detailed
  facility effects        broad roles/buildings   role/facility catalogue
                          while others list exact in §§6--7 as the
                          official categories.    proposed design, but
                                                  keep effects
                                                  configurable and avoid
                                                  implying every effect
                                                  is a verified F1
                                                  Manager formula.

  Career length           The Master allows       Define retirement,
                          multi-decade careers;   staff/driver
                          other sections imply    generation, world
                          finite or short         evolution, save
                          progression.            performance and record
                                                  retention before
                                                  claiming multi-decade
                                                  support.
  -----------------------------------------------------------------------

### Decision log (must be completed by the owner)

Before the team estimates the full production schedule, record explicit
decisions for: 1. Target platform and engine; whether PC is a
first-class release or a later port. 2. First playable release scope and
which features are explicitly deferred. 3. Whether Create-a-Team ships
in the first full release. 4. Whether feeder-tier team ownership is a
core mode or an expansion. 5. The minimum race presentation: 2D only, 2D
plus limited 3D, or full broadcast 3D. 6. Target race length, simulation
speed options and expected time per weekend. 7. Whether championships
use one fixed fictional ruleset or multiple historical/custom rulesets.
8. How much of the game is live-managed versus delegated. 9. Whether the
game supports player-created real-data packs at launch or only after
schema validation tools exist. 10. Commercial model and post-launch
content policy. The no-pay-to-win/offline-first promise remains
non-negotiable unless the owner explicitly revises the product
definition.

## 11.6 Expanded release acceptance tests

Add the following to §9.3:

-   **Weekend parity:** A live-managed weekend and a fully delegated
    weekend using the same save seed must obey the same rules and
    produce explainable differences only where player decisions or staff
    quality differ.
-   **Tyre inventory:** No session can consume an unavailable tyre set;
    the player can inspect all remaining sets and their usage history
    before committing.
-   **Parc fermé:** Illegal setup changes are blocked or produce a
    precise, ruleset-derived penalty warning before confirmation.
-   **Race explanation:** Every overtake, position loss, pit-window
    swing, tyre cliff, mechanical failure and retirement can be
    explained from the event log.
-   **Post-race analysis:** The lap chart, stint comparison, pit-loss
    calculation and driver comparison reconcile with the official
    classification and race event log.
-   **Career records:** Every completed season updates driver, team and
    championship records without duplicate or missing events.
-   **Save integrity:** Forced interruption during a session transition
    or financial transaction cannot duplicate or erase race results,
    prize money, wages, penalties or completed projects.
-   **Data-pack validation:** Invalid or incompatible data packs are
    rejected with actionable error messages and cannot corrupt the
    active save.
-   **Accessibility:** Critical information remains understandable with
    colour-blind presets, reduced motion and increased text scaling.
-   **No hidden rules:** Every irreversible action shows its sporting,
    financial, inventory and career consequences before the player
    confirms it.

## 11.7 Final recommendation

The Master should remain the canonical document. The earlier Design
Brief should be archived as research history, not maintained as a second
competing specification. This v5.1 reconciliation adds the useful
missing context, preserves baseline-versus-change distinctions,
introduces evidence labels, adds career/replay/save/onboarding
requirements, and resolves scope conflicts.

The specification is ready for **design review and estimation**, not an
unconditional promise that every feature can ship in one release. The
team should first produce a playable vertical slice proving the race
simulation, two-car control, practice/setup, qualifying, pit strategy
and post-race explanation. Only after that slice passes the release
gates should the team commit to the full career, economy, 3D
presentation and content scope.
