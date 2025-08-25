import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Shield, User, Clock, Upload, BarChart3 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { set, get } from 'idb-keyval';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRef } from 'react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

interface QualitySafetyChecksProps {
  onProgressUpdate: (progress: number) => void;
  userEmail?: string;
  qrCode?: string;
  locked?: boolean;
  onSubmit?: () => void;
}

interface PowerData {
  wattageOutput: string;
  voc: string;
  isc: string;
  vmp: string;
  imp: string;
  pmax1: string;
  pmax2: string;
  pmax3: string;
  pmax4: string;
}

const QualitySafetyChecks: React.FC<QualitySafetyChecksProps> = ({ onProgressUpdate, userEmail = 'admin@gmail.com', qrCode = '', locked = false, onSubmit }) => {
  const [barcodeVerified, setBarcodeVerified] = useState(false);
  const [powerData, setPowerData] = useState<PowerData>({
    wattageOutput: '',
    voc: '',
    isc: '',
    vmp: '',
    imp: '',
    pmax1: '',
    pmax2: '',
    pmax3: '',
    pmax4: '',
  });
  const [testedBy, setTestedBy] = useState('');
  const [highPotTest, setHighPotTest] = useState('');
  const [elTest, setElTest] = useState('');
  const [highPotCheckedBy, setHighPotCheckedBy] = useState('');
  const [elCheckedBy, setElCheckedBy] = useState('');
  const [ivCurveFile, setIvCurveFile] = useState<File | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showFailureTag, setShowFailureTag] = useState(false);
  const [failureField, setFailureField] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const sectionRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const requiredFields = [
    'wattageOutput', 'voc', 'isc', 'vmp', 'imp', 'pmax1', 'pmax2', 'pmax3', 'pmax4',
    'highPotTest', 'elTest'
  ];

  // Check for failure tag on mount
  useEffect(() => {
    (async () => {
      const failTag = await get('quality-safety-failure');
      if (failTag) {
        setShowFailureTag(true);
        setFailureField(failTag);
      }
    })();
  }, []);

  // Autofill 'Checked By' and 'Timestamp' fields on mount if empty
  useEffect(() => {
    if (userEmail) {
      if (!testedBy) setTestedBy(userEmail);
      if (!highPotCheckedBy) setHighPotCheckedBy(userEmail);
      if (!elCheckedBy) setElCheckedBy(userEmail);
    }
  }, [userEmail, testedBy, highPotCheckedBy, elCheckedBy]);

  const calculateProgress = () => {
    const completedFields = requiredFields.filter(field => {
      if (field.startsWith('pmax')) {
        return powerData[field as keyof PowerData].trim() !== '';
      }
      if (field === 'highPotTest') return highPotTest !== '';
      if (field === 'elTest') return elTest !== '';
      return powerData[field as keyof PowerData]?.trim() !== '';
    });
    
    const barcodePoints = barcodeVerified ? 1 : 0;
    const totalPoints = requiredFields.length + 1;
    const completedPoints = completedFields.length + barcodePoints;
    
    return Math.round((completedPoints / totalPoints) * 100);
  };

  // Save to IndexedDB
  useEffect(() => {
    (async () => {
      const data = {
        barcodeVerified,
        powerData,
        testedBy,
        highPotTest,
        elTest,
        highPotCheckedBy,
        elCheckedBy
      };
      const dataKey = `quality-safety-data-${userEmail}-${qrCode}`;
      await set(dataKey, data);
      const progressKey = `quality-safety-progress-${userEmail}-${qrCode}`;
      await set(progressKey, calculateProgress());
    })();
    onProgressUpdate(calculateProgress());
  }, [barcodeVerified, powerData, testedBy, highPotTest, elTest, highPotCheckedBy, elCheckedBy, onProgressUpdate, userEmail, qrCode]);

  // Load from IndexedDB
  useEffect(() => {
    (async () => {
      const dataKey = `quality-safety-data-${userEmail}-${qrCode}`;
      const savedData = await get(dataKey);
      if (savedData) {
        if (savedData.barcodeVerified !== undefined) setBarcodeVerified(savedData.barcodeVerified);
        if (savedData.powerData) setPowerData(savedData.powerData);
        if (savedData.testedBy) setTestedBy(savedData.testedBy);
        if (savedData.highPotTest) setHighPotTest(savedData.highPotTest);
        if (savedData.elTest) setElTest(savedData.elTest);
        if (savedData.highPotCheckedBy) setHighPotCheckedBy(savedData.highPotCheckedBy);
        if (savedData.elCheckedBy) setElCheckedBy(savedData.elCheckedBy);
      }
    })();
  }, [userEmail, qrCode]);

  useEffect(() => {
    if (!locked) {
      setLastUpdated(new Date().toLocaleString());
    }
  }, [powerData, barcodeVerified, highPotTest, elTest, highPotCheckedBy, elCheckedBy]);

  const handlePowerDataChange = (field: keyof PowerData, value: string) => {
    setPowerData(prev => ({ ...prev, [field]: value }));
  };

  const handleIvCurveUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIvCurveFile(file);
    }
  };

  const validateFields = () => {
    if (!barcodeVerified) return 'Barcode Verified';
    for (const field of requiredFields) {
      if (field.startsWith('pmax')) {
        if (!powerData[field as keyof PowerData] || powerData[field as keyof PowerData].trim() === '') return field;
      } else if (field === 'highPotTest' && !highPotTest) return 'High Pot Test';
      else if (field === 'elTest' && !elTest) return 'EL Test';
      else if (!field.startsWith('pmax') && !['highPotTest','elTest'].includes(field) && (!powerData[field as keyof PowerData] || powerData[field as keyof PowerData].trim() === '')) return field;
    }
    return null;
  };

  const handleSubmit = async () => {
    const failedField = validateFields();
    if (failedField) {
      const failureKey = `quality-safety-failure-${userEmail}-${qrCode}`;
      await set(failureKey, failedField);
      setShowFailureTag(true);
      setFailureField(failedField);
      toast({
        title: 'Submission Failed',
        description: `Failed in Quality & Safety at the ${failedField.replace(/([A-Z])/g, ' $1')}`,
        style: { background: '#fee2e2', color: '#b91c1c' },
      });
      return;
    }
    // All fields filled, clear failure tag
    const failureKey = `quality-safety-failure-${userEmail}-${qrCode}`;
    await set(failureKey, '');
    setShowFailureTag(false);
    setFailureField('');
    // Set timestamp
    const timestampKey = `quality-safety-timestamp-${userEmail}-${qrCode}`;
    const now = new Date().toISOString();
    await set(timestampKey, now);
    // Screenshot
    if (sectionRef.current) {
      const canvas = await html2canvas(sectionRef.current);
      const imgData = canvas.toDataURL('image/png');
      const screenshotKey = `quality-safety-screenshot-${userEmail}-${qrCode}`;
      await set(screenshotKey, imgData);
    }
    toast({
      title: 'Submission Successful',
      description: 'Quality & Safety section submitted and saved!',
      style: { background: '#dcfce7', color: '#166534' },
    });
    if (onSubmit) onSubmit();
  };

  const getMumbaiTime = () => {
    const now = new Date();
    const mumbaiDate = toZonedTime(now, 'Asia/Kolkata');
    return format(mumbaiDate, 'yyyy-MM-dd HH:mm:ss');
  };

  return (
    <div className="space-y-6 max-w-[75%] w-3/4 mx-auto" ref={sectionRef}>
      <Card className="shadow-card bg-gradient-card p-8 pt-6 pb-6 mb-0 mt-0">
        <CardHeader className="pb-2 pt-2 mb-0 mt-0">
          <CardTitle className="flex items-center space-x-2 text-lg">
            <Shield className="h-5 w-5 text-primary" />
            <span>Quality and Safety Checks</span>
          </CardTitle>
          <CardDescription>
            Perform electrical testing and safety verification procedures
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 p-2">
          {showFailureTag && failureField && (
            <div className="mb-2">
              <span className="inline-block bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-semibold">
                Failed in Quality & Safety at the {failureField.replace(/([A-Z])/g, ' $1')}
              </span>
            </div>
          )}
          <div className="flex flex-col md:flex-row gap-2">
            {/* Left column: Checklist and Power Data */}
            <div className="flex-1 space-y-1">
              {/* Barcode Verification */}
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Initial Verification</h3>
                <div className="flex items-center space-x-2 p-2 border rounded">
                  <Checkbox
                    id="barcodeVerified"
                    checked={barcodeVerified}
                    onCheckedChange={(checked) => setBarcodeVerified(checked as boolean)}
                    disabled={locked}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="barcodeVerified" className="cursor-pointer text-sm">
                    Barcode Verified / Sun Simulation
                  </Label>
                </div>
              </div>
              {/* Power Measurements */}
              <div className="space-y-1">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  <span>Electrical Measurements</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-1">
                  <div className="space-y-1">
                    <Label htmlFor="wattageOutput">Wattage Output *</Label>
                    <Input
                      id="wattageOutput"
                      type="number"
                      value={powerData.wattageOutput}
                      onChange={(e) => handlePowerDataChange('wattageOutput', e.target.value)}
                      placeholder="Enter wattage"
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="voc">Voc *</Label>
                    <Input
                      id="voc"
                      type="number"
                      value={powerData.voc}
                      onChange={(e) => handlePowerDataChange('voc', e.target.value)}
                      placeholder="Enter Voc"
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="isc">Isc *</Label>
                    <Input
                      id="isc"
                      type="number"
                      value={powerData.isc}
                      onChange={(e) => handlePowerDataChange('isc', e.target.value)}
                      placeholder="Enter Isc"
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="vmp">Vmp *</Label>
                    <Input
                      id="vmp"
                      type="number"
                      value={powerData.vmp}
                      onChange={(e) => handlePowerDataChange('vmp', e.target.value)}
                      placeholder="Enter Vmp"
                      disabled={locked}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="imp">Imp *</Label>
                    <Input
                      id="imp"
                      type="number"
                      value={powerData.imp}
                      onChange={(e) => handlePowerDataChange('imp', e.target.value)}
                      placeholder="Enter Imp"
                      disabled={locked}
                    />
                  </div>
                </div>
                {/* Pmax Values */}
                <div className="space-y-1">
                  <Label className="text-sm">Pmax Values (4 measurements) *</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((num) => (
                      <Input
                        key={num}
                        type="number"
                        value={powerData[`pmax${num}` as keyof PowerData]}
                        onChange={(e) => handlePowerDataChange(`pmax${num}` as keyof PowerData, e.target.value)}
                        placeholder={`Pmax ${num}`}
                        disabled={locked}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {/* Right column: Safety Tests, Verification, Image Upload */}
            <div className="flex-1 space-y-1">
              {/* Safety Tests */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold">Safety Tests</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  <div className="space-y-1">
                    <div className="space-y-1">
                      <Label htmlFor="highPotTest">High Pot Test *</Label>
                      <Select value={highPotTest} onValueChange={setHighPotTest} disabled={locked}>
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Select result" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pass">Pass</SelectItem>
                          <SelectItem value="fail">Fail</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="highPotCheckedBy">High Pot Checked By *</Label>
                      <Input
                        id="highPotCheckedBy"
                        value={highPotCheckedBy}
                        onChange={(e) => setHighPotCheckedBy(e.target.value)}
                        placeholder="Enter inspector name"
                        disabled={locked}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="space-y-1">
                      <Label htmlFor="elTest">EL Test *</Label>
                      <Select value={elTest} onValueChange={setElTest} disabled={locked}>
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Select result" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pass">Pass</SelectItem>
                          <SelectItem value="fail">Fail</SelectItem>
                          <SelectItem value="na">N/A</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="elCheckedBy">EL Test Checked By *</Label>
                      <Input
                        id="elCheckedBy"
                        value={elCheckedBy}
                        onChange={(e) => setElCheckedBy(e.target.value)}
                        placeholder="Enter inspector name"
                        disabled={locked}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
              {/* Verification Section */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <User className="h-4 w-4 text-primary" />
                  <span>Verification</span>
                </h3>
                <div className="space-y-1">
                  <div className="space-y-1">
                    <Label htmlFor="testedBy">Tested By *</Label>
                    <Input
                      id="testedBy"
                      value={testedBy}
                      onChange={(e) => setTestedBy(e.target.value)}
                      placeholder="Enter tester name"
                      disabled={locked}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="highPotCheckedBy">High Pot Checked By *</Label>
                    <Input
                      id="highPotCheckedBy"
                      value={highPotCheckedBy}
                      onChange={(e) => setHighPotCheckedBy(e.target.value)}
                      placeholder="Enter inspector name"
                      disabled={locked}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="elCheckedBy">EL Test Checked By *</Label>
                    <Input
                      id="elCheckedBy"
                      value={elCheckedBy}
                      onChange={(e) => setElCheckedBy(e.target.value)}
                      placeholder="Enter inspector name"
                      disabled={locked}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              </div>
              {/* IV Curve Upload */}
              <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-2 border-muted-200">
                <Label htmlFor="ivCurve" className="text-sm">IV Curve (Image or Data)</Label>
                <div className="border-2 border-dashed border-border rounded p-2 text-center hover:bg-muted/50 transition-colors">
                  <input
                    id="ivCurve"
                    type="file"
                    accept="image/*,.csv,.txt,.xlsx"
                    onChange={handleIvCurveUpload}
                    className="hidden"
                    disabled={locked}
                  />
                  <Label htmlFor="ivCurve" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Upload IV curve data or image
                    </p>
                    {ivCurveFile && (
                      <p className="text-xs text-primary mt-1">{ivCurveFile.name}</p>
                    )}
                  </Label>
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
            <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div>High Pot: {highPotTest || 'Pending'}</div>
              <div>EL Test: {elTest || 'Pending'}</div>
              <div>IV Curve: {ivCurveFile ? 'Uploaded' : 'Pending'}</div>
              <div>Barcode: {barcodeVerified ? 'Verified' : 'Pending'}</div>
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

export default QualitySafetyChecks;