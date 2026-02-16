
import React, { useState, useEffect } from 'react';
import { Search, MoreVertical, Plus, FolderSearch } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import { useNavigate } from 'react-router-dom';
// Add missing cn utility import
import { cn } from '../lib/utils';

const Dashboard: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const mockProjects = [
    { id: 'proj_1', name: 'SaaS Platform', client: 'Acme Corp', progress: 65 },
    { id: 'proj_2', name: 'Mobile App', client: 'StartUp Inc', progress: 20 },
    { id: 'proj_3', name: 'Design System', client: 'Internal', progress: 100 },
    { id: 'proj_4', name: 'E-commerce Site', client: 'Fashion Store', progress: 45 },
    { id: 'proj_5', name: 'Portfolio Template', client: 'Personal', progress: 10 },
    { id: 'proj_6', name: 'Admin Dashboard', client: 'Logistics Co', progress: 85 },
  ];

  const filteredProjects = mockProjects.filter(project => 
    project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.client.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Project Dashboard</h1>
          <p className="text-foreground-secondary font-medium">Manage and access your AI-powered builds.</p>
        </div>
        <Button className="font-bold h-11 px-6 shadow-xl shadow-primary/20" onClick={() => navigate('/home')}>
          <Plus className="w-5 h-5 mr-2" /> New Project
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-background-card/50 p-4 rounded-xl border border-border">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-tertiary" />
          <input 
            type="text" 
            placeholder="Search projects..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 w-full bg-background border-border border rounded-lg py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:font-medium"
          />
        </div>
        <div className="hidden md:flex items-center gap-2 ml-auto">
          <span className="text-xs font-black uppercase tracking-widest text-foreground-tertiary mr-2">Sort by</span>
          <select className="bg-background border border-border rounded-lg px-3 py-2 text-xs font-bold outline-none focus:ring-1 focus:ring-primary">
            <option>Recent Activity</option>
            <option>Name (A-Z)</option>
            <option>Progress</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <CardSkeleton key={i} />)}
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <Card 
              key={project.id} 
              className="group"
              onClick={() => navigate(`/project/${project.id}`)}
              header={
                <div className="flex items-center justify-between">
                   <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <FolderSearch className="w-4 h-4" />
                  </div>
                  <button className="p-1.5 hover:bg-background-elevated rounded-lg transition-colors text-foreground-tertiary hover:text-foreground-primary">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              }
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold mb-1 group-hover:text-primary transition-colors">
                    {project.name}
                  </h3>
                  <p className="text-sm text-foreground-secondary font-medium">{project.client}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState 
          icon={FolderSearch}
          title="No projects found"
          description={searchQuery ? `No projects matching "${searchQuery}" found in your dashboard.` : "You haven't created any projects yet. Start by describing what you want to build."}
          actionLabel={searchQuery ? "Clear Search" : "Create First Project"}
          onAction={searchQuery ? () => setSearchQuery('') : () => navigate('/home')}
        />
      )}
    </div>
  );
};

export default Dashboard;
