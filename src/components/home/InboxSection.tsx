import React from 'react';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { GameScreen, InboxChoice, InboxMessage } from '../../types';

interface InboxSectionProps {
  messages: InboxMessage[];
  unresolvedCount: number;
  canAccessF1RnD: boolean;
  canAccessFacilitiesOps: boolean;
  onResolveInboxChoice: (messageId: string, choice: InboxChoice) => void;
  onNavigate: (screen: GameScreen) => void;
}

export const InboxSection: React.FC<InboxSectionProps> = ({
  messages,
  unresolvedCount,
  canAccessF1RnD,
  canAccessFacilitiesOps,
  onResolveInboxChoice,
  onNavigate,
}) => (
  <section className="lg:col-span-7 border border-[#232B3A] bg-[#141923]">
    <div className="flex items-center justify-between border-b border-[#232B3A] px-5 py-3.5">
      <div className="flex items-center gap-2.5">
        <Mail className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold">Principal Inbox</h2>
      </div>
      <span className="text-xs text-[#8E9BAE] font-mono-tabular">{unresolvedCount} Actionable</span>
    </div>

    <div className="divide-y divide-[#232B3A]">
      {messages.map((msg) => (
        <div key={msg.id} className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-[#8E9BAE]">
                {msg.sender} · {msg.role} · Day {msg.day} ·{' '}
                <span className={msg.urgency === 'CRITICAL' ? 'text-[#FFB800] font-semibold' : 'text-[#8E9BAE]'}>
                  {msg.urgency}
                </span>
              </div>
              <h3 className="mt-1 text-base font-semibold text-[#F4F6F9]">{msg.subject}</h3>
            </div>
            {msg.targetScreen &&
              !(msg.targetScreen === 'CARS' && !canAccessF1RnD && msg.category !== 'ENGINEERING') &&
              !(msg.targetScreen === 'FACILITIES' && !canAccessFacilitiesOps) && (
                <button
                  type="button"
                  onClick={() => onNavigate(msg.targetScreen!)}
                  className="text-xs text-[#00E5FF] hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <span>Open Screen</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
          </div>

          <p className="text-sm leading-relaxed text-[#CBD5E1]">{msg.body}</p>

          {msg.choices && !msg.resolved && (
            <div className="space-y-2 pt-1">
              {msg.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onResolveInboxChoice(msg.id, ch)}
                  className="w-full min-h-[44px] border border-[#232B3A] bg-[#0B0E14] px-4 py-2.5 text-left hover:border-[#00E5FF] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <span className="text-sm font-medium text-[#F4F6F9]">{ch.label}</span>
                  <span className="text-xs font-mono-tabular text-[#8E9BAE]">{ch.consequenceSummary}</span>
                </button>
              ))}
            </div>
          )}

          {msg.resolved && (
            <div className="flex items-center gap-2 text-xs text-[#00D26A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Resolved{msg.chosenOptionLabel ? `: ${msg.chosenOptionLabel}` : ''}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  </section>
);
