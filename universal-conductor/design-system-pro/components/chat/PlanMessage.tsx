
import React from 'react';
import { FileText, Check, ListChecks, Layers, Clock, Settings, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatMessageData } from './types';
import Button from '../ui/Button';
// Fix: Import useToast hook from ToastContext
import { useToast } from '../../context/ToastContext';

interface PlanMessageProps {
  message: ChatMessageData;
  onApprove: () => void;
}

const PlanMessage: React.FC<PlanMessageProps> = ({ message, onApprove }) => {
  // Fix: Initialize addToast using the useToast hook
  const { addToast } = useToast();
  const plan = message.plan;
  if (!plan) return null;

  return (
    <div className="w-full flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">
          <FileText className="w-4 h-4" />
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary">Build Plan Presentation</span>
      </div>

      <div className="bg-background-card border border-border rounded-2xl shadow-xl overflow-hidden">
        <div className="p-8 space-y-8">
          {/* Summary Section */}
          <section className="space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> Project Summary
            </h3>
            <p className="text-sm text-foreground-secondary leading-relaxed font-medium">
              {plan.summary}
            </p>
            <div className="flex flex-wrap gap-2">
              {plan.techStack.map(tech => (
                <span key={tech} className="px-2 py-1 bg-background-elevated border border-border rounded-md text-[10px] font-black uppercase tracking-widest text-foreground-primary">
                  {tech}
                </span>
              ))}
            </div>
          </section>

          {/* Component Breakdown */}
          <section className="space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" /> Architecture
            </h3>
            <div className="space-y-4">
              {Object.entries(plan.components.reduce((acc, curr) => {
                if (!acc[curr.group]) acc[curr.group] = [];
                acc[curr.group].push(curr);
                return acc;
              }, {} as Record<string, typeof plan.components>)).map(([group, comps]) => (
                <div key={group} className="space-y-2">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary border-b border-border pb-1">{group}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {comps.map(comp => (
                      <div key={comp.name} className="flex items-center justify-between p-2 bg-background-elevated/30 rounded-lg border border-border/50">
                        <span className="text-xs font-bold text-foreground-primary">{comp.name}</span>
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-tight px-1.5 py-0.5 rounded",
                          comp.type === 'atom' ? 'bg-blue-500/10 text-blue-400' :
                          comp.type === 'molecule' ? 'bg-purple-500/10 text-purple-400' :
                          comp.type === 'organism' ? 'bg-orange-500/10 text-orange-400' : 'bg-emerald-500/10 text-emerald-400'
                        )}>
                          {comp.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Build Order */}
          <section className="space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-primary" /> Build Order
            </h3>
            <div className="space-y-2">
              {plan.steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-background-elevated/20 rounded-xl border border-border/50">
                  <span className="w-5 h-5 flex items-center justify-center bg-primary/10 rounded-full text-[10px] font-black text-primary shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-xs font-medium text-foreground-secondary">{step}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="pt-6 border-t border-border flex items-center justify-between">
            <div className="flex items-center gap-2 text-foreground-tertiary">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">Est: {plan.estimatedTime}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-background-card/50 border-t border-border flex gap-3">
          {message.isApproved ? (
            <div className="w-full flex items-center justify-center gap-2 py-3 bg-success/10 text-success rounded-xl font-black uppercase tracking-widest text-xs border border-success/20 animate-in zoom-in-95">
              <Check className="w-4 h-4" /> Approved & Locked
            </div>
          ) : (
            <>
              <Button 
                className="flex-1 bg-success hover:bg-success/90 py-6 text-sm font-black uppercase tracking-widest"
                onClick={onApprove}
              >
                Approve Plan <Check className="w-4 h-4 ml-2" />
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 py-6 text-sm font-black uppercase tracking-widest"
                onClick={() => addToast('info', 'Adjustment mode', 'Tell me what to change in the plan.')}
              >
                Request Changes
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanMessage;