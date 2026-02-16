
import React, { useState } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Rocket, CheckCircle2 } from 'lucide-react';

const Onboarding: React.FC = () => {
  const [step, setStep] = useState(1);

  return (
    <div className="max-w-2xl mx-auto py-12">
      <div className="mb-12 text-center">
        <div className="flex justify-center gap-2 mb-4">
          {[1, 2, 3].map((s) => (
            <div 
              key={s} 
              className={`h-1.5 w-12 rounded-full ${s <= step ? 'bg-primary' : 'bg-border'}`}
            />
          ))}
        </div>
        <h1 className="text-4xl font-bold">Welcome aboard!</h1>
        <p className="text-foreground-secondary mt-2">Let's set up your profile in a few quick steps.</p>
      </div>

      <Card className="p-12 text-center">
        {step === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-8">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
              <Rocket className="w-10 h-10 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-4">Choose your workspace</h2>
              <p className="text-foreground-secondary">Select how you want to use the platform. You can always change this later.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button className="p-6 border border-border rounded-xl hover:border-primary hover:bg-primary/5 transition-all text-left">
                <span className="block font-bold mb-1 text-lg">Personal</span>
                <span className="text-sm text-foreground-secondary">Individual projects and experiments.</span>
              </button>
              <button className="p-6 border border-border rounded-xl hover:border-primary hover:bg-primary/5 transition-all text-left border-primary bg-primary/5">
                <span className="block font-bold mb-1 text-lg">Team</span>
                <span className="text-sm text-foreground-secondary">Collaborate with colleagues and clients.</span>
              </button>
            </div>
            <Button className="w-full h-12 text-lg" onClick={() => setStep(2)}>Continue</Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-8">
            <h2 className="text-2xl font-bold mb-4">Configure Notifications</h2>
            <div className="space-y-4 text-left">
              {[
                "Email digests for project activity",
                "Browser notifications for comments",
                "Slack integration updates",
                "Mobile push notifications"
              ].map((pref) => (
                <div key={pref} className="flex items-center justify-between p-4 border border-border rounded-lg bg-background-elevated">
                  <span>{pref}</span>
                  <input type="checkbox" defaultChecked className="w-5 h-5 accent-primary" />
                </div>
              ))}
            </div>
            <div className="flex gap-4">
              <Button variant="outline" className="flex-1 h-12" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1 h-12" onClick={() => setStep(3)}>Almost there</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-8 text-center">
            <div className="mx-auto w-20 h-20 bg-success/10 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-success" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">You're all set!</h2>
              <p className="text-foreground-secondary">Your account is ready. You can now start creating your first project.</p>
            </div>
            <Button className="w-full h-12 text-lg" onClick={() => window.location.hash = '#/dashboard'}>
              Take me to Dashboard
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Onboarding;
