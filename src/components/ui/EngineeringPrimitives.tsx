import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { ProcessAlert } from '../../engine/types';

export interface KpiMetricProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  tag?: string;
  tone?: 'neutral' | 'process' | 'steam' | 'biomass' | 'warn' | 'critical';
}

const TONE_VALUE_CLASS: Record<NonNullable<KpiMetricProps['tone']>, string> = {
  neutral: 'text-slate-900 dark:text-slate-100',
  process: 'text-emerald-700 dark:text-emerald-400',
  steam: 'text-sky-700 dark:text-sky-400',
  biomass: 'text-amber-700 dark:text-amber-400',
  warn: 'text-amber-700 dark:text-amber-400',
  critical: 'text-rose-700 dark:text-rose-400',
};

export const KpiMetric: React.FC<KpiMetricProps> = ({
  label,
  value,
  unit,
  sublabel,
  tag,
  tone = 'neutral',
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3.5 flex flex-col justify-between gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
        {tag && (
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
            {tag}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`text-xl font-mono font-semibold tabular-nums tracking-tight ${TONE_VALUE_CLASS[tone]}`}>
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500 shrink-0">
            {unit}
          </span>
        )}
      </div>
      {sublabel && (
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {sublabel}
        </span>
      )}
    </div>
  );
};

export interface DataTableProps {
  headers: string[];
  rows: (string | number)[][];
  totalsRow?: (string | number)[];
  numericCols?: number[];
  caption?: string;
}

export const DataTable: React.FC<DataTableProps> = ({
  headers,
  rows,
  totalsRow,
  numericCols,
  caption,
}) => {
  const isNumeric = (idx: number) =>
    numericCols ? numericCols.includes(idx) : idx > 0;

  return (
    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
      <table className="w-full text-sm border-collapse">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
            {headers.map((h, i) => (
              <th
                key={i}
                scope="col"
                className={`px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap ${
                  isNumeric(i) ? 'text-right font-mono' : 'text-left'
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
            >
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-3.5 py-2 text-slate-700 dark:text-slate-200 whitespace-nowrap ${
                    isNumeric(cIdx)
                      ? 'text-right font-mono tabular-nums text-[13px]'
                      : 'text-left font-medium'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totalsRow && (
          <tfoot>
            <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 font-semibold">
              {totalsRow.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-3.5 py-2.5 text-slate-900 dark:text-slate-100 whitespace-nowrap ${
                    isNumeric(cIdx) ? 'text-right font-mono tabular-nums text-[13px]' : 'text-left'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};

export interface ParamFieldProps {
  id: string;
  label: string;
  value: number;
  unit?: string;
  step?: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
  hint?: string;
}

export const ParamField: React.FC<ParamFieldProps> = ({
  id,
  label,
  value,
  unit,
  step = 0.1,
  min,
  max,
  onChange,
  hint,
}) => {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate"
        >
          {label}
        </label>
        {unit && (
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
            {unit}
          </span>
        )}
      </div>
      <input
        id={id}
        type="number"
        value={Number.isFinite(value) ? value : ''}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const parsed = parseFloat(e.target.value);
          if (Number.isFinite(parsed)) onChange(parsed);
        }}
        className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600 dark:focus:border-sky-400 transition-colors"
      />
      {hint && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
          {hint}
        </span>
      )}
    </div>
  );
};

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string[];
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  meta,
  action,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
      <div className="min-w-0">
        <h2 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        )}
        {meta && meta.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
            {meta.map((item, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const AlertStrip: React.FC<{ alerts: ProcessAlert[] }> = ({ alerts }) => {
  if (!alerts.length) return null;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
      {alerts.map((a) => {
        const Icon =
          a.severity === 'critical'
            ? XCircle
            : a.severity === 'warn'
            ? AlertTriangle
            : CheckCircle2;
        const statusColor =
          a.severity === 'critical'
            ? 'text-rose-700 dark:text-rose-400'
            : a.severity === 'warn'
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-emerald-700 dark:text-emerald-400';
        const statusWord =
          a.severity === 'critical'
            ? 'Crítico'
            : a.severity === 'warn'
            ? 'Atenção'
            : 'Nominal';

        return (
          <div
            key={a.id}
            className="px-4 py-2.5 flex items-start gap-3 text-sm"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${statusColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={`font-semibold text-xs ${statusColor}`}>
                  {statusWord}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {a.tag}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {a.title}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {a.detail}
              </p>
            </div>
            <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
              {a.sector}
            </span>
          </div>
        );
      })}
    </div>
  );
};
