
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { CheckSquare, User, Clock } from 'lucide-react';
import { useFieldValidation } from '@/hooks/useFieldValidation';
import html2canvas from 'html2canvas';
import { set, get } from 'idb-keyval';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRef } from 'react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

interface AssemblyChecksProps {
  onProgressUpdate: (progress: number) => void;
  userEmail?: string;
  qrCode?: string;
  onValidationUpdate?: (errors: string[]) => void;
  locked?: boolean;
  onSubmit?: () => void;
}

interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

const AssemblyChecks: React.FC<AssemblyChecksProps> = ({ onProgressUpdate, userEmail = 'admin@gmail.com', qrCode = '', onValidationUpdate, locked = false, onSubmit }) => {
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'glassClean', label: 'Glass clean/smooth side down', checked: false },
    { id: 'solderJoints', label: 'Solder Joints', checked: false },
    { id: 'stringSpacing', label: 'String Spacing', checked: false },
    { id: 'polarity', label: 'Polarity', checked: false },
    { id: 'nubsTrimmed', label: 'Nubs Trimmed', checked: false },
    { id: 'insulation', label: 'Insulation', checked: false },
  ]);

  const [checkedBy, setCheckedBy] = useState(userEmail);
  const [timestamp, setTimestamp] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showFailureTag, setShowFailureTag] = useState(false);
  const [failureField, setFailureField] = useState<string>('');
  const sectionRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [lastUpdated, setLastUpdated] = useState<string>("");

  // Replace all set/get keys:
  // Example:
  // await set('assembly-checks-data', data);
  // becomes:
  // const dataKey = `assembly-checks-data-${userEmail}-${qrCode}`;
  // await set(dataKey, data);

  // In all set/get calls:
  const dataKey = `assembly-checks-data-${userEmail}-${qrCode}`;
  const progressKey = `assembly-checks-progress-${userEmail}-${qrCode}`;
  const failureKey = `assembly-checks-failure-${userEmail}-${qrCode}`;
  const timestampKey = `assembly-checks-timestamp-${userEmail}-${qrCode}`;
  const screenshotKey = `assembly-checks-screenshot-${userEmail}-${qrCode}`;

  // Validation rules
  const validationRules = [
    { field: 'checkedBy', required: true, label: 'Checked By' },
    ...checklist.map(item => ({ field: item.id, required: true, label: item.label }))
  ];

  const validationData = {
    checkedBy,
    ...checklist.reduce((acc, item) => ({
      ...acc,
      [item.id]: item.checked
    }), {})
  };

  const { validationErrors, getFieldClassName, isValid } = useFieldValidation({
    rules: validationRules,
    data: validationData,
    sectionName: 'Assembly Checks'
  });

  // Update parent with validation errors
  useEffect(() => {
    if (onValidationUpdate) {
      onValidationUpdate(validationErrors);
    }
  }, [validationErrors, onValidationUpdate]);

  // Check for failure tag on mount
  useEffect(() => {
    (async () => {
      const failTag = await get(failureKey);
      if (failTag) {
        setShowFailureTag(true);
        setFailureField(failTag);
      }
    })();
  }, []);

  // Save to IndexedDB
  useEffect(() => {
    (async () => {
      const data = {
        checklist,
        checkedBy,
        timestamp,
        lastUpdated: new Date().toISOString()
      };
      await set(dataKey, data);
      await set(progressKey, calculateProgress());
    })();
    onProgressUpdate(calculateProgress());
  }, [checklist, checkedBy, timestamp, onProgressUpdate]);

  // Load from IndexedDB
  useEffect(() => {
    (async () => {
      const savedData = await get(dataKey);
      if (savedData) {
        if (savedData.checklist) setChecklist(savedData.checklist);
        if (savedData.checkedBy) setCheckedBy(savedData.checkedBy);
        if (savedData.timestamp) setTimestamp(savedData.timestamp);
      }
    })();
  }, [dataKey]);

  // Auto-fill with user email when userEmail prop changes
  useEffect(() => {
    if (userEmail && !checkedBy) {
      setCheckedBy(userEmail);
    }
  }, [userEmail, checkedBy]);

  const calculateProgress = () => {
    const checkedItems = checklist.filter(item => item.checked).length;
    const totalItems = checklist.length;
    return Math.round((checkedItems / totalItems) * 100);
  };

  useEffect(() => {
    onProgressUpdate(calculateProgress());
  }, [checklist, checkedBy, onProgressUpdate]);

  const handleCheckboxChange = (id: string, checked: boolean) => {
    setChecklist(prev => 
      prev.map(item => 
        item.id === id ? { ...item, checked } : item
      )
    );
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
    if (!checkedBy.trim()) return 'Checked By';
    for (const item of checklist) {
      if (!item.checked) return item.label;
    }
    return null;
  };

  const handleSubmit = async () => {
    const failedField = validateFields();
    if (failedField) {
      await set(failureKey, failedField);
      setShowFailureTag(true);
      setFailureField(failedField);
      toast({
        title: 'Submission Failed',
        description: `Failed in Assembly Checks at the ${failedField}`,
        style: { background: '#fee2e2', color: '#b91c1c' },
      });
      return;
    }
    // All fields filled, clear failure tag
    await set(failureKey, '');
    setShowFailureTag(false);
    setFailureField('');
    
    // Set timestamp and trigger save via useEffect
    const now = new Date().toISOString();
    setTimestamp(now);
    setLastUpdated(new Date().toLocaleString());

    // Screenshot
    if (sectionRef.current) {
      const canvas = await html2canvas(sectionRef.current);
      const imgData = canvas.toDataURL('image/png');
      await set(screenshotKey, imgData);
    }
    toast({
      title: 'Submission Successful',
      description: 'Assembly Checks section submitted and saved!',
      style: { background: '#dcfce7', color: '#166534' },
    });
    if (onSubmit) onSubmit();
  };

  return (
    <div className="space-y-6 max-w-[75%] w-3/4 mx-auto" ref={sectionRef}>
      <Card className="shadow-card bg-gradient-card p-8 pt-6 pb-6 mb-0 mt-0">
        <CardHeader className="pb-2 pt-2 mb-0 mt-0">
          <CardTitle className="flex items-center space-x-2 text-lg">
            {/* icon and title */}
            <CheckSquare className="h-5 w-5 text-primary" />
            <span className="text-black">Assembly Checks</span>
            {isValid && (
              <div className="ml-auto text-green-600 text-sm font-medium flex items-center">
                <span className="mr-1">✓</span> Complete
              </div>
            )}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Verify all assembly requirements are met before proceeding
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 p-2">
          <div className="flex flex-col md:flex-row gap-2">
            {/* Left column: Checklist */}
            <div className="flex-1 space-y-1">
              {/* Assembly Checklist */}
              <div>
                <h3 className="text-base font-semibold">Assembly Requirements</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {checklist.map((item) => (
                    <div key={item.id} className={`flex items-center space-x-2 p-2 border-2 rounded-xl hover:shadow-md transition-all duration-200 ${
                      item.checked 
                        ? 'border-green-300 bg-green-50 shadow-sm' 
                        : 'border-red-300 bg-red-50'
                    }`}>
                      <Checkbox
                        id={item.id}
                        checked={item.checked}
                        onCheckedChange={(checked) => handleCheckboxChange(item.id, checked as boolean)}
                        className="h-4 w-4"
                        disabled={locked}
                      />
                      <Label htmlFor={item.id} className={`flex-1 cursor-pointer font-medium text-sm ${item.checked ? 'line-through text-green-700' : 'text-solar-800'}`}>{item.label}</Label>
                      {item.checked ? (
                        <div className="text-green-600 font-bold"> </div>
                      ) : (
                        <div className="text-red-600 font-bold"> </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Right column: Verification */}
            <div className="flex-1 space-y-1">
              {/* Verification Section */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <User className="h-4 w-4 text-solar-600" />
                  <span>Verification</span>
                </h3>
                <div className="space-y-1">
                  <Label htmlFor="checkedBy" className="text-sm">Checked By *</Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="checkedBy"
                      value={checkedBy}
                      onChange={(e) => setCheckedBy(e.target.value)}
                      placeholder="Enter inspector email"
                      className={`transition-all duration-200 h-9 text-sm ${getFieldClassName('checkedBy')} ${
                        checkedBy ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
                      }`}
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
          {/* Progress Summary */}
          <div className="bg-gradient-to-r from-solar-50 to-solar-100 p-2 rounded-xl border border-solar-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-lg font-semibold text-solar-900">Checklist Progress:</span>
              <span className={`text-lg font-bold ${isValid ? 'text-green-600' : 'text-solar-600'}`}>{calculateProgress()}%</span>
            </div>
            <div className="flex items-center justify-between text-sm text-solar-600 mb-3">
              <span>Completed: {checklist.filter(item => item.checked).length}/{checklist.length} checks</span>
              <span>Inspector: {checkedBy || 'Not assigned'}</span>
            </div>
            <div className="w-full bg-solar-200 rounded-full h-2 mb-4">
              <div 
                className={`h-2 rounded-full transition-all duration-300 ${
                  isValid ? 'bg-green-500' : 'bg-solar-500'
                }`}
                style={{ width: `${calculateProgress()}%` }}
              ></div>
            </div>
            {/* Only show missing required fields after failed submit */}
            {showFailureTag && validationErrors.length > 0 && (
              <div className="mt-4 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                <p className="text-sm text-red-800 font-semibold mb-2">Missing Required Fields:</p>
                <ul className="text-sm text-red-700 space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index} className="flex items-center">
                      <span className="mr-2">  </span>
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {/* Submit Button with Confirmation Dialog */}
          <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <AlertDialogTrigger asChild>
              <div className="flex justify-end pt-2">
                <Button type="button" className="bg-primary text-white" onClick={() => setDialogOpen(true)} disabled={locked}>
                  Submit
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

export default AssemblyChecks;
