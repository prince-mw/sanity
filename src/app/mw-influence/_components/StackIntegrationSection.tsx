'use client';

import React from 'react';
import { Network, Cpu, Layers } from 'lucide-react';
import { usePageTr } from '@/i18n/usePageTr';

export const StackIntegrationSection: React.FC = () => {
  const { tr } = usePageTr();
  return (
    <section id="stack-integrations" className="py-14 sm:py-16 lg:py-20 bg-[#fbf8ff] text-[#1b1b20] border-b border-[#e3e1e8]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">

        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#14235d] mb-4">
            {tr('Built to Work With Your Existing Stack')}
          </h2>
          <p className="text-base sm:text-lg text-gray-600">
            {tr('MW Influence integrates seamlessly with your SSPs, DSPs, CMS, and CRM.')}
          </p>
        </div>

        <div className="max-w-5xl mx-auto bg-[#faf9fe] rounded-3xl p-6 sm:p-10 border border-[#e3e1e8] shadow-lg relative overflow-hidden">

          <div className="absolute inset-0 bg-[linear-gradient(to_right,#e3e1e815_1px,transparent_1px),linear-gradient(to_bottom,#e3e1e815_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8 relative z-10">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
              <Network className="w-4 h-4 text-[#22d3ee]" />
              <span>{tr('Unified OOH Orchestration Protocol')}</span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {tr('Bi-directional Sync Active')}
            </span>
          </div>

          <div className="relative py-6 sm:py-8 z-10">

            <div className="flex flex-wrap justify-center gap-3 sm:gap-16 mb-6 sm:mb-10">
              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>CMS</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Screens')}</span>
              </div>

              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>SSP</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Yield')}</span>
              </div>

              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>DSP</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Bidding')}</span>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-between max-w-2xl mx-auto gap-3 sm:gap-4 my-4">

              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>CRM</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Direct')}</span>
              </div>

              <div className="relative group order-first w-full flex justify-center mb-3 sm:order-none sm:w-auto sm:mb-0">
                <div className="absolute -inset-2 bg-gradient-to-r from-[#22d3ee] via-[#182b6e] to-[#34d399] rounded-2xl blur-md opacity-75 group-hover:opacity-100 transition duration-500 animate-pulse" />
                <div className="relative bg-[#0f1d4a] text-white px-5 sm:px-8 py-4 sm:py-5 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#22d3ee]/20 flex items-center justify-center border border-[#22d3ee]/40">
                    <Cpu className="w-6 h-6 text-[#22d3ee]" />
                  </div>
                  <div>
                    <div className="text-lg font-extrabold tracking-tight flex items-center gap-2">
                      MW Influence
                      <span className="w-2 h-2 rounded-full bg-[#34d399] animate-ping" />
                    </div>
                    <div className="text-[11px] text-blue-200/80 font-medium">{tr('Core Allocation Router')}</div>
                  </div>
                </div>
              </div>

              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>{tr('Planning')}</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Audience')}</span>
              </div>

            </div>

            <div className="flex flex-wrap justify-center gap-3 sm:gap-20 mt-6 sm:mt-10 mb-8">
              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>{tr('Reporting')}</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('POP Logs')}</span>
              </div>

              <div className="px-3.5 sm:px-5 py-2.5 rounded-xl border border-blue-900 font-bold text-sm bg-[#182b6e] text-white shadow-sm flex items-center gap-2">
                <span>{tr('Billing')}</span>
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded">{tr('Invoicing')}</span>
              </div>
            </div>

            <div className="max-w-xl mx-auto mt-4 pt-4 border-t border-dashed border-gray-300">
              <div className="bg-white rounded-xl p-3.5 border-2 border-blue-200 shadow-sm text-center">
                <div className="text-xs font-bold text-[#14235d] uppercase tracking-wider flex items-center justify-center gap-2">
                  <Layers className="w-4 h-4 text-[#22d3ee]" />
                  <span>{tr('OOH Network / Campaign Operations')}</span>
                </div>
                <div className="text-[11px] text-gray-500 mt-1">
                  {tr('1,540+ Media Players • Edge Sync • Camera Feeds • Fallback Safe')}
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
