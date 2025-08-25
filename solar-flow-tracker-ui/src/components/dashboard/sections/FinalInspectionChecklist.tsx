import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Eye, User, Clock, Upload, Image as ImageIcon, CheckCircle } from 'lucide-react';
import html2canvas from 'html2canvas';
import { set, get } from 'idb-keyval';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRef } from 'react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

interface FinalInspectionChecklistProps {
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
}

const FinalInspectionChecklist: React.FC<FinalInspectionChecklistProps> = ({ onProgressUpdate, userEmail = 'admin@gmail.com', qrCode = '', locked = false, onSubmit }) => {
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'panelIdLabeling', label: 'Verification of Panel ID and Labeling', checked: false },
    { id: 'lineRibbonSpacing', label: 'Line/Ribbon Spacing', checked: false },
    { id: 'wattageVerification', label: 'Wattage Output Value Verification', checked: false },
    { id: 'busbarInsulation', label: 'Busbar/Insulation', checked: false },
    { id: 'cellIntegrity', label: 'Cell Integrity', checked: false },
    { id: 'jboxInspection', label: 'J-Box Inspection', checked: false },
    { id: 'frameInspection', label: 'Frame Inspection', checked: false },
    { id: 'laminationBacksheet', label: 'Lamination/Backsheet', checked: false },
    { id: 'glassClean', label: 'Glass Clean', checked: false },
  ]);

  const [finalChecklist, setFinalChecklist] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [panelImage, setPanelImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [inspectionCompletedBy, setInspectionCompletedBy] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [panelGrade, setPanelGrade] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showFailureTag, setShowFailureTag] = useState(false);
  const [failureField, setFailureField] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const sectionRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const requiredFields = [
    ...checklist.map(item => item.id),
    'finalChecklist', 'inspectionCompletedBy', 'completionDate', 'panelGrade', 'panelImage'
  ];

  // Check for failure tag on mount
  useEffect(() => {
    (async () => {
      const failTag = await get('final-inspection-failure');
      if (failTag) {
        setShowFailureTag(true);
        setFailureField(failTag);
      }
    })();
  }, []);

  useEffect(() => {
    if (userEmail && !inspectionCompletedBy) {
      setInspectionCompletedBy(userEmail);
    }
  }, [userEmail, inspectionCompletedBy]);

  const calculateProgress = () => {
    const checkedItems = checklist.filter(item => item.checked).length;
    const requiredFieldCount = [finalChecklist, completionDate, panelGrade].filter(field => field.trim() !== '').length;
    const hasImage = !!imagePreview;
    const totalItems = checklist.length + 4; // +3 for required fields, +1 for image
    const completedItems = checkedItems + requiredFieldCount + (hasImage ? 1 : 0);
    return Math.round((completedItems / totalItems) * 100);
  };

  // Save to IndexedDB
  useEffect(() => {
    (async () => {
    const data = {
      checklist,
      finalChecklist,
      timestamp,
      panelImage: imagePreview,
      inspectionCompletedBy,
      completionDate,
      panelGrade
    };
      const dataKey = `final-inspection-data-${userEmail}-${qrCode}`;
      await set(dataKey, data);
      const progressKey = `final-inspection-progress-${userEmail}-${qrCode}`;
      await set(progressKey, calculateProgress());
    })();
    onProgressUpdate(calculateProgress());
  }, [checklist, finalChecklist, timestamp, imagePreview, inspectionCompletedBy, completionDate, panelGrade, onProgressUpdate, userEmail, qrCode]);

  // Load from IndexedDB
  useEffect(() => {
    (async () => {
      const dataKey = `final-inspection-data-${userEmail}-${qrCode}`;
      const savedData = await get(dataKey);
    if (savedData) {
        if (savedData.checklist) setChecklist(savedData.checklist);
        if (savedData.finalChecklist) setFinalChecklist(savedData.finalChecklist);
        if (savedData.timestamp) setTimestamp(savedData.timestamp);
        if (savedData.panelImage) setImagePreview(savedData.panelImage);
        if (savedData.inspectionCompletedBy) setInspectionCompletedBy(savedData.inspectionCompletedBy);
        if (savedData.completionDate) setCompletionDate(savedData.completionDate);
        if (savedData.panelGrade) setPanelGrade(savedData.panelGrade);
      }
    })();
  }, [userEmail, qrCode]);

  useEffect(() => {
    if (!locked) {
      setLastUpdated(new Date().toLocaleString());
    }
  }, [checklist, finalChecklist, timestamp, imagePreview, inspectionCompletedBy, completionDate, panelGrade]);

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

  const getMumbaiTime = () => {
    const now = new Date();
    const mumbaiDate = toZonedTime(now, 'Asia/Kolkata');
    return format(mumbaiDate, 'yyyy-MM-dd HH:mm:ss');
  };

  const allChecklistComplete = checklist.every(item => item.checked);
  const allFieldsComplete = finalChecklist && completionDate && panelGrade;

  const validateFields = () => {
    for (const item of checklist) {
      if (!item.checked) return item.label;
    }
    if (!finalChecklist) return 'Final Checklist';
    if (!completionDate.trim()) return 'Completion Date';
    if (!panelGrade) return 'Panel Grade';
    if (!imagePreview) return 'Panel Image';
    return null;
  };

  const handleSubmit = async () => {
    const failedField = validateFields();
    if (failedField) {
      const failureKey = `final-inspection-failure-${userEmail}-${qrCode}`;
      await set(failureKey, failedField);
      setShowFailureTag(true);
      setFailureField(failedField);
      toast({
        title: 'Submission Failed',
        description: `Failed in Final Inspection at the ${failedField}`,
        style: { background: '#fee2e2', color: '#b91c1c' },
      });
      return;
    }
    // All fields filled, clear failure tag
    const failureKey = `final-inspection-failure-${userEmail}-${qrCode}`;
    await set(failureKey, '');
    setShowFailureTag(false);
    setFailureField('');
    
    // Set timestamp and save the complete data object
    const now = new Date().toISOString();
    setTimestamp(now); // Update state for UI/autosave
    setLastUpdated(now); // Update state for UI/autosave
    
    const dataToSave = {
      checklist,
      finalChecklist,
      timestamp: now,
      panelImage: imagePreview,
      inspectionCompletedBy,
      completionDate,
      panelGrade,
      lastUpdated: now,
    };
    const dataKey = `final-inspection-data-${userEmail}-${qrCode}`;
    await set(dataKey, dataToSave);

    // Screenshot
    if (sectionRef.current) {
      const canvas = await html2canvas(sectionRef.current);
      const imgData = canvas.toDataURL('image/png');
      const screenshotKey = `final-inspection-screenshot-${userEmail}-${qrCode}`;
      await set(screenshotKey, imgData);
    }
    toast({
      title: 'Submission Successful',
      description: 'Final Inspection section submitted and saved!',
      style: { background: '#dcfce7', color: '#166534' },
    });
    if (onSubmit) onSubmit();
  };

  return (
    <div className="space-y-6 max-w-[75%] w-3/4 mx-auto" ref={sectionRef}>
      <Card className="shadow-card bg-gradient-card p-8 pt-6 pb-6 mb-0 mt-0">
        <CardHeader className="pb-2 pt-2 mb-0 mt-0">
          <CardTitle className="flex items-center space-x-2 text-lg">
            <Eye className="h-5 w-5 text-primary" />
            <span>Final Visual Inspection / Checklist and Grading</span>
          </CardTitle>
          <CardDescription>
            Complete final inspection and assign panel grade
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 p-2">
          {showFailureTag && failureField && (
            <div className="mb-2">
              <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold">
                Failed in Final Inspection at the {failureField}
              </span>
            </div>
          )}
          <div className="flex flex-col md:flex-row gap-2">
            {/* Left column: Checklist and Final Decision */}
            <div className="flex-1 space-y-1">
              {/* Final Inspection Checklist */}
              <div>
                <h3 className="text-base font-semibold">Final Inspection Items</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {checklist.map((item) => (
                    <div key={item.id} className="flex items-center space-x-2 p-2 border rounded hover:bg-muted/50 transition-colors">
                      <Checkbox
                        id={item.id}
                        checked={item.checked}
                        onCheckedChange={(checked) => handleCheckboxChange(item.id, checked as boolean)}
                        disabled={locked}
                        className="h-4 w-4"
                      />
                      <Label htmlFor={item.id} className={`flex-1 cursor-pointer text-sm ${item.checked ? 'line-through text-muted-foreground' : ''}`}>{item.label}</Label>
                      {item.checked && <div className="text-success">✓</div>}
                    </div>
                  ))}
                </div>
                {allChecklistComplete && (
                  <div className="flex items-center space-x-2 p-2 bg-success/10 border border-success/20 rounded">
                    <CheckCircle className="h-4 w-4 text-success" />
                    <span className="text-success font-medium text-sm">All inspection items completed!</span>
                  </div>
                )}
              </div>
              {/* Final Checklist Decision */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <div>
                  <Label htmlFor="finalChecklist" className="text-sm">Final Checklist *</Label>
                  <Select value={finalChecklist} onValueChange={setFinalChecklist} disabled={locked}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Select decision" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACC">ACC (Accept)</SelectItem>
                      <SelectItem value="REJ">REJ (Reject)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="panelGrade" className="text-sm">Panel Grade *</Label>
                  <Select value={panelGrade} onValueChange={setPanelGrade} disabled={locked}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Select grade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Grade A</SelectItem>
                      <SelectItem value="B">Grade B</SelectItem>
                      <SelectItem value="C">Grade C</SelectItem>
                      <SelectItem value="D">Grade D (Reject)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            {/* Right column: Image Upload and Completion Details */}
            <div className="flex-1 space-y-1">
              {/* Panel Image Upload */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  <span>Final Panel Image</span>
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
                    <p className="text-xs text-muted-foreground">Upload final panel image</p>
                    {panelImage && <p className="text-xs text-primary mt-1">{panelImage.name}</p>}
                  </Label>
                </div>
                {imagePreview && (
                  <div className="space-y-1">
                    <Label className="text-xs">Image Preview</Label>
                    <div className="border rounded overflow-hidden">
                      <img src={imagePreview} alt="Final panel preview" className="w-full h-24 object-cover" />
                    </div>
                  </div>
                )}
              </div>
              {/* Completion Details */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <User className="h-4 w-4 text-primary" />
                  <span>Completion Details</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="inspectionCompletedBy" className="text-sm">Inspection / Release Completed By *</Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        id="inspectionCompletedBy"
                        value={inspectionCompletedBy}
                        onChange={(e) => setInspectionCompletedBy(e.target.value)}
                        placeholder="Enter inspector name"
                        disabled={locked}
                        className="h-9 text-sm"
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
                  <div>
                    <Label htmlFor="completionDate" className="text-sm">Date *</Label>
                    <Input
                      id="completionDate"
                      type="date"
                      value={completionDate}
                      onChange={(e) => setCompletionDate(e.target.value)}
                      disabled={locked}
                      className="h-9 text-sm"
                    />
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
              <div>Inspections: {checklist.filter(item => item.checked).length}/{checklist.length}</div>
              <div>Decision: {finalChecklist || 'Pending'}</div>
              <div>Grade: {panelGrade || 'Pending'}</div>
              <div>Image: {panelImage ? 'Uploaded' : 'Pending'}</div>
            </div>
            
            {allChecklistComplete && allFieldsComplete && (
              <div className="mt-3 p-3 bg-success/10 border border-success/20 rounded-lg">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  <span className="text-success font-medium">Final inspection complete - Ready for release!</span>
                </div>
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

export default FinalInspectionChecklist;