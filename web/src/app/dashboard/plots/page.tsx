'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Plot, Crop } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Plus, Cpu, Trash2, Wifi, WifiOff, Pencil, X, Check } from 'lucide-react';

export default function PlotsPage() {
  const [plots, setPlots]   = useState<Plot[]>([]);
  const [crops, setCrops]   = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const [p, c] = await Promise.all([api.get('/plots'), api.get('/crops')]);
    setPlots(p.data.plots);
    setCrops(c.data.crops);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  if (loading) return <div className="p-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-4xl w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Plots</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your garden plots and devices</p>
        </div>
        <Button className="bg-green-600 hover:bg-green-700" onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" /> New plot
        </Button>
      </div>

      {showForm && (
        <CreatePlotForm crops={crops} onCreated={() => { setShowForm(false); load(); }} onCancel={() => setShowForm(false)} />
      )}

      {plots.length === 0 && !showForm ? (
        <div className="text-center py-16 text-muted-foreground border rounded-xl bg-gray-50">
          <p className="font-medium">No plots yet.</p>
          <p className="text-sm mt-1">Click "New plot" to create your first garden plot.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {plots.map((plot) => (
            <PlotCard key={plot.id} plot={plot} crops={crops} onChanged={load} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Create Plot Form ───────────────────────────────────────────────────────

function CreatePlotForm({ crops, onCreated, onCancel }: {
  crops: Crop[];
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ name: '', location: '', areaSqm: '', cropId: '' });
  const [saving, setSaving] = useState(false);

  function set(k: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/plots', {
        name: form.name,
        location: form.location || undefined,
        areaSqm: form.areaSqm ? Number(form.areaSqm) : undefined,
        cropId: form.cropId || undefined,
      });
      toast.success('Plot created');
      onCreated();
    } catch {
      toast.error('Failed to create plot');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-green-200 bg-green-50/40">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">New plot</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Name *</Label>
            <Input placeholder="Bed A" value={form.name} onChange={set('name')} required />
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Input placeholder="North garden" value={form.location} onChange={set('location')} />
          </div>
          <div className="space-y-1.5">
            <Label>Area (m²)</Label>
            <Input type="number" min="0" step="0.1" placeholder="10" value={form.areaSqm} onChange={set('areaSqm')} />
          </div>
          <div className="space-y-1.5">
            <Label>Crop</Label>
            <Select value={form.cropId} onValueChange={(v) => setForm((f) => ({ ...f, cropId: v ?? '' }))}>
              <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {crops.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 flex gap-2 justify-end">
            <Button type="button" variant="ghost" onClick={onCancel}><X className="h-4 w-4 mr-1" /> Cancel</Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={saving}>
              <Check className="h-4 w-4 mr-1" /> {saving ? 'Saving…' : 'Create'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ─── Plot Card ──────────────────────────────────────────────────────────────

function PlotCard({ plot, crops, onChanged }: { plot: Plot; crops: Crop[]; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [showDeviceForm, setShowDeviceForm] = useState(false);
  const [editForm, setEditForm] = useState({ name: plot.name, location: plot.location ?? '', areaSqm: String(plot.areaSqm ?? ''), cropId: plot.cropId ?? '' });
  const [deviceForm, setDeviceForm] = useState({ deviceId: '', name: '' });
  const [saving, setSaving] = useState(false);

  async function saveEdit() {
    setSaving(true);
    try {
      await api.patch(`/plots/${plot.id}`, {
        name: editForm.name,
        location: editForm.location || undefined,
        areaSqm: editForm.areaSqm ? Number(editForm.areaSqm) : undefined,
        cropId: editForm.cropId || undefined,
      });
      toast.success('Plot updated');
      setEditing(false);
      onChanged();
    } catch { toast.error('Update failed'); }
    finally { setSaving(false); }
  }

  async function deletePlot() {
    if (!confirm(`Delete plot "${plot.name}"? This will remove all its data.`)) return;
    try {
      await api.delete(`/plots/${plot.id}`);
      toast.success('Plot deleted');
      onChanged();
    } catch { toast.error('Delete failed'); }
  }

  async function registerDevice(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/plots/${plot.id}/device`, deviceForm);
      toast.success('Device registered');
      setShowDeviceForm(false);
      onChanged();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Failed';
      toast.error(msg);
    } finally { setSaving(false); }
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Name</Label>
                  <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Location</Label>
                  <Input value={editForm.location} onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Area (m²)</Label>
                  <Input type="number" value={editForm.areaSqm} onChange={(e) => setEditForm((f) => ({ ...f, areaSqm: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Crop</Label>
                  <Select value={editForm.cropId} onValueChange={(v) => setEditForm((f) => ({ ...f, cropId: v ?? '' }))}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {crops.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <>
                <h3 className="font-semibold text-base">{plot.name}</h3>
                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                  {plot.location && <span>{plot.location}</span>}
                  {plot.areaSqm && <span>{plot.areaSqm} m²</span>}
                  {plot.crop && (
                    <Badge variant="outline" className="text-green-700 border-green-300 bg-green-50">
                      {plot.crop.name}
                    </Badge>
                  )}
                </div>
              </>
            )}
          </div>
          <div className="flex gap-1 shrink-0">
            {editing ? (
              <>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}><X className="h-4 w-4" /></Button>
                <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={saveEdit} disabled={saving}>
                  <Check className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={deletePlot}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        <Separator />

        {/* Device section */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          {plot.device ? (
            <div className="flex flex-wrap items-center gap-2 text-sm min-w-0">
              <Cpu className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="font-medium">{plot.device.name}</span>
              <span className="text-muted-foreground font-mono text-xs truncate max-w-[180px]">{plot.device.deviceId}</span>
              <Badge
                variant="outline"
                className={plot.device.status === 'ONLINE'
                  ? 'border-green-400 text-green-700 bg-green-50'
                  : 'border-gray-300 text-gray-500'}
              >
                {plot.device.status === 'ONLINE'
                  ? <Wifi className="h-3 w-3 mr-1 inline" />
                  : <WifiOff className="h-3 w-3 mr-1 inline" />}
                {plot.device.status}
              </Badge>
              {plot.device.lastSeen && (
                <span className="text-muted-foreground text-xs">
                  Last seen {new Date(plot.device.lastSeen).toLocaleString()}
                </span>
              )}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Cpu className="h-4 w-4" /> No device registered
            </span>
          )}

          {!plot.device && !showDeviceForm && (
            <Button size="sm" variant="outline" onClick={() => setShowDeviceForm(true)}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Register device
            </Button>
          )}
        </div>

        {showDeviceForm && (
          <form onSubmit={registerDevice} className="flex flex-col sm:flex-row gap-3 sm:items-end pt-1">
            <div className="flex-1 space-y-1">
              <Label className="text-xs">Device ID (MAC / custom)</Label>
              <Input
                placeholder="ESP32-AA:BB:CC:DD:EE:FF"
                value={deviceForm.deviceId}
                onChange={(e) => setDeviceForm((f) => ({ ...f, deviceId: e.target.value }))}
                required
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label className="text-xs">Device name</Label>
              <Input
                placeholder="Sensor Unit 1"
                value={deviceForm.name}
                onChange={(e) => setDeviceForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => setShowDeviceForm(false)}>
              <X className="h-4 w-4" />
            </Button>
            <Button type="submit" size="sm" className="bg-green-600 hover:bg-green-700" disabled={saving}>
              {saving ? '…' : <Check className="h-4 w-4" />}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
