import { useState, useRef } from "react";
import { getSettings, saveSettings, exportAllData, importAllData } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Download, Upload, Image } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const [settings, setSettings] = useState(getSettings);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  function handleSave() {
    saveSettings(settings);
    toast.success('Settings saved!');
  }

  function handleExport() {
    const data = exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samson-kitchen-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup downloaded!');
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const success = importAllData(reader.result as string);
      if (success) {
        toast.success('Data restored! Refreshing...');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        toast.error('Invalid backup file');
      }
    };
    reader.readAsText(file);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setSettings({ ...settings, logoUrl: dataUrl });
    };
    reader.readAsDataURL(file);
  }

  function removeLogo() {
    setSettings({ ...settings, logoUrl: '' });
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl md:text-3xl font-heading font-bold">Settings</h1>

      {/* Logo Upload */}
      <div className="section-card space-y-4">
        <h2 className="text-lg font-heading font-bold">Company Logo</h2>
        <div className="flex items-center gap-4">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-16 w-auto rounded-lg border border-border object-contain bg-white p-1" />
          ) : (
            <div className="h-16 w-16 rounded-lg border-2 border-dashed border-border flex items-center justify-center">
              <Image className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="space-y-2">
            <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()}>
              <Upload className="h-3 w-3 mr-1" /> Upload Logo
            </Button>
            {settings.logoUrl && (
              <Button variant="outline" size="sm" className="text-destructive ml-2" onClick={removeLogo}>
                Remove
              </Button>
            )}
            <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            <p className="text-xs text-muted-foreground">Shown in PDFs & invoices. PNG recommended.</p>
          </div>
        </div>
      </div>

      <div className="section-card space-y-4">
        <h2 className="text-lg font-heading font-bold">Business Details</h2>
        <div>
          <Label>Business Name</Label>
          <Input value={settings.businessName} onChange={e => setSettings({...settings, businessName: e.target.value})} />
        </div>
        <div>
          <Label>Email</Label>
          <Input value={settings.email} onChange={e => setSettings({...settings, email: e.target.value})} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={settings.phone} onChange={e => setSettings({...settings, phone: e.target.value})} />
        </div>
      </div>

      <div className="section-card space-y-4">
        <h2 className="text-lg font-heading font-bold">Tax Settings</h2>
        <div className="flex items-center justify-between">
          <Label>Enable GST</Label>
          <Switch checked={settings.enableGST} onCheckedChange={v => setSettings({...settings, enableGST: v})} />
        </div>
        {settings.enableGST && (
          <div>
            <Label>GST Percentage (%)</Label>
            <Input type="number" value={settings.gstPercentage} onChange={e => setSettings({...settings, gstPercentage: parseInt(e.target.value) || 0})} />
          </div>
        )}
      </div>

      <div className="section-card space-y-4">
        <h2 className="text-lg font-heading font-bold">WhatsApp Template</h2>
        <Textarea
          value={settings.whatsappTemplate}
          onChange={e => setSettings({...settings, whatsappTemplate: e.target.value})}
          rows={4}
        />
        <p className="text-xs text-muted-foreground">Variables: {'{clientName}'}, {'{eventType}'}, {'{eventDate}'}, {'{total}'}</p>
      </div>

      <Button onClick={handleSave} className="golden-gradient text-primary-foreground border-0">Save Settings</Button>

      {/* Data Backup */}
      <div className="section-card space-y-4">
        <h2 className="text-lg font-heading font-bold">Data Backup</h2>
        <p className="text-sm text-muted-foreground">Export all your data as a JSON file or restore from a previous backup.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" /> Export Backup
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" /> Import Backup
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>
      </div>
    </div>
  );
}
