
import React, { useState, useEffect } from 'react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Settings: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-300">
        <div>
          <Skeleton className="h-10 w-48 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="p-6"><Skeleton className="h-64 w-full" /></Card>
            <Card className="p-6"><Skeleton className="h-48 w-full" /></Card>
          </div>
          <div className="space-y-8">
             <Card className="p-6"><Skeleton className="h-32 w-full" /></Card>
             <Card className="p-6"><Skeleton className="h-32 w-full border-error/20" /></Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-black tracking-tight">User Settings</h1>
        <p className="text-foreground-secondary font-medium">Update your profile and workspace preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card title="Public Profile">
            <div className="flex flex-col sm:items-center sm:flex-row gap-6 mb-8 p-6 bg-background-elevated/50 rounded-xl border border-border/50">
              <Avatar name={user?.name || 'User'} src={user?.avatar} size="lg" />
              <div className="flex-1">
                <h3 className="font-bold text-lg mb-1">Your Avatar</h3>
                <p className="text-sm text-foreground-secondary mb-4 font-medium leading-relaxed">This image will be displayed on your profile and project collaboration cards.</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="font-bold">Change Image</Button>
                  <Button variant="ghost" size="sm" className="text-error font-bold hover:bg-error/5">Delete</Button>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Input label="Display Name" defaultValue={user?.name} placeholder="Jane Doe" />
              <Input label="Email Address" defaultValue={user?.email} placeholder="jane@example.com" />
              <Input label="Company Name" placeholder="e.g. Acme Studio" />
              <Input label="Professional Role" placeholder="e.g. Lead Product Architect" />
            </div>
            
            <div className="mt-8 pt-6 border-t border-border flex justify-end">
              <Button onClick={() => addToast('success', 'Profile Saved', 'Your public information has been updated.')} className="font-bold px-8">
                Save Changes
              </Button>
            </div>
          </Card>

          <Card title="Security & Authentication">
            <div className="space-y-8">
              <div className="space-y-4">
                <Input label="Current Password" type="password" placeholder="••••••••" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="New Password" type="password" placeholder="••••••••" />
                  <Input label="Confirm Password" type="password" placeholder="••••••••" />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t border-border">
                <Button variant="outline" className="font-bold">Update Password</Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="p-6" title="Notifications">
            <div className="space-y-5">
              {[
                { label: "Product updates", id: "p1" },
                { label: "New team comments", id: "p2" },
                { label: "Build completion", id: "p3", defaultChecked: true },
                { label: "Security alerts", id: "p4", defaultChecked: true }
              ].map((pref) => (
                <div key={pref.id} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{pref.label}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked={pref.defaultChecked} className="sr-only peer" />
                    <div className="w-9 h-5 bg-background-elevated peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 border-error/30 bg-error/5" title="Danger Zone">
            <div className="space-y-4">
              <p className="text-xs text-foreground-secondary font-medium leading-relaxed">Permanently delete your entire CodeForge account including all 12 projects and build history. This action is irreversible.</p>
              <Button variant="danger" className="w-full font-bold h-11">Delete My Account</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
