import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Loader2, User, Save, Mail, Mic, Tags, Plus, Trash2, Bell } from 'lucide-react';
import { useTheme } from "next-themes";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NotificationToggle } from '@/components/notifications/BrowserNotifications';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
      full_name: '',
      email: '',
      phone: '',
      address: '',
      job_title: '',
      skills: '',
      availability_status: 'available'
  });
  const [newContextName, setNewContextName] = useState('');

  const { data: contexts } = useQuery({
    queryKey: ['contexts'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Context.filter({ created_by: user.email });
    },
  });

  const createContextMutation = useMutation({
    mutationFn: (data) => base44.entities.Context.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contexts'] });
      setNewContextName('');
      toast.success('Context created');
    },
  });

  const deleteContextMutation = useMutation({
    mutationFn: (id) => base44.entities.Context.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contexts'] });
      toast.success('Context deleted');
    },
  });

  useEffect(() => {
      const loadUser = async () => {
          try {
              const currentUser = await base44.auth.me();
              setUser(currentUser);
              setFormData({
                  full_name: currentUser.full_name || '',
                  email: currentUser.email || '',
                  phone: currentUser.phone || '',
                  address: currentUser.address || '',
                  job_title: currentUser.job_title || '',
                  skills: currentUser.skills ? currentUser.skills.join(', ') : '',
                  availability_status: currentUser.availability_status || 'available'
              });
          } catch (e) {
              console.error(e);
          } finally {
              setLoading(false);
          }
      };
      loadUser();
  }, []);

  const handleSaveProfile = async () => {
      setSaving(true);
      try {
          const skillsArray = formData.skills.split(',').map(s => s.trim()).filter(Boolean);
          // Note: full_name and email are usually read-only in base44 auth unless updated via specific endpoint,
          // but assuming we can update extended profile fields.
          await base44.auth.updateMe({
              // full_name: formData.full_name, // Typically handled by auth provider
              // email: formData.email,
              phone: formData.phone,
              address: formData.address,
              job_title: formData.job_title,
              skills: skillsArray,
              availability_status: formData.availability_status
          });
          toast.success("Profile updated successfully");
      } catch (e) {
          console.error(e);
          toast.error("Failed to update profile");
      } finally {
          setSaving(false);
      }
  };

  if (loading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your preferences and profile.</p>
      </div>

      <Card>
          <CardHeader>
              <CardTitle className="flex items-center gap-2"><User className="w-5 h-5" /> Profile & Skills</CardTitle>
              <CardDescription>
                  Help the AI understand your role and skills for better task assignment.
              </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="grid gap-2">
                      <Label htmlFor="full_name">Full Name</Label>
                      <Input 
                          id="full_name" 
                          value={formData.full_name}
                          onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                      />
                  </div>
                  <div className="grid gap-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                          id="email" 
                          value={formData.email}
                          onChange={(e) => setFormData({...formData, email: e.target.value})}
                      />
                  </div>
                  <div className="grid gap-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input 
                          id="phone" 
                          placeholder="+1 234 567 890"
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      />
                  </div>
                  <div className="grid gap-2">
                      <Label htmlFor="address">Address</Label>
                      <Input 
                          id="address" 
                          placeholder="123 Done St, Productivity City"
                          value={formData.address}
                          onChange={(e) => setFormData({...formData, address: e.target.value})}
                      />
                  </div>
              </div>

              <Separator />

              <div className="grid gap-2">
                  <Label htmlFor="job_title">Job Title / Role</Label>
                  <Input 
                      id="job_title" 
                      placeholder="e.g. Frontend Developer"
                      value={formData.job_title}
                      onChange={(e) => setFormData({...formData, job_title: e.target.value})}
                  />
              </div>
              <div className="grid gap-2">
                  <Label htmlFor="skills">Skills (comma separated)</Label>
                  <Input 
                      id="skills" 
                      placeholder="e.g. React, Node.js, Design"
                      value={formData.skills}
                      onChange={(e) => setFormData({...formData, skills: e.target.value})}
                  />
              </div>
              <div className="grid gap-2">
                  <Label htmlFor="status">Availability</Label>
                  <Select 
                      value={formData.availability_status} 
                      onValueChange={(val) => setFormData({...formData, availability_status: val})}
                  >
                      <SelectTrigger id="status">
                          <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="busy">Busy</SelectItem>
                          <SelectItem value="out_of_office">Out of Office</SelectItem>
                      </SelectContent>
                  </Select>
              </div>
              <Button onClick={handleSaveProfile} disabled={saving} className="mt-2">
                  {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Save className="w-4 h-4 mr-2" /> Save Profile
              </Button>
          </CardContent>
      </Card>

      <Card>
          <CardHeader>
              <CardTitle>Contexts</CardTitle>
              <CardDescription>Manage your GTD contexts and tags</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <div className="flex gap-2">
                  <Input 
                      placeholder="New Context Name (e.g. @phone, @home)"
                      value={newContextName}
                      onChange={(e) => setNewContextName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && newContextName && createContextMutation.mutate({ name: newContextName })}
                  />
                  <Button 
                      onClick={() => createContextMutation.mutate({ name: newContextName })}
                      disabled={!newContextName || createContextMutation.isPending}
                  >
                      <Plus className="w-4 h-4" />
                  </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                  {contexts?.map(context => (
                      <div key={context.id} className="flex items-center gap-1 bg-secondary px-3 py-1 rounded-full text-sm">
                          <Tags className="w-3 h-3 text-muted-foreground" />
                          <span>{context.name}</span>
                          <button 
                              onClick={() => deleteContextMutation.mutate(context.id)}
                              className="ml-1 text-muted-foreground hover:text-destructive"
                          >
                              <Trash2 className="w-3 h-3" />
                          </button>
                      </div>
                  ))}
                  {contexts?.length === 0 && (
                      <p className="text-sm text-muted-foreground italic">No contexts defined.</p>
                  )}
              </div>
          </CardContent>
      </Card>

      <Card>
          <CardHeader>
              <CardTitle>General</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                      <Label>Dark Mode</Label>
                      <p className="text-sm text-muted-foreground">Adjust the appearance of the app</p>
                  </div>
                  <Switch 
                      checked={theme === 'dark'} 
                      onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} 
                  /> 
              </div>
              <Separator />
              <NotificationToggle />
              <Separator />
              <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                      <Label>Sound Effects</Label>
                      <p className="text-sm text-muted-foreground">Play sounds when completing tasks</p>
                  </div>
                  <Switch defaultChecked />
              </div>
          </CardContent>
      </Card>

      <Card>
          <CardHeader>
              <CardTitle>AI Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
               <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                      <Label>Auto-Organize Tasks</Label>
                      <p className="text-sm text-muted-foreground">Automatically categorize and tag new tasks with AI</p>
                  </div>
                  <Switch defaultChecked />
              </div>
              <Separator />
               <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                      <Label>Auto-Suggest Priority</Label>
                      <p className="text-sm text-muted-foreground">AI suggests priority based on deadlines</p>
                  </div>
                  <Switch defaultChecked />
              </div>
          </CardContent>
      </Card>

      <Card>
          <CardHeader>
              <CardTitle>Integrations</CardTitle>
              <CardDescription>Connect 123Done with your workflow</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
              <div className="space-y-4">
                  <div className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="bg-primary/10 p-2 rounded-full">
                          <Mail className="w-5 h-5 text-primary" />
                      </div>
                      <div className="space-y-1 flex-1">
                          <h4 className="font-medium">Email to Task</h4>
                          <p className="text-sm text-muted-foreground">Forward emails to create tasks automatically.</p>
                          <div className="mt-2 p-2 bg-muted rounded text-xs font-mono select-all">
                              {user ? `task+${user.id}-${user.id?.substring(0,8)}@123done.ai` : 'Loading...'}
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1">
                              *Demo address. In a real app, this would be your unique inbound address.
                          </p>
                      </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="bg-primary/10 p-2 rounded-full">
                          <Mic className="w-5 h-5 text-primary" />
                      </div>
                      <div className="space-y-1 flex-1">
                          <h4 className="font-medium">"Hey Siri, Remind me..."</h4>
                          <p className="text-sm text-muted-foreground">Create tasks using Siri Shortcuts.</p>
                          <Button variant="outline" size="sm" className="mt-2" onClick={() => window.open('/functions/createTaskFromSiri', '_blank')}>
                              View Shortcut Endpoint
                          </Button>
                          <p className="text-[10px] text-muted-foreground mt-1">
                              Setup a "Get Contents of URL" shortcut pointing to the endpoint.
                          </p>
                      </div>
                  </div>
              </div>
          </CardContent>
      </Card>
    </div>
  );
}