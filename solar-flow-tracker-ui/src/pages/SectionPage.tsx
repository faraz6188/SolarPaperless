
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Save, Send, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import AssemblyReleaseChecklist from '@/components/dashboard/sections/AssemblyReleaseChecklist';
import AssemblyChecks from '@/components/dashboard/sections/AssemblyChecks';
import QualityELChecks from '@/components/dashboard/sections/QualityELChecks';
import FrameJunctionChecks from '@/components/dashboard/sections/FrameJunctionChecks';
import QualitySafetyChecks from '@/components/dashboard/sections/QualitySafetyChecks';
import FinalInspectionChecklist from '@/components/dashboard/sections/FinalInspectionChecklist';

interface SectionData {
  id: string;
  name: string;
  component: React.ComponentType<any>;
}

const sections: SectionData[] = [
  { id: 'assembly-release', name: 'Assembly & Release Checklist', component: AssemblyReleaseChecklist },
  { id: 'assembly-checks', name: 'Assembly Checks', component: AssemblyChecks },
  { id: 'quality-el', name: 'Quality & EL Checks', component: QualityELChecks },
  { id: 'frame-junction', name: 'Frame & Junction Box', component: FrameJunctionChecks },
  { id: 'quality-safety', name: 'Quality & Safety', component: QualitySafetyChecks },
  { id: 'final-inspection', name: 'Final Inspection', component: FinalInspectionChecklist },
];

const SectionPage: React.FC = () => {
  const { sectionId } = useParams<{ sectionId: string }>();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const section = sections.find(s => s.id === sectionId);
  const userEmail = localStorage.getItem('userEmail') || 'admin@gmail.com';

  useEffect(() => {
    // Load saved state
    const savedData = localStorage.getItem(`section-${sectionId}`);
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setIsSubmitted(parsed.isSubmitted || false);
    }
  }, [sectionId]);

  useEffect(() => {
    // Auto-save every 30 seconds
    const autoSaveInterval = setInterval(() => {
      if (progress > 0) {
        handleAutoSave();
      }
    }, 30000);

    // Save on page unload
    const handleBeforeUnload = () => {
      handleAutoSave();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(autoSaveInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [progress, sectionId]);

  const handleAutoSave = () => {
    const sectionData = {
      sectionId,
      progress,
      timestamp: new Date().toISOString(),
      isSubmitted,
      userEmail
    };
    localStorage.setItem(`section-${sectionId}`, JSON.stringify(sectionData));
    toast.success('Progress auto-saved');
  };

  const validateSection = (): string[] => {
    const errors: string[] = [];
    
    if (progress < 100) {
      switch (sectionId) {
        case 'assembly-release':
          errors.push('Failed at Assembly & Release Checklist - Missing required fields');
          break;
        case 'assembly-checks':
          errors.push('Failed at Assembly Checks - Missing required checks');
          break;
        case 'quality-el':
          errors.push('Failed at Quality & EL Checks - Missing required verifications');
          break;
        case 'frame-junction':
          errors.push('Failed at Frame & Junction Box - Missing required inspections');
          break;
        case 'quality-safety':
          errors.push('Failed at Quality & Safety - Missing required measurements');
          break;
        case 'final-inspection':
          errors.push('Failed at Final Inspection - Missing required validations');
          break;
      }
    }
    
    return errors;
  };

  const handleSubmit = () => {
    const errors = validateSection();
    setValidationErrors(errors);

    if (errors.length > 0) {
      toast.error('Cannot submit: Please complete all required fields');
      return;
    }

    setShowSubmitConfirm(true);
  };

  const confirmSubmit = () => {
    setIsSubmitted(true);
    handleAutoSave();
    toast.success('Section submitted successfully');
    setShowSubmitConfirm(false);
  };

  if (!section) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <h1 className="text-2xl font-bold text-destructive">Section Not Found</h1>
            <Button onClick={() => navigate('/')} className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const SectionComponent = section.component;

  return (
    <div className="min-h-screen bg-gradient-to-br from-solar-50 to-solar-100">
      {/* Modern Dashboard Header */}
      <header className="bg-[color:var(--primary)]/95 backdrop-blur border-b border-[color:var(--border)] shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img src="/logo.jpg" alt="Crossroads Solar Logo" className="h-10 w-auto mr-3 rounded shadow" style={{background:'#fff',padding:'2px'}} />
              <Button variant="ghost" onClick={() => navigate('/')} className="hover:bg-[color:var(--accent)]">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <div className="border-l border-[color:var(--border)] pl-4">
                <h1 className="text-xl font-bold" style={{color:'#00111a'}}>{section.name}</h1>
                <div className="flex items-center space-x-4 text-sm text-[color:var(--accent)]">
                  <span>Progress: {progress}%</span>
                  <span>•</span>
                  <span>User: {userEmail}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                progress === 100 ? 'bg-green-100 text-green-800 border border-green-200' : 
                progress > 0 ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-red-100 text-red-800 border border-red-200'
              }`}>
                {progress === 100 ? '✓ Complete' : progress > 0 ? '⏳ In Progress' : '⚠ Not Started'}
              </div>
              
              <Button variant="outline" onClick={handleAutoSave} className="border-solar-200 hover:bg-solar-50">
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
              
              <Button 
                onClick={handleSubmit}
                disabled={isSubmitted || progress < 100}
                className={`${isSubmitted ? 'bg-green-600 hover:bg-green-600 text-white' : 'bg-solar-600 hover:bg-solar-700'} ${
                  progress < 100 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <Send className="h-4 w-4 mr-2" />
                {isSubmitted ? '✓ Submitted' : 'Submit'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          {validationErrors.map((error, index) => (
            <Alert key={index} variant="destructive" className="mb-3 bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="font-medium">{error}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Submit Confirmation Dialog */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4 shadow-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-solar-900">Confirm Submission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-solar-700">
                Are you sure you want to submit this section? You can still edit it later if needed.
              </p>
              <div className="flex space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowSubmitConfirm(false)}
                  className="flex-1 border-solar-200 hover:bg-solar-50"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={confirmSubmit}
                  className="flex-1 bg-solar-600 hover:bg-solar-700"
                >
                  Submit
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SectionComponent 
          onProgressUpdate={setProgress} 
          userEmail={userEmail}
          onValidationUpdate={setValidationErrors}
        />
      </div>
    </div>
  );
};

export default SectionPage;
