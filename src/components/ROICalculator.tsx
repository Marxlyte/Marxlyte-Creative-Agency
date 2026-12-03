import React, { useState } from 'react';
import { Calculator, TrendingUp, Users, Wallet } from 'lucide-react';
import { cn } from '../lib/utils';

export default function ROICalculator() {
  const [adSpend, setAdSpend] = useState(250000);
  const [avgLeadValue, setAvgLeadValue] = useState(60000);
  const [conversionRate, setConversionRate] = useState(5);

  const estimatedLeads = Math.round(adSpend / 500);
  const estimatedSales = Math.round(estimatedLeads * (conversionRate / 100));
  const estimatedRevenue = estimatedSales * avgLeadValue;
  const roas = adSpend > 0 ? (estimatedRevenue / adSpend).toFixed(1) : '0.0';

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <section className="py-20 lg:py-24 px-6 bg-[#FAF7F2] dark:bg-[#0A1733] border-b border-[#E5E0D5] dark:border-[#1E3563]">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Financial Planning Model
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0A1D3B] dark:text-white tracking-tight">
            Interactive ROI Estimator
          </h2>
          <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            Model conservative acquisition economics across monthly ad investment, average customer value, and close rate.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="surface-card p-8 space-y-7">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <label className="font-semibold text-slate-700 dark:text-slate-200">
                  Monthly Ad Investment
                </label>
                <span className="text-[#9E7416] dark:text-[#E2B84B] font-bold tabular-nums">
                  {formatCurrency(adSpend)}
                </span>
              </div>
              <input
                type="range"
                min="50000"
                max="5000000"
                step="50000"
                value={adSpend}
                onChange={(e) => setAdSpend(Number(e.target.value))}
                className="w-full h-2 bg-[#E5E0D5] dark:bg-[#1E3563] rounded-lg appearance-none cursor-pointer accent-[#C6972C]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <label className="font-semibold text-slate-700 dark:text-slate-200">
                  Average Customer Value
                </label>
                <span className="text-[#9E7416] dark:text-[#E2B84B] font-bold tabular-nums">
                  {formatCurrency(avgLeadValue)}
                </span>
              </div>
              <input
                type="range"
                min="5000"
                max="1000000"
                step="5000"
                value={avgLeadValue}
                onChange={(e) => setAvgLeadValue(Number(e.target.value))}
                className="w-full h-2 bg-[#E5E0D5] dark:bg-[#1E3563] rounded-lg appearance-none cursor-pointer accent-[#C6972C]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <label className="font-semibold text-slate-700 dark:text-slate-200">
                  Lead-to-Close Rate
                </label>
                <span className="text-[#9E7416] dark:text-[#E2B84B] font-bold tabular-nums">
                  {conversionRate}%
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="0.5"
                value={conversionRate}
                onChange={(e) => setConversionRate(Number(e.target.value))}
                className="w-full h-2 bg-[#E5E0D5] dark:bg-[#1E3563] rounded-lg appearance-none cursor-pointer accent-[#C6972C]"
              />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-[#E5E0D5] dark:border-[#1E3563] pt-4">
              Illustrative model assuming ₦500 benchmark cost per qualified inquiry. Request a free audit for sector-specific projections.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Est. Monthly Leads', value: estimatedLeads.toLocaleString(), icon: Users, accent: 'text-[#0A1D3B] dark:text-[#E2B84B]' },
              { label: 'Est. Monthly Sales', value: estimatedSales.toLocaleString(), icon: TrendingUp, accent: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Projected Revenue', value: formatCurrency(estimatedRevenue), icon: Wallet, accent: 'text-[#0A1D3B] dark:text-white' },
              { label: 'Target ROAS', value: `${roas}x`, icon: Calculator, accent: 'text-[#9E7416] dark:text-[#E2B84B]' },
            ].map((stat, idx) => (
              <div key={idx} className="surface-card p-6 flex flex-col items-center text-center space-y-2.5">
                <div className={cn('p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563]', stat.accent)}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-[#0A1D3B] dark:text-white tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
