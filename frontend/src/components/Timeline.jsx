import React from 'react';
import { CheckCircle2, Circle, Clock, Check } from 'lucide-react';

const STAGES = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
];

const Timeline = ({ currentStatus = 'submitted', history = [] }) => {
  const getStatusIndex = (status) => {
    // Treat 'pending_review' similar to submitted or as intermediate
    if (status === 'pending_review') return 1; // Between submitted and assigned
    return STAGES.findIndex((stage) => stage.key === status);
  };

  const currentIndex = getStatusIndex(currentStatus);

  return (
    <div className="w-full py-6">
      {/* Visual Timeline Nodes */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-2">
        {STAGES.map((stage, idx) => {
          const isCompleted = getStatusIndex(stage.key) <= currentIndex;
          const isActive = stage.key === currentStatus;
          const stepHistory = history.filter(h => h.action.toLowerCase() === stage.key || (stage.key === 'assigned' && h.action.toLowerCase() === 'assigned'));
          
          return (
            <div key={stage.key} className="flex-1 flex md:flex-col items-center gap-4 md:gap-2 w-full relative">
              {/* Connecting line for horizontal desktop view */}
              {idx < STAGES.length - 1 && (
                <div className="hidden md:block absolute top-5 left-[50%] right-[-50%] h-0.5 bg-slate-200 dark:bg-slate-800 z-0">
                  <div
                    className={`h-full bg-brand-500 transition-all duration-300 ${
                      getStatusIndex(STAGES[idx + 1].key) <= currentIndex ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}

              {/* Node Circle */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 z-10 ${
                  isActive
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400 ring-4 ring-brand-500/20'
                    : isCompleted
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-200 bg-white text-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                {isCompleted && !isActive ? (
                  <Check className="w-5 h-5 stroke-[3px]" />
                ) : isActive ? (
                  <Clock className="w-5 h-5 animate-pulse" />
                ) : (
                  <Circle className="w-4 h-4 fill-current" />
                )}
              </div>

              {/* Node Details */}
              <div className="flex-1 md:text-center">
                <p
                  className={`text-sm font-bold transition-colors ${
                    isActive
                      ? 'text-brand-600 dark:text-brand-400'
                      : isCompleted
                      ? 'text-slate-800 dark:text-slate-200'
                      : 'text-slate-400'
                  }`}
                >
                  {stage.label}
                </p>
                {stepHistory.length > 0 && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {new Date(stepHistory[stepHistory.length - 1].timestamp).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Timeline;
