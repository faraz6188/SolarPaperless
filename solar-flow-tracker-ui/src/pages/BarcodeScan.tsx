import React, { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Camera, ClipboardList, QrCode, User, LogOut, BadgeCheck, BadgeAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import AssemblyReleaseChecklist from '@/components/dashboard/sections/AssemblyReleaseChecklist';
import AssemblyChecks from '@/components/dashboard/sections/AssemblyChecks';
import FrameJunctionChecks from '@/components/dashboard/sections/FrameJunctionChecks';
import QualityELChecks from '@/components/dashboard/sections/QualityELChecks';
import QualitySafetyChecks from '@/components/dashboard/sections/QualitySafetyChecks';
import FinalInspectionChecklist from '@/components/dashboard/sections/FinalInspectionChecklist';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
// import QrReader from 'react-qr-reader'; // Uncomment if you have this library

const DEMO_BARCODES = [
  { code: 'PANEL123', status: 'Complete' },
  { code: 'PANEL456', status: 'In Progress' },
  { code: 'PANEL789', status: 'Not Started' },
];

const SECTION_KEYS = [
  'AssemblyReleaseChecklist',
  'AssemblyChecks',
  'FrameJunctionChecks',
  'QualityELChecks',
  'QualitySafetyChecks',
  'FinalInspectionChecklist',
];

// User to section mapping (hardcoded, static, using exact component names, all lowercase keys)
const USER_SECTION_MAP: { [email: string]: string[] } = {
  'admin@gmail.com': ['AssemblyReleaseChecklist'],
  'demo1@gmail.com': ['FrameJunctionChecks'],
  'demo2@gmail.com': ['QualitySafetyChecks'],
  'demo3@gmail.com': ['FinalInspectionChecklist'],
  'demo4@gmail.com': ['AssemblyChecks'],
  'demo5@gmail.com': ['QualityELChecks'],
};

// Section key to component mapping
const sectionComponents: { [key: string]: React.ComponentType<any> } = {
  AssemblyReleaseChecklist,
  AssemblyChecks,
  FrameJunctionChecks,
  QualityELChecks,
  QualitySafetyChecks,
  FinalInspectionChecklist,
};



const BarcodeScan: React.FC = () => {
  const [barcode, setBarcode] = useState('');
  const [showPanelInfo, setShowPanelInfo] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [panelStatus, setPanelStatus] = useState<'Complete' | 'In Progress' | 'Not Started' | null>(null);
  const [progress, setProgress] = useState(0);
  // Track submission state for special users
  const [adminFirstSubmitted, setAdminFirstSubmitted] = useState(false);
  const [demo1FirstSubmitted, setDemo1FirstSubmitted] = useState(false);
  let username = (localStorage.getItem('username') || '').trim().toLowerCase();
  if (!username) {
    username = 'demo2@gmail.com'; // Default for dev
    localStorage.setItem('username', username);
  }
  const onLogout = () => { window.location.href = '/'; };
  const location = useLocation();
  const { toast } = useToast();

  const assignedSections = USER_SECTION_MAP[username] || [];
  console.log('Current username:', username, 'Assigned sections:', assignedSections);

  // Load sectionStatus from localStorage or initialize for new panel
  useEffect(() => {
    if (!barcode) return;
    const panelsByUser = JSON.parse(localStorage.getItem('panelsByUser') || '{}');
    const userPanels = panelsByUser[username] || {};
    const panelData = userPanels[barcode.trim().toUpperCase()] || {};
  }, [barcode, username, assignedSections]);

  // Section submit handlers
  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (barcode.trim() === '') {
      toast({ title: 'Error', description: 'Please enter or scan a barcode.', style: { background: '#fee2e2', color: '#b91c1c' } });
      return;
    }
    // Simulate barcode lookup
    const found = DEMO_BARCODES.find(b => b.code === barcode.trim().toUpperCase());
    setPanelStatus(found ? (found.status as any) : 'Not Started');
    setShowPanelInfo(true);
    setProgress(found && found.status === 'Complete' ? 100 : found && found.status === 'In Progress' ? 50 : 0);
    toast({ title: 'Barcode Scanned', description: `Panel ${barcode.trim().toUpperCase()} status: ${found ? found.status : 'Not Started'}` });
  };

  const handleCameraSimulate = () => {
    setCameraOpen(true);
  };

  const handleCameraScan = (data: string | null) => {
    if (data) {
      setBarcode(data);
      setCameraOpen(false);
      setScanning(false);
      // Simulate lookup
      const found = DEMO_BARCODES.find(b => b.code === data.trim().toUpperCase());
      setPanelStatus(found ? (found.status as any) : 'Not Started');
      setShowPanelInfo(true);
      setProgress(found && found.status === 'Complete' ? 100 : found && found.status === 'In Progress' ? 50 : 0);
      toast({ title: 'Barcode Scanned', description: `Panel ${data.trim().toUpperCase()} status: ${found ? found.status : 'Not Started'}` });
    }
  };

  const handleCameraError = (err: any) => {
    toast({ title: 'Camera Error', description: 'Could not access camera.', style: { background: '#fee2e2', color: '#b91c1c' } });
    setCameraOpen(false);
    setScanning(false);
  };

  const handleProceed = () => {
    setShowForm(true);
    toast({ title: 'Proceeding', description: 'Opening Assembly Sheet...' });
  };

  // Section submit handler for special users
  const handleSectionSubmit = (sectionKey: string) => {
    if (username === 'admin@gmail.com' && sectionKey === 'AssemblyReleaseChecklist') {
      setAdminFirstSubmitted(true);
    }
    if (username === 'demo1@gmail.com' && sectionKey === 'FrameJunctionChecks') {
      setDemo1FirstSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* App Nav Bar/Header (copied from Dashboard) */}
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
                <Button variant="outline" size="sm" onClick={onLogout}>
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex flex-row w-full h-full min-h-0 min-w-0">
        {!showForm ? (
          <div className="flex flex-row w-full h-full min-h-0 min-w-0">
            {/* Left: Scanner Simulation & Manual Entry */}
            <div className="flex-1 bg-white rounded-none shadow-none p-8 flex flex-col items-center h-full min-h-0 min-w-0">
              <h2 className="text-xl font-bold mb-4" style={{color:'#00111a'}}>Scan or Enter Barcode</h2>
              <form onSubmit={handleScan} className="w-full flex flex-col items-center gap-3">
                <Input
                  id="barcode"
                  placeholder="Enter or scan barcode"
                  value={barcode}
                  onChange={e => setBarcode(e.target.value)}
                  className="mb-2 w-full"
                  disabled={scanning}
                />
                <div className="flex gap-2 w-full">
                  <Button className="flex-1" type="submit" disabled={scanning}>Scan</Button>
                  <Button className="flex-1" type="button" variant="outline" onClick={handleCameraSimulate} disabled={scanning}>
                    <Camera className="h-5 w-5 mr-1" /> {scanning ? 'Scanning...' : 'Simulate Camera'}
                  </Button>
                </div>
              </form>
              <div className="mt-6 w-full">
                <h3 className="text-sm font-semibold mb-2">Demo Barcodes</h3>
                <div className="flex flex-col gap-2">
                  {DEMO_BARCODES.map(b => (
                    <div key={b.code} className="flex items-center gap-2">
                      <span className="font-mono text-base">{b.code}</span>
                      {b.status === 'Complete' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-800 text-xs font-semibold"><BadgeCheck className="h-4 w-4 mr-1" /> Complete</span>}
                      {b.status === 'In Progress' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 text-xs font-semibold"><BadgeAlert className="h-4 w-4 mr-1" /> In Progress</span>}
                      {b.status === 'Not Started' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-xs font-semibold">Not Started</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Right: Panel Info Card */}
            <div className="flex-1 bg-white rounded-none shadow-none p-8 flex flex-col items-center h-full min-h-0 min-w-0">
              <h2 className="text-xl font-bold mb-4" style={{color:'#00111a'}}>Panel Status Information</h2>
              {showPanelInfo ? (
                <>
                  <div className="mb-4 w-full flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-semibold">{barcode.trim().toUpperCase()}</span>
                      {panelStatus === 'Complete' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-800 text-xs font-semibold"><BadgeCheck className="h-4 w-4 mr-1" /> Complete</span>}
                      {panelStatus === 'In Progress' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 text-xs font-semibold"><BadgeAlert className="h-4 w-4 mr-1" /> In Progress</span>}
                      {panelStatus === 'Not Started' && <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-xs font-semibold">Not Started</span>}
                    </div>
                    <div className="text-sm text-muted-foreground">Panel Status: {panelStatus}</div>
                  </div>
                  <div className="w-full mb-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Progress</span>
                      <span className="text-sm font-bold text-primary">{progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all duration-300 bg-primary" style={{ width: `${progress}%` }}></div>
                    </div>
                  </div>
                  <Button className="w-full mt-4" onClick={handleProceed}>Proceed to Assembly Sheet</Button>
                </>
              ) : (
                <div className="text-muted-foreground text-center">Scan or enter a barcode to view panel information.</div>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full bg-white rounded-none shadow-none p-0 mt-0 mb-0 print:p-0 print:shadow-none print:mt-0">
            {/* QR code/panel header, inspired by 3rd image */}
            <div className="flex flex-row items-center justify-between border-b px-4 py-2" style={{paddingBottom: 0, marginBottom: 0}}>
              <div>
                <h2 className="text-2xl font-bold mb-0 pb-0" style={{color:'#00111a',marginBottom: 0, paddingBottom: 0}}>Assemble Sheet : <span className="font-mono text-lg text-[color:var(--secondary)] font-bold">{barcode.trim().toUpperCase()}</span></h2>
              </div>
            </div>
            <div className="space-y-0 pt-0 mt-0">
              {assignedSections.length === 0 && (
                <div className="text-center text-red-500 font-bold">
                  No sections assigned to this user. Please contact admin.<br/>
                  <span style={{fontSize: '0.8em'}}>Username: {username}</span>
                </div>
              )}
              {assignedSections.map(sectionKey => {
                const SectionComponent = sectionComponents[sectionKey];
                if (!SectionComponent) return null;
                return (
                  <SectionComponent
                    key={sectionKey}
                onProgressUpdate={() => {}}
                userEmail={username}
                qrCode={barcode.trim().toUpperCase()}
                  />
                );
              })}
            </div>
          </div>
        )}
        {/* Camera Modal/Simulation */}
        <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Scan Barcode</DialogTitle>
            </DialogHeader>
            {/* Uncomment and use real QR reader if available */}
            {/*
            <QrReader
              delay={300}
              onError={handleCameraError}
              onScan={handleCameraScan}
              style={{ width: '100%' }}
            />
            */}
            <div className="flex flex-col items-center justify-center min-h-[200px]">
              <Camera className="h-16 w-16 text-muted-400 mb-4" />
              <div className="text-muted-foreground mb-2">Camera simulation placeholder</div>
              <Button onClick={() => { handleCameraScan('PANEL123'); }}>Simulate Scan PANEL123</Button>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default BarcodeScan; 