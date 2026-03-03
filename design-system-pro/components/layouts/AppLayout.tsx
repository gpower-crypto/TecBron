
import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  Home,
  FolderOpen,
  Settings, 
  LogOut, 
  Menu,
  X,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../ui/Avatar';
import Logo from '../shared/Logo';
import { cn } from '../../lib/utils';

const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { id: projectId } = useParams();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { label: 'Home', icon: Home, path: '/home' },
    { label: 'Projects', icon: FolderOpen, path: '/dashboard' },
    { label: 'Settings', icon: Settings, path: '/settings' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isProjectWorkspace = location.pathname.startsWith('/project/');

  return (
    <div className="flex min-h-screen bg-background text-foreground-primary font-sans">
      {/* Animated Mesh Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[120px] rounded-full animate-mesh opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/5 blur-[100px] rounded-full animate-mesh-reverse opacity-40" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[120px] rounded-full animate-mesh opacity-30" />
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[60] md:hidden backdrop-blur-sm" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-[70] bg-background-card border-r border-border transition-all duration-300 transform",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        isCollapsed ? "w-20" : "w-64"
      )}>
        <div className="h-full flex flex-col p-4 relative">
          {/* Desktop Collapse Toggle */}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex absolute -right-3 top-20 w-6 h-6 bg-background-elevated border border-border rounded-full items-center justify-center text-foreground-tertiary hover:text-foreground-primary transition-colors z-10"
          >
            {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
          </button>

          <div className={cn("mb-8 px-2 flex items-center", isCollapsed ? "justify-center" : "")}>
            <Link to="/home">
              <Logo isCollapsed={isCollapsed} />
            </Link>
            <button className="md:hidden ml-auto p-2 text-foreground-tertiary" onClick={() => setIsSidebarOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Project Context in Sidebar */}
          {projectId && !isCollapsed && (
            <div className="mb-6 px-3 py-3 bg-background-elevated/50 rounded-xl border border-border/50 animate-in fade-in zoom-in-95">
              <span className="text-[10px] font-black uppercase tracking-widest text-foreground-tertiary block mb-1">Active Project</span>
              <p className="text-xs font-bold truncate">Project #{projectId.slice(0, 8)}</p>
            </div>
          )}

          <nav className="flex-1 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg transition-all group border border-transparent",
                    isActive 
                      ? "bg-primary/10 text-primary border-primary/20 shadow-sm" 
                      : "text-foreground-secondary hover:bg-background-elevated hover:text-foreground-primary",
                    isCollapsed ? "justify-center" : "justify-between"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "group-hover:text-primary transition-colors")} />
                    {!isCollapsed && <span className="font-bold text-sm">{item.label}</span>}
                  </div>
                  {isActive && !isCollapsed && <ChevronRight className="w-3 h-3 opacity-50" />}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-border pt-4">
            <div className={cn("flex items-center gap-3 px-2 py-4 mb-2 overflow-hidden", isCollapsed ? "justify-center" : "")}>
              <Avatar src={user?.avatar} name={user?.name || 'User'} size="md" />
              {!isCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{user?.name}</p>
                  <p className="text-[10px] font-medium text-foreground-tertiary truncate uppercase tracking-wider">{user?.email}</p>
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              className={cn(
                "flex items-center gap-3 w-full px-3 py-2 text-foreground-secondary hover:text-error hover:bg-error/10 rounded-lg transition-colors group",
                isCollapsed ? "justify-center" : ""
              )}
            >
              <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
              {!isCollapsed && <span className="font-bold text-sm">Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-300 flex flex-col",
        isProjectWorkspace ? "h-screen overflow-hidden" : "min-h-screen",
        "md:ml-0",
        isCollapsed ? "md:ml-20" : "md:ml-64"
      )}>
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-50 flex items-center justify-between h-16 px-4 bg-background/80 backdrop-blur-md border-b border-border shrink-0">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-foreground-secondary hover:text-foreground-primary">
            <Menu className="w-6 h-6" />
          </button>
          <Link to="/home">
            <Logo />
          </Link>
          <div className="w-10">
            {projectId && <Link to="/home"><Home className="w-5 h-5 text-foreground-tertiary" /></Link>}
          </div>
        </header>

        <div className={cn(
          "flex-1 flex flex-col min-h-0",
          isProjectWorkspace ? "overflow-hidden" : "page-transition p-4 md:p-10 max-w-7xl mx-auto w-full"
        )}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
