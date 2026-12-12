import { InboxMessage, Team } from '../../types';

export function buildInitialInboxMessages(
  activeSeries: 'GP2' | 'GP1',
  playerTeam: Team
): InboxMessage[] {
  if (activeSeries === 'GP2') {
    return [
      {
        id: 'msg_welcome_f2_stage1',
        day: 1,
        sender: 'Board of Directors',
        role: 'Team Owner',
        subject: `F2 Road to Formula 1: ${playerTeam.name}`,
        body: 'Welcome to the Formula 2 paddock! You are starting with a streamlined spec Dallara operation so you can focus on drivers, Friday setup confidence, and race-day strategy first. HQ Operations open at Round 3, and late-season F1 Transition R&D unlocks at Round 6!',
        category: 'GOVERNANCE',
        urgency: 'NORMAL',
        resolved: false,
        targetScreen: 'RACE_WEEKEND',
        choices: [
          {
            id: 'ch_f2_sim_prep',
            label: 'Fund Simulator Calibration for Opening Round (-$320k Cash)',
            consequenceSummary: '-$320k Cash · +4 Board Confidence · +8 Driver Mentality',
            cashDeltaUsd: -320_000,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 4,
            mentalityDelta: 8,
          },
          {
            id: 'ch_f2_save_cash',
            label: 'Bank Reserve Cash for Late-Season F1 Transition',
            consequenceSummary: '$0 Spend · Preserves full cash toward F1 Prep Window',
            cashDeltaUsd: 0,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 1,
            mentalityDelta: 0,
          },
        ],
      },
      {
        id: 'msg_f2_sponsor_brief',
        day: 3,
        sender: 'Commercial Office',
        role: 'Sponsorship Lead',
        subject: 'F2 Paddock Partner Showcase',
        body: `${playerTeam.sponsors[0]?.name || 'Title Partner'} offered a paddock hospitality tour for your two F2 prospects ahead of Sakhir.`,
        category: 'FINANCE',
        urgency: 'NORMAL',
        resolved: false,
        targetScreen: 'FINANCES',
        choices: [
          {
            id: 'ch_host_f2_vip',
            label: 'Host Partner Garage Briefing (+$240k Net Cash)',
            consequenceSummary: '+$240k Cash · +2 Board Confidence',
            cashDeltaUsd: 240_000,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 2,
            mentalityDelta: 3,
          },
          {
            id: 'ch_f2_track_focus',
            label: 'Keep Drivers Focused on Track Walk',
            consequenceSummary: '$0 Cash · +5 Driver Mentality',
            cashDeltaUsd: 0,
            costCapDeltaUsd: 0,
            boardConfidenceDelta: 0,
            mentalityDelta: 5,
          },
        ],
      },
    ];
  }

  return [
    {
      id: 'msg_welcome_brief',
      day: 1,
      sender: 'Board of Directors',
      role: 'Executive Chair',
      subject: `Season Mandate: ${playerTeam.name}`,
      body: `Welcome to the pit wall. Our season objective is "${playerTeam.boardObjective}". Every engineering project, contract, and race call now feeds both our Operating Cashflow and our $135.0M Cost Cap ledger. Unused spare parts in the Warehouse remain excluded until fitted to a car.`,
      category: 'URGENT',
      urgency: 'CRITICAL',
      resolved: false,
      targetScreen: 'CARS',
      choices: [
        {
          id: 'ch_aero_push',
          label: 'Approve Early Front-Wing Aero Sprint (+$1.2M Cost Cap)',
          consequenceSummary: '-$1.2M Cash · +$1.2M Cost Cap · +4 Board Confidence',
          cashDeltaUsd: -1_200_000,
          costCapDeltaUsd: 1_200_000,
          boardConfidenceDelta: 4,
          mentalityDelta: 6,
        },
        {
          id: 'ch_conservative',
          label: 'Hold Cost Cap Reserve for Mid-Season Upgrades',
          consequenceSummary: '$0 Spend · Preserves 100% ATR & Cap flexibility',
          cashDeltaUsd: 0,
          costCapDeltaUsd: 0,
          boardConfidenceDelta: 1,
          mentalityDelta: 0,
        },
      ],
    },
    {
      id: 'msg_sponsor_activation',
      day: 3,
      sender: 'Commercial Office',
      role: 'Sponsorship Lead',
      subject: 'Title Sponsor Pre-Season Telemetry Showcase',
      body: `${playerTeam.sponsors[0]?.name || 'Title Sponsor'} requested a pre-season garage telemetry briefing with both race drivers.`,
      category: 'FINANCE',
      urgency: 'NORMAL',
      resolved: false,
      targetScreen: 'FINANCES',
      choices: [
        {
          id: 'ch_host_vip',
          label: 'Host Full Garage Walkthrough (-$180k Cash, +$650k Bonus)',
          consequenceSummary: '+$470k Net Cash (Excluded from Cost Cap) · +3 Board Confidence',
          cashDeltaUsd: 470_000,
          costCapDeltaUsd: 0,
          boardConfidenceDelta: 3,
          mentalityDelta: 3,
        },
        {
          id: 'ch_decline_vip',
          label: 'Keep Drivers in Simulator Prep',
          consequenceSummary: '$0 Cash · +4 Driver Preparation Focus',
          cashDeltaUsd: 0,
          costCapDeltaUsd: 0,
          boardConfidenceDelta: -1,
          mentalityDelta: 4,
        },
      ],
    },
  ];
}
