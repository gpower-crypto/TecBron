
import React, { useState, useEffect } from 'react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import Modal from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Figma, CheckCircle, XCircle, Github, AlertTriangle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

const Settings: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [figmaConnected, setFigmaConnected] = useState(false);
  const [figmaLoading, setFigmaLoading] = useState(false);
  const [githubConnected, setGithubConnected] = useState(false);
  const [githubUsername, setGithubUsername] = useState<string | null>(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Profile edit state
  const [displayName, setDisplayName] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  // Initialize displayName from user data
  useEffect(() => {
    if (user?.name) {
      setDisplayName(user.name);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Check Figma connection status on mount
    const checkFigmaStatus = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/status`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setFigmaConnected(data.connected);
        }
      } catch (error) {
        console.error('Failed to check Figma status:', error);
      }
    };

    if (!isLoading) {
      checkFigmaStatus();
    }
  }, [isLoading]);

  useEffect(() => {
    const checkGithubStatus = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/github/status`, {
          headers: { Authorization: `Bearer ${session.access_token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setGithubConnected(data.connected);
          setGithubUsername(data.username);
        }
      } catch (error) {
        console.error('Failed to check GitHub status:', error);
      }
    };
    if (!isLoading) checkGithubStatus();
  }, [isLoading]);

  const handleGithubConnect = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { addToast('error', 'Authentication Required', 'Please log in first.'); return; }
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/github/init-oauth`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (!response.ok) throw new Error('Failed to initialize GitHub OAuth');
      const { authUrl } = await response.json();
      // Listen for postMessage from the popup (backend sends it before closing)
      const handleMessage = (e: MessageEvent) => {
        if (e.data?.type !== 'github_oauth_success' && e.data?.type !== 'github_oauth_error') return;
        window.removeEventListener('message', handleMessage);
        if (e.data.type === 'github_oauth_success') {
          setGithubConnected(true);
          setGithubUsername(e.data.username);
          addToast('success', 'GitHub Connected', `Connected as @${e.data.username}`);
        } else {
          addToast('error', 'GitHub Error', `Auth failed: ${e.data.error ?? 'unknown'}. Please try again.`);
        }
      };
      window.addEventListener('message', handleMessage);
      window.open(authUrl, '_blank', 'width=600,height=700');
    } catch (error) {
      addToast('error', 'Connection Failed', 'Unable to start GitHub OAuth flow.');
    }
  };

  const handleGithubDisconnect = async () => {
    setGithubLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { addToast('error', 'Authentication Required', 'Please log in first.'); return; }
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/github/disconnect`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (response.ok) {
        setGithubConnected(false);
        setGithubUsername(null);
        addToast('success', 'GitHub Disconnected', 'Your GitHub account has been unlinked.');
      } else {
        throw new Error('Failed to disconnect GitHub');
      }
    } catch (error) {
      addToast('error', 'Disconnect Failed', 'Unable to disconnect GitHub. Please try again.');
    } finally {
      setGithubLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaveLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('error', 'Authentication Required', 'Please log in first.');
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          name: displayName
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save profile');
      }

      addToast('success', 'Profile Saved', 'Your profile has been updated successfully.');
    } catch (error) {
      console.error('Save profile error:', error);
      addToast('error', 'Save Failed', 'Unable to save your profile. Please try again.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleFigmaConnect = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      addToast('error', 'Authentication Required', 'Please log in to connect Figma.');
      return;
    }

    try {
      // Get OAuth URL from backend
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/init-oauth`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to initialize OAuth');
      }

      const { authUrl } = await response.json();

      // Open Figma OAuth in new tab
      const authWindow = window.open(authUrl, '_blank');

      // Listen for OAuth completion
      const checkWindow = setInterval(() => {
        if (authWindow?.closed) {
          clearInterval(checkWindow);
          // Recheck status after window closes
          setTimeout(async () => {
            const { data: { session: currentSession } } = await supabase.auth.getSession();
            if (currentSession) {
              const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/status`, {
                headers: {
                  Authorization: `Bearer ${currentSession.access_token}`
                }
              });
              if (response.ok) {
                const data = await response.json();
                if (data.connected) {
                  setFigmaConnected(true);
                  addToast('success', 'Figma Connected', 'Your Figma account has been linked successfully.');
                }
              }
            }
          }, 500);
        }
      }, 500);
    } catch (error) {
      console.error('OAuth initialization failed:', error);
      addToast('error', 'Connection Failed', 'Unable to start Figma OAuth flow.');
    }
  };

  const handleFigmaDisconnect = async () => {
    setFigmaLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('error', 'Authentication Required', 'Please log in first.');
        setFigmaLoading(false);
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/figma/disconnect`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (response.ok) {
        setFigmaConnected(false);
        addToast('success', 'Figma Disconnected', 'Your Figma account has been unlinked.');
      } else {
        throw new Error('Failed to disconnect Figma');
      }
    } catch (error) {
      addToast('error', 'Disconnect Failed', 'Unable to disconnect Figma. Please try again.');
    } finally {
      setFigmaLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      addToast('error', 'Confirmation Required', 'Please type DELETE to confirm.');
      return;
    }

    setDeleteLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('error', 'Authentication Required', 'Please log in first.');
        setDeleteLoading(false);
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/account`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (response.ok) {
        addToast('success', 'Account Deleted', 'Your account and all data have been permanently deleted.');
        // Sign out and redirect to home
        await supabase.auth.signOut();
        setTimeout(() => {
          navigate('/');
        }, 1500);
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete account');
      }
    } catch (error: any) {
      addToast('error', 'Deletion Failed', error.message || 'Unable to delete account. Please try again.');
      setDeleteLoading(false);
    }
  };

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
            <div className="flex items-center gap-4 mb-8 p-4 bg-background-elevated/50 rounded-xl border border-border/50">
              <Avatar name={user?.name || 'User'} src={user?.avatar} size="lg" />
              <div className="text-sm text-foreground-tertiary font-medium">
                Your avatar is generated from your initials
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Input
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Jane Doe"
              />
              <Input
                label="Email Address"
                value={user?.email || ''}
                disabled
                placeholder="jane@example.com"
              />
              <Input label="Company Name" placeholder="e.g. Acme Studio" disabled />
              <Input label="Professional Role" placeholder="e.g. Lead Product Architect" disabled />
            </div>

            <div className="mt-8 pt-6 border-t border-border flex justify-end">
              <Button
                onClick={handleSaveProfile}
                isLoading={saveLoading}
                className="font-bold px-8"
              >
                Save Changes
              </Button>
            </div>
          </Card>

          <Card title="Figma Integration">
            <div className="space-y-6">
              <div className="flex items-start gap-4 p-6 bg-background-elevated/50 rounded-xl border border-border/50">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20 shrink-0">
                  <Figma className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg mb-1">Connect Figma</h3>
                  <p className="text-sm text-foreground-secondary font-medium leading-relaxed mb-4">
                    Link your Figma account to enable design-to-code generation. Import frames, screens, and components directly from your Figma files.
                  </p>

                  {figmaConnected ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-success">
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-sm font-bold">Figma Connected</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleFigmaDisconnect}
                        isLoading={figmaLoading}
                        className="text-error hover:bg-error/5 font-bold"
                      >
                        Disconnect Figma
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-foreground-tertiary">
                        <XCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Not Connected</span>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleFigmaConnect}
                        className="font-bold"
                      >
                        Connect Figma Account
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 text-xs text-foreground-tertiary font-medium">
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>Requires Figma file access permissions (file_content:read scope)</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>Your Figma files remain private and are only accessed when you explicitly generate code</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>You can disconnect at any time to revoke access</span>
                </p>
              </div>
            </div>
          </Card>

          <Card title="GitHub Integration">
            <div className="space-y-6">
              <div className="flex items-start gap-4 p-6 bg-background-elevated/50 rounded-xl border border-border/50">
                <div className="w-12 h-12 bg-background-elevated rounded-xl flex items-center justify-center border border-border shrink-0">
                  <Github className="w-6 h-6 text-foreground-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg mb-1">Connect GitHub</h3>
                  <p className="text-sm text-foreground-secondary font-medium leading-relaxed mb-4">
                    Link your GitHub account to push generated code to repositories with one click from the workspace.
                  </p>

                  {githubConnected ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-success">
                        <CheckCircle className="w-5 h-5" />
                        <span className="text-sm font-bold">
                          Connected{githubUsername ? ` as @${githubUsername}` : ''}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleGithubDisconnect}
                        isLoading={githubLoading}
                        className="text-error hover:bg-error/5 font-bold"
                      >
                        Disconnect GitHub
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-foreground-tertiary">
                        <XCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">Not Connected</span>
                      </div>
                      <Button variant="primary" size="sm" onClick={handleGithubConnect} className="font-bold">
                        Connect GitHub Account
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 text-xs text-foreground-tertiary font-medium">
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>Requires <code className="bg-background-elevated px-1 rounded">repo</code> scope to create and push to repositories</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>Each project is pushed to a new repo named after the project</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  <span>You can disconnect at any time to revoke access</span>
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="p-6 border-error/30 bg-error/5" title="Delete Account">
            <div className="space-y-4">
              <p className="text-xs text-foreground-secondary font-medium leading-relaxed">Permanently delete your Conductor account, all projects, and generation history. This action cannot be undone.</p>
              <Button
                variant="danger"
                className="w-full font-bold h-11"
                onClick={() => setShowDeleteModal(true)}
              >
                Delete My Account
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteConfirmText('');
        }}
        title="Delete Account"
      >
        <div className="space-y-6">
          <div className="flex items-start gap-4 p-4 bg-error/10 border border-error/30 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-error shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h3 className="font-bold text-error">Warning: This action is permanent</h3>
              <p className="text-sm text-foreground-secondary leading-relaxed">
                Deleting your account will permanently remove:
              </p>
              <ul className="text-sm text-foreground-secondary space-y-1 ml-4">
                <li className="flex items-start gap-2">
                  <span className="text-error mt-1">•</span>
                  <span>Your user profile and settings</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-error mt-1">•</span>
                  <span>All projects and workspaces</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-error mt-1">•</span>
                  <span>Generation history and logs</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-error mt-1">•</span>
                  <span>Connected integrations (Figma, GitHub)</span>
                </li>
              </ul>
              <p className="text-sm text-foreground-secondary font-bold mt-3">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block">
              <span className="text-sm font-bold mb-2 block">
                Type <code className="bg-background-elevated px-2 py-0.5 rounded text-error font-mono">DELETE</code> to confirm
              </span>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE here"
                className="font-mono"
              />
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteConfirmText('');
              }}
              className="flex-1 font-bold"
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteAccount}
              isLoading={deleteLoading}
              disabled={deleteConfirmText !== 'DELETE'}
              className="flex-1 font-bold"
            >
              {deleteLoading ? 'Deleting...' : 'Delete Account'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Settings;
