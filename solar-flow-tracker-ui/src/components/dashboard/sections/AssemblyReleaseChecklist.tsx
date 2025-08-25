import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { CalendarDays, Package, User, Clock } from 'lucide-react';
import html2canvas from 'html2canvas';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { set, get } from 'idb-keyval';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

interface AssemblyReleaseChecklistProps {
  onProgressUpdate: (progress: number) => void;
  userEmail?: string;
  qrCode?: string;
  locked?: boolean;
  onSubmit?: () => void;
}

interface FormData {
  moNumber: string;
  panelType: string;
  orderQuantity: string;
  customer: string;
  startDate: string;
  dueDate: string;
  panelStartDate: string;
  panelMoNumber: string;
  serialNumber: string;
  label: string;
  checkedBy: string;
}

const AssemblyReleaseChecklist: React.FC<AssemblyReleaseChecklistProps> = ({ onProgressUpdate, userEmail = 'admin@gmail.com', qrCode = '', locked = false, onSubmit }) => {
  const [formData, setFormData] = useState({
    panelStartDate: '',
    panelMoNumber: '',
    serialNumber: '',
    checkedBy: '',
  });
  const [timestamp, setTimestamp] = useState<string>('');
  const [showFailureTag, setShowFailureTag] = useState(false);
  const [failureField, setFailureField] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const sectionRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (userEmail && !formData.checkedBy) {
      setFormData(prev => ({ ...prev, checkedBy: userEmail }));
    }
  }, [userEmail, formData.checkedBy]);

  const requiredFields = [
    'panelStartDate', 'panelMoNumber', 'serialNumber'
  ];

  // Check for failure tag on mount
  useEffect(() => {
    (async () => {
      const failTag = await get('assembly-release-failure');
      if (failTag) {
        setShowFailureTag(true);
        setFailureField(failTag);
      }
    })();
  }, []);

  useEffect(() => {
    if (!locked) {
      setLastUpdated(new Date().toLocaleString());
    }
  }, [formData]);

  const calculateProgress = () => {
    const completedFields = requiredFields.filter(field => formData[field as keyof typeof formData].trim() !== '');
    return Math.round((completedFields.length / requiredFields.length) * 100);
  };

  useEffect(() => {
    (async () => {
      const dataKey = `assembly-release-data-${userEmail}-${qrCode}`;
      const progressKey = `assembly-release-progress-${userEmail}-${qrCode}`;
      await set(dataKey, formData);
      await set(progressKey, calculateProgress());
    })();
    onProgressUpdate(calculateProgress());
  }, [formData, onProgressUpdate]);

  // Load from IndexedDB
  useEffect(() => {
    (async () => {
      const dataKey = `assembly-release-data-${userEmail}-${qrCode}`;
      const savedData = await get(dataKey);
      if (savedData) {
        setFormData(prev => {
          const checkedBy = savedData.checkedBy && savedData.checkedBy.trim() !== '' ? savedData.checkedBy : userEmail;
          return { ...savedData, checkedBy };
        });
        if (savedData.timestamp) setTimestamp(savedData.timestamp);
        if (savedData.lastUpdated) setLastUpdated(savedData.lastUpdated);
      } else {
        setFormData(prev => ({ ...prev, checkedBy: userEmail }));
      }
    })();
  }, [userEmail, qrCode]);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleGenerateTimestamp = () => {
    setTimestamp(new Date().toLocaleString());
  };

  const getMumbaiTime = () => {
    const now = new Date();
    const mumbaiDate = toZonedTime(now, 'Asia/Kolkata');
    return format(mumbaiDate, 'yyyy-MM-dd HH:mm:ss');
  };

  const validateFields = () => {
    for (const field of requiredFields) {
      if (!formData[field as keyof typeof formData] || formData[field as keyof typeof formData].trim() === '') {
        return field;
      }
    }
    return null;
  };

  const handleSubmit = async () => {
    const failedField = validateFields();
    if (failedField) {
      const failureKey = `assembly-release-failure-${userEmail}-${qrCode}`;
      await set(failureKey, failedField);
      setShowFailureTag(true);
      setFailureField(failedField);
      toast({
        title: 'Submission Failed',
        description: `Failed in Assembly & Release at the ${failedField.replace(/([A-Z])/g, ' $1')}`,
        style: { background: '#fee2e2', color: '#b91c1c' },
      });
      return;
    }
    // All fields filled, clear failure tag
    const failureKey = `assembly-release-failure-${userEmail}-${qrCode}`;
    await set(failureKey, '');
    setShowFailureTag(false);
    setFailureField('');

    // Set timestamp and save the complete data object
    const now = new Date().toISOString();
    setTimestamp(now); // Update state for UI/autosave
    setLastUpdated(now); // Set as submitted at

    const dataToSave = {
      ...formData,
      timestamp: now,
      lastUpdated: now,
    };
    const dataKey = `assembly-release-data-${userEmail}-${qrCode}`;
    await set(dataKey, dataToSave);

    // Screenshot
    if (sectionRef.current) {
      const canvas = await html2canvas(sectionRef.current);
      const imgData = canvas.toDataURL('image/png');
      const screenshotKey = `assembly-release-screenshot-${userEmail}-${qrCode}`;
      await set(screenshotKey, imgData);
    }
    toast({
      title: 'Submission Successful',
      description: 'Assembly & Release section submitted and saved!',
      style: { background: '#dcfce7', color: '#166534' },
    });
    if (onSubmit) onSubmit();
  };

  const handleSaveAndComplete = async () => {
    // Save data as normal
    const dataKey = `assembly-release-data-${userEmail}-${qrCode}`;
    const progressKey = `assembly-release-progress-${userEmail}-${qrCode}`;
    await set(dataKey, formData);
    await set(progressKey, calculateProgress());
    toast({ title: 'Saved', description: 'Data saved successfully. Redirecting to login...', style: { background: '#dcfce7', color: '#166534' } });
    setTimeout(() => navigate('/'), 1000);
  };

  return (
    <div className="space-y-6 max-w-[75%] w-3/4 mx-auto" ref={sectionRef}>
      <Card className="shadow-card bg-gradient-card p-8 pt-6 pb-6 mb-0 mt-0">
        <CardHeader className="pb-2 pt-2 mb-0 mt-0">
          <CardTitle className="flex items-center space-x-2 text-lg">
            <Package className="h-5 w-5 text-primary" />
            <span>Assembly and Release Checklist</span>
          </CardTitle>
          <CardDescription className="mt-0 mb-2">
            Complete MO information and panel details for production tracking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 p-2 pt-0 pb-0">
          {showFailureTag && failureField && (
            <div className="mb-2">
              <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold">
                Failed in Assembly & Release at the {failureField.replace(/([A-Z])/g, ' $1')}
              </span>
            </div>
          )}
          <div className="flex flex-col md:flex-row gap-2">
            {/* Left column: Main fields */}
            <div className="flex-1 space-y-1">
              {/* Panel Information Section */}
              <div>
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <Package className="h-4 w-4 text-primary" />
                  <span>MO and Panel Information</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  <div className="space-y-1">
                    <Label htmlFor="panelStartDate" className="text-sm">Panel Start Date *</Label>
                    <Input
                      id="panelStartDate"
                      type="date"
                      value={formData.panelStartDate}
                      onChange={(e) => handleInputChange('panelStartDate', e.target.value)}
                      className={`h-9 text-sm ${formData.panelStartDate ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="panelMoNumber" className="text-sm">Panel MO# *</Label>
                    <Input
                      id="panelMoNumber"
                      value={formData.panelMoNumber}
                      onChange={(e) => handleInputChange('panelMoNumber', e.target.value)}
                      placeholder="Enter panel MO#"
                      className={`h-9 text-sm ${formData.panelMoNumber ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="serialNumber" className="text-sm">Serial Label *</Label>
                    <Input
                      id="serialNumber"
                      value={formData.serialNumber}
                      onChange={(e) => handleInputChange('serialNumber', e.target.value)}
                      placeholder="Enter serial number"
                      className={`h-9 text-sm ${formData.serialNumber ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}
                      disabled={locked}
                    />
                  </div>
                </div>
              </div>
            </div>
            {/* Right column: Verification */}
            <div className="flex-1 space-y-1">
              {/* Verification Section */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <User className="h-4 w-4 text-primary" />
                  <span>Verification</span>
                </h3>
                <div className="space-y-1">
                  <Label htmlFor="checkedBy" className="text-sm">Checked By *</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="checkedBy"
                      value={formData.checkedBy}
                      onChange={(e) => handleInputChange('checkedBy', e.target.value)}
                      placeholder="Enter inspector name"
                      className={`h-9 text-sm ${formData.checkedBy ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}
                      disabled={locked}
                    />
                    <button
                      type="button"
                      className="px-3 py-2 rounded bg-muted text-xs font-mono border border-[color:var(--border)] cursor-not-allowed"
                      disabled
                    >
                      {getMumbaiTime()}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Progress Display */}
          <div className="bg-muted/50 p-2 rounded">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Section Progress:</span>
              <span className="text-sm font-bold text-primary">{calculateProgress()}%</span>
            </div>
          </div>
          {/* Submit Button with Confirmation Dialog */}
          <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <AlertDialogTrigger asChild>
              <div className="flex justify-end pt-2 gap-2">
                <Button type="button" className="bg-primary text-white" onClick={() => setDialogOpen(true)} disabled={locked}>
                  Submit
                </Button>
                <Button type="button" variant="outline" onClick={handleSaveAndComplete} disabled={locked}>
                  Save & Complete
                </Button>
              </div>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm Submission</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to submit this section? You can edit before submitting.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel asChild>
                  <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={locked}>Edit</Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <Button onClick={() => { setDialogOpen(false); handleSubmit(); }} disabled={locked}>Submit</Button>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
};

export default AssemblyReleaseChecklist;