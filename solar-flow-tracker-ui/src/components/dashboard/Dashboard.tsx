import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  ClipboardList, 
  CheckSquare, 
  Zap, 
  Package, 
  Shield, 
  Eye,
  LogOut,
  Download,
  Save,
  User,
  QrCode,
  Search
} from 'lucide-react';
import AssemblyReleaseChecklist from './sections/AssemblyReleaseChecklist';
import AssemblyChecks from './sections/AssemblyChecks';
import QualityELChecks from './sections/QualityELChecks';
import FrameJunctionChecks from './sections/FrameJunctionChecks';
import QualitySafetyChecks from './sections/QualitySafetyChecks';
import FinalInspectionChecklist from './sections/FinalInspectionChecklist';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Link, useLocation } from 'react-router-dom';

interface DashboardProps {
  onLogout: () => void;
  username: string;
}

export interface SectionProgress {
  id: string;
  name: string;
  completed: boolean;
  progress: number;
  icon: React.ElementType;
}

// User to section mapping (component keys)
const USER_SECTION_MAP: { [email: string]: string[] } = {
  'admin@gmail.com': ['AssemblyReleaseChecklist'],
  'demo1@gmail.com': ['FrameJunctionChecks'],
  'demo2@gmail.com': ['QualitySafetyChecks'],
  'demo3@gmail.com': ['FinalInspectionChecklist'],
  'demo4@gmail.com': ['AssemblyChecks'],
  'demo5@gmail.com': ['QualityELChecks'],
};

// Section key to label mapping
const SECTION_LABELS: { [key: string]: string } = {
  AssemblyReleaseChecklist: 'Assembly & Release',
  AssemblyChecks: 'Assembly Checks',
  FrameJunctionChecks: 'Frame & Junction Box',
  QualityELChecks: 'Quality & EL Checks',
  QualitySafetyChecks: 'Quality & Safety',
  FinalInspectionChecklist: 'Final Inspection',
};

const Dashboard: React.FC<DashboardProps> = ({ onLogout, username }) => {
  const assignedSections = USER_SECTION_MAP[username] || [];
  const [activeSection, setActiveSection] = useState('assembly-release');
  const [sectionsProgress, setSectionsProgress] = useState<SectionProgress[]>([
    { id: 'AssemblyReleaseChecklist', name: 'Assembly & Release', completed: false, progress: 0, icon: ClipboardList },
    { id: 'AssemblyChecks', name: 'Assembly Checks', completed: false, progress: 0, icon: CheckSquare },
    { id: 'QualityELChecks', name: 'Quality & EL Checks', completed: false, progress: 0, icon: Zap },
    { id: 'FrameJunctionChecks', name: 'Frame & Junction Box', completed: false, progress: 0, icon: Package },
    { id: 'QualitySafetyChecks', name: 'Quality & Safety', completed: false, progress: 0, icon: Shield },
    { id: 'FinalInspectionChecklist', name: 'Final Inspection', completed: false, progress: 0, icon: Eye },
  ]);
  const handleSearch = () => {
    // Placeholder for search logic
    console.log('Searching for', searchValue, 'in', searchField);
  };
  const overallProgress = sectionsProgress.reduce((acc, section) => acc + section.progress, 0) / sectionsProgress.length;

  const updateSectionProgress = (sectionId: string, progress: number) => {
    setSectionsProgress(prev => 
      prev.map(section => 
        section.id === sectionId 
          ? { ...section, progress, completed: progress === 100 }
          : section
      )
    );
  };

  const handleExport = () => {
    // Implementation for exporting data
    console.log('Exporting production data...');
  };

  const handleSave = () => {
    // Implementation for saving current state
    console.log('Saving production data...');
  };

  const openSectionInNewTab = (sectionId: string) => {
    const url = `/section/${sectionId}`;
    window.open(url, '_blank');
  };

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'assembly-release':
        return <AssemblyReleaseChecklist onProgressUpdate={(progress) => updateSectionProgress('assembly-release', progress)} />;
      case 'assembly-checks':
        return <AssemblyChecks onProgressUpdate={(progress) => updateSectionProgress('assembly-checks', progress)} />;
      case 'quality-el':
        return <QualityELChecks onProgressUpdate={(progress) => updateSectionProgress('quality-el', progress)} />;
      case 'frame-junction':
        return <FrameJunctionChecks onProgressUpdate={(progress) => updateSectionProgress('frame-junction', progress)} />;
      case 'quality-safety':
        return <QualitySafetyChecks onProgressUpdate={(progress) => updateSectionProgress('quality-safety', progress)} />;
      case 'final-inspection':
        return <FinalInspectionChecklist onProgressUpdate={(progress) => updateSectionProgress('final-inspection', progress)} />;
      default:
        return <AssemblyReleaseChecklist onProgressUpdate={(progress) => updateSectionProgress('assembly-release', progress)} />;
    }
  };

  const [searchField, setSearchField] = useState('serialLabel');
  const [searchValue, setSearchValue] = useState('');
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const location = useLocation();
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Hardcoded data for demo
  const panelsCompleted = 18;
  const panelsInProgress = 4;
  const panelsRejected = 1;
  const shiftName = 'Morning Shift';
  const shiftStart = '07:00';
  const shiftEnd = '15:00';
  const dailyTarget = 25;
  const currentRate = 22;

  const panelList = [
    { id: 'PANEL123', status: 'Completed', progress: 100, lastUpdated: '2024-06-10 14:23', inspector: 'John Smith' },
    { id: 'PANEL456', status: 'In Progress', progress: 60, lastUpdated: '2024-06-10 13:10', inspector: 'Jane Doe' },
    { id: 'PANEL789', status: 'Rejected', progress: 100, lastUpdated: '2024-06-09 17:45', inspector: 'John Smith' },
    { id: 'PANEL321', status: 'Not Started', progress: 0, lastUpdated: '-', inspector: '-' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header/NavBar remains unchanged */}
      <header className="bg-[color:var(--primary)] border-b shadow-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src="/logo.jpg" alt="Crossroads Solar Logo" className="h-10 w-auto mr-3 rounded shadow" style={{background:'#fff',padding:'2px'}} />
              <div>
                <h1 className="text-xl font-bold" style={{color:'#00111a'}}>Crossroads Solar</h1>
                <p className="text-sm text-[color:var(--accent)]">Paperless Manufacturing System</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {location.pathname === '/barcode-scan' ? (
                <Link to="/">
                  <Button variant="outline" size="sm" className="mr-2">
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <Link to="/barcode-scan">
                  <Button variant="outline" size="sm" className="mr-2">
                    <QrCode className="h-4 w-4 mr-1" />
                    Scan Barcode
                  </Button>
                </Link>
              )}
              <div className="text-right">
                <p className="text-sm font-medium text-foreground flex items-center">
                  <User className="h-4 w-4 mr-1" />
                  {username}
                </p>
                <p className="text-xs text-muted-foreground">Production Operator</p>
              </div>
              
              <div className="flex items-center space-x-2">
                {/* <Button variant="outline" size="sm" onClick={handleSave}>
                  <Save className="h-4 w-4 mr-1" />
                  Save
                </Button>
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button> */}
                <Button variant="outline" size="sm" onClick={onLogout}>
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1 w-full flex flex-col items-stretch justify-stretch p-6">
        <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row gap-6 mt-6">
          {/* Left: Welcome Card and Panel List */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2" style={{color:'#00111a'}}>Welcome, <span className="text-[color:var(--secondary)]">{username}</span></h2>
                <p className="text-muted-foreground mb-4">Assigned Section(s): <span className="font-semibold">{assignedSections.map(key => SECTION_LABELS[key]).join(', ')}</span></p>
              </div>
              <Button className="mt-4 w-full" onClick={() => window.location.href = '/barcode-scan'}>
                <QrCode className="h-5 w-5 mr-2" /> Scan Panel Barcode
              </Button>
            </div>
          </div>
          {/* Right: Sidebar Info Cards */}
          <div className="w-full md:w-80 flex flex-col gap-4 border border-muted-200 bg-muted/30 rounded-xl p-4 min-w-[260px] max-w-xs mt-8 md:mt-0">
            {/* Live Clock & Date */}
            <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center justify-center">
              <div className="text-2xl font-mono font-bold text-primary mb-1">{clock.toLocaleTimeString()}</div>
              <div className="text-sm text-muted-foreground">{clock.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            {/* Today's Progress */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold mb-2">Today's Progress</h3>
              <div className="flex flex-row items-center gap-4">
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-green-600">{panelsCompleted}</span>
                  <span className="text-xs text-muted-foreground">Completed</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-yellow-500">{panelsInProgress}</span>
                  <span className="text-xs text-muted-foreground">In Progress</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xl font-bold text-red-600">{panelsRejected}</span>
                  <span className="text-xs text-muted-foreground">Rejected</span>
                </div>
              </div>
            </div>
            {/* Current Shift */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold mb-2">Current Shift</h3>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">{shiftName}</span>
                <span className="text-xs text-muted-foreground">Start: {shiftStart}</span>
                <span className="text-xs text-muted-foreground">End: {shiftEnd}</span>
              </div>
            </div>
            {/* Today's Schedule */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold mb-2">Today's Schedule</h3>
              <div className="flex flex-row items-center gap-6">
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-primary">{dailyTarget}</span>
                  <span className="text-xs text-muted-foreground">Daily Target</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-blue-600">{currentRate}</span>
                  <span className="text-xs text-muted-foreground">Current Rate</span>
                </div>
                  </div>
                  </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;