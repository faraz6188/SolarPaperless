import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Zap, User, Clock, Upload, Image as ImageIcon } from 'lucide-react';
import html2canvas from 'html2canvas';
import { set, get } from 'idb-keyval';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRef } from 'react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

interface QualityELChecksProps {
  onProgressUpdate: (progress: number) => void;
  userEmail?: string;
  qrCode?: string;
  locked?: boolean;
  onSubmit?: () => void;
}

interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  note?: string;
}

const QualityELChecks: React.FC<QualityELChecksProps> = ({ onProgressUpdate, userEmail = 'admin@gmail.com', qrCode = '', locked = false, onSubmit }) => {
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'elTested', label: 'EL Tested', checked: false },
    { id: 'barcodeVerified', label: 'Barcode Verified', checked: false },
    { id: 'evaBacksheetAlignment', label: 'EVA and Backsheet Alignment', checked: false },
    { id: 'mirrorExam', label: 'Mirror Examination', checked: false, note: 'N/A for Line 2' },
    { id: 'preLaminationCheck', label: 'Pre-Lamination Double Check', checked: false },
  ]);

  const [checkedBy, setCheckedBy] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [panelImage, setPanelImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showFailureTag, setShowFailureTag] = useState(false);
  const [failureField, setFailureField] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const sectionRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const requiredFields = [
    ...checklist.map(item => item.id),
    'panelImage'
  ];

  // Check for failure tag on mount
  useEffect(() => {
    (async () => {
      const failTag = await get('quality-el-failure');
      if (failTag) {
        setShowFailureTag(true);
        setFailureField(failTag);
      }
    })();
  }, []);

  useEffect(() => {
    if (userEmail && !checkedBy) {
      setCheckedBy(userEmail);
    }
  }, [userEmail, checkedBy]);

  const calculateProgress = () => {
    const checkedItems = checklist.filter(item => item.checked).length;
    const hasImage = !!imagePreview;
    const totalItems = checklist.length + 1;
    const completedItems = checkedItems + (hasImage ? 1 : 0);
    return Math.round((completedItems / totalItems) * 100);
  };

  // Save to IndexedDB
  useEffect(() => {
    (async () => {
      const data = {
        checklist,
        checkedBy,
        timestamp,
        imagePreview
      };
      const dataKey = `quality-el-data-${userEmail}-${qrCode}`;
      await set(dataKey, data);
      const progressKey = `quality-el-progress-${userEmail}-${qrCode}`;
      await set(progressKey, calculateProgress());
    })();
    onProgressUpdate(calculateProgress());
  }, [checklist, checkedBy, timestamp, imagePreview, onProgressUpdate, userEmail, qrCode]);

  // Load from IndexedDB
  useEffect(() => {
    (async () => {
      const dataKey = `quality-el-data-${userEmail}-${qrCode}`;
      const savedData = await get(dataKey);
      if (savedData) {
        if (savedData.checklist) setChecklist(savedData.checklist);
        if (savedData.checkedBy) setCheckedBy(savedData.checkedBy);
        if (savedData.timestamp) setTimestamp(savedData.timestamp);
        if (savedData.imagePreview) setImagePreview(savedData.imagePreview);
      }
    })();
  }, [userEmail, qrCode]);

  useEffect(() => {
    if (!locked) {
      setLastUpdated(new Date().toLocaleString());
    }
  }, [checklist, checkedBy, timestamp, imagePreview, locked]);

  const handleCheckboxChange = (id: string, checked: boolean) => {
    setChecklist(prev => 
      prev.map(item => 
        item.id === id ? { ...item, checked } : item
      )
    );
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPanelImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateTimestamp = () => {
    setTimestamp(new Date().toLocaleString());
  };

  const validateFields = () => {
    for (const item of checklist) {
      if (!item.checked) return item.label;
    }
    if (!imagePreview) return 'Panel Image';
    if (!checkedBy.trim()) return 'Checked By';
    return null;
  };

  const handleSubmit = async () => {
    const failedField = validateFields();
    if (failedField) {
      const failureKey = `quality-el-failure-${userEmail}-${qrCode}`;
      await set(failureKey, failedField);
      setShowFailureTag(true);
      setFailureField(failedField);
      toast({
        title: 'Submission Failed',
        description: `Failed in Quality EL at the ${failedField}`,
        style: { background: '#fee2e2', color: '#b91c1c' },
      });
      return;
    }
    // All fields filled, clear failure tag
    const failureKey = `quality-el-failure-${userEmail}-${qrCode}`;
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
      const screenshotKey = `quality-el-screenshot-${userEmail}-${qrCode}`;
      await set(screenshotKey, imgData);
    }
    toast({
      title: 'Submission Successful',
      description: 'Quality EL section submitted and saved!',
      style: { background: '#dcfce7', color: '#166534' },
    });
    if (onSubmit) onSubmit();
  };

  const getMumbaiTime = () => {
    const now = new Date();
    const mumbaiDate = toZonedTime(now, 'Asia/Kolkata');
    return format(mumbaiDate, 'yyyy-MM-dd HH:mm:ss');
  };

  const getFieldClassName = (fieldId: string) => {
    if (fieldId === 'checkedBy') {
      if (checkedBy) return 'border-green-300 bg-green-50';
      return 'border-red-300 bg-red-50';
    }
    return '';
  };

  return (
    <div className="space-y-6 max-w-[75%] w-3/4 mx-auto" ref={sectionRef}>
      <Card className="shadow-card bg-gradient-card p-8 pt-6 pb-6 mb-0 mt-0">
        <CardHeader className="pb-2 pt-2 mb-0 mt-0">
          <CardTitle className="flex items-center space-x-2 text-lg">
            <Zap className="h-5 w-5 text-primary" />
            <span>Quality and Electroluminescence (EL) Checks</span>
          </CardTitle>
          <CardDescription>
            Perform quality inspections and EL testing procedures
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 p-2">
          {showFailureTag && failureField && (
            <div className="mb-2">
              <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold">
                Failed in Quality EL at the {failureField}
              </span>
            </div>
          )}
          <div className="flex flex-col md:flex-row gap-2">
            {/* Left column: Checklist */}
            <div className="flex-1 space-y-1">
              {/* Quality Checklist */}
              <div>
                <h3 className="text-base font-semibold">Quality Inspections</h3>
                <div className="grid grid-cols-1 gap-1">
                  {checklist.map((item) => (
                    <div key={item.id} className="flex items-center space-x-2 p-2 border rounded hover:bg-muted/50 transition-colors">
                      <Checkbox
                        id={item.id}
                        checked={item.checked}
                        onCheckedChange={(checked) => handleCheckboxChange(item.id, checked as boolean)}
                        disabled={locked}
                        className="h-4 w-4"
                      />
                      <div className="flex-1">
                        <Label htmlFor={item.id} className={`cursor-pointer text-sm ${item.checked ? 'line-through text-muted-foreground' : ''}`}>{item.label}</Label>
                        {item.note && <p className="text-xs text-muted-foreground mt-1">{item.note}</p>}
                      </div>
                      {item.checked && <div className="text-success">✓</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Right column: Verification and Image Upload */}
            <div className="flex-1 space-y-1">
              {/* Panel Image Upload */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  <span>Panel Image Documentation</span>
                </h3>
                <Label htmlFor="panelImage" className="text-sm">Panel Image</Label>
                <div className="border-2 border-dashed border-border rounded p-2 text-center hover:bg-muted/50 transition-colors">
                  <input
                    id="panelImage"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={locked}
                  />
                  <Label htmlFor="panelImage" className="cursor-pointer text-sm">
                    <Upload className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Click to upload panel image</p>
                    {panelImage && <p className="text-xs text-primary mt-1">{panelImage.name}</p>}
                  </Label>
                </div>
                {imagePreview && (
                  <div className="space-y-1">
                    <Label className="text-xs">Image Preview</Label>
                    <div className="border rounded overflow-hidden">
                      <img src={imagePreview} alt="Panel preview" className="w-full h-24 object-cover" />
                    </div>
                  </div>
                )}
              </div>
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
          <div className="bg-muted/50 p-2 rounded">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Section Progress:</span>
              <span className="text-sm font-bold text-primary">{calculateProgress()}%</span>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Completed: {checklist.filter(item => item.checked).length}/{checklist.length} checks</span>
              <span>Image: {panelImage ? 'Uploaded' : 'Pending'}</span>
            </div>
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

export default QualityELChecks;