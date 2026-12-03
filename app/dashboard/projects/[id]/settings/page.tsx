'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Settings, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { ProjectSidebar } from '@/components/ProjectSidebar';
import { UserMenu } from '@/components/UserMenu';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface ProjectMember {
  id: string;
  name: string;
  email: string;
  role: string;
  isOwner: boolean;
}

interface OrgUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

function ProjectSettingsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [token, setToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [orgUsers, setOrgUsers] = useState<OrgUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [pendingRevokeMember, setPendingRevokeMember] = useState<ProjectMember | null>(null);

  const fetchData = useCallback(
    async (authToken: string) => {
      const [projRes, memRes, orgRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`/api/projects/${projectId}/members`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/users', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);
      if (projRes.status === 401) {
        router.replace('/');
        return;
      }
      if (projRes.ok) {
        const p = await projRes.json();
        setProjectName(p.name);
        setProjectDesc(p.description || '');
      }
      if (memRes.ok) setMembers(await memRes.json());
      if (orgRes.ok) setOrgUsers(await orgRes.json());
    },
    [projectId, router]
  );

  useEffect(() => {
    const savedToken = localStorage.getItem('envmgr_token');
    const savedUser = localStorage.getItem('envmgr_user');
    if (!savedToken) {
      router.replace('/');
      return;
    }
    if (savedUser) {
      try {
        setIsAdmin(JSON.parse(savedUser).role === 'admin');
      } catch {
        setIsAdmin(false);
      }
    }
    setToken(savedToken);
    fetchData(savedToken);
  }, [fetchData, router]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !projectName.trim()) return;
    setSettingsSaved(false);
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: projectName.trim(), description: projectDesc.trim() }),
    });
    if (res.ok) {
      setSettingsSaved(true);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedUserId) return;
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId: selectedUserId }),
    });
    if (res.ok) {
      setSelectedUserId('');
      fetchData(token);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!token) return;
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      fetchData(token);
    }
  };

  const availableUsers = orgUsers.filter((u) => !members.some((m) => m.id === u.id));

  return (
    <SidebarProvider>
      <ProjectSidebar projectId={projectId} projectName={projectName} />
      <SidebarInset>
        <header className="h-14 border-b px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <span className="font-semibold">{projectName || 'Project'}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm text-muted-foreground">Settings</span>
          </div>
          <UserMenu />
        </header>

        <main className="flex-1 p-8 w-full space-y-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" />
            Settings
          </h1>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">General</CardTitle>
              <CardDescription>Update your project title and description.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSettings} className="space-y-4 w-full">
                <div className="space-y-2">
                  <Label htmlFor="projTitle">Project Title</Label>
                    <Input
                      id="projTitle"
                      required
                      disabled={!isAdmin}
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="projDesc">Description</Label>
                    <Textarea
                      id="projDesc"
                      disabled={!isAdmin}
                      value={projectDesc}
                      onChange={(e) => setProjectDesc(e.target.value)}
                      placeholder="Optional description"
                      rows={3}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    {isAdmin ? (
                      <Button type="submit">Save Changes</Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Only organization admins can update project settings.
                      </span>
                    )}
                    {settingsSaved && <span className="text-xs text-primary">Saved!</span>}
                  </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Project Access
              </CardTitle>
              <CardDescription>
                Grant or revoke access to this project for organization users.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isAdmin && (
                <form onSubmit={handleAddMember} className="flex gap-3 items-center">
                  <Select
                    value={selectedUserId}
                    onValueChange={(val) => setSelectedUserId(val || '')}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select an organization user...">
                        {(() => {
                          const selected = availableUsers.find((u) => u.id === selectedUserId);
                          return selected
                            ? `${selected.name} (${selected.email})`
                            : 'Select an organization user...';
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button type="submit" disabled={!selectedUserId}>
                    Grant Access
                  </Button>
                </form>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Access</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell>{m.email}</TableCell>
                      <TableCell>
                        <Badge variant={m.isOwner ? 'default' : 'secondary'}>
                          {m.isOwner ? 'Owner' : 'Member'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {isAdmin && !m.isOwner && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setPendingRevokeMember(m)}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Revoke
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      </SidebarInset>
      <ConfirmDialog
        open={!!pendingRevokeMember}
        onOpenChange={(open) => !open && setPendingRevokeMember(null)}
        title="Revoke Project Access"
        description={`Are you sure you want to revoke access for ${pendingRevokeMember?.name} (${pendingRevokeMember?.email})?`}
        confirmLabel="Revoke"
        onConfirm={() => {
          if (pendingRevokeMember) handleRemoveMember(pendingRevokeMember.id);
        }}
      />
    </SidebarProvider>
  );
}

export default function ProjectSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
          Loading settings...
        </div>
      }
    >
      <ProjectSettingsContent />
    </Suspense>
  );
}
