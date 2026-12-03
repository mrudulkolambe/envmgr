'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound, Layers, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { ProjectSidebar } from '@/components/ProjectSidebar';
import { UserMenu } from '@/components/UserMenu';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Environment {
  id: string;
  name: string;
  description?: string | null;
  projectId: string;
  variables?: { id: string }[];
}

function ProjectEnvironmentsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [token, setToken] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newEnvName, setNewEnvName] = useState('');
  const [newEnvDesc, setNewEnvDesc] = useState('');
  const [search, setSearch] = useState('');
  const [pendingDeleteEnv, setPendingDeleteEnv] = useState<Environment | null>(null);

  const fetchData = useCallback(
    async (authToken: string) => {
      const [projRes, envRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`/api/projects/${projectId}/environments`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);
      if (projRes.status === 401 || envRes.status === 401) {
        router.replace('/');
        return;
      }
      if (projRes.ok) {
        const p = await projRes.json();
        setProjectName(p.name);
      }
      if (envRes.ok) {
        setEnvironments(await envRes.json());
      }
    },
    [projectId, router]
  );

  useEffect(() => {
    const savedToken = localStorage.getItem('envmgr_token');
    if (!savedToken) {
      router.replace('/');
      return;
    }
    setToken(savedToken);
    fetchData(savedToken);
  }, [fetchData, router]);

  const handleCreateEnv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newEnvName.trim()) return;
    const res = await fetch('/api/environments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newEnvName.trim(),
        description: newEnvDesc.trim() || undefined,
        projectId,
      }),
    });
    if (res.ok) {
      setNewEnvName('');
      setNewEnvDesc('');
      setDialogOpen(false);
      fetchData(token);
    }
  };

  const handleDeleteEnv = async (envId: string) => {
    if (!token) return;
    const res = await fetch(`/api/projects/${projectId}/environments/${envId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchData(token);
    }
  };

  const filteredEnvironments = environments.filter((env) =>
    env.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SidebarProvider>
      <ProjectSidebar projectId={projectId} projectName={projectName} />
      <SidebarInset>
        <header className="h-14 border-b px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <SidebarTrigger />
            <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
              Projects
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-semibold">{projectName || 'Project'}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">Environments</span>
          </div>
          <UserMenu />
        </header>

        <main className="flex-1 p-8 w-full space-y-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Layers className="h-6 w-6 text-primary" />
              Environments
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by environment name..."
                className="pl-9"
              />
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger
                render={
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Environment
                  </Button>
                }
              />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Environment</DialogTitle>
                  <DialogDescription>
                    Add a new environment (e.g., staging, production) to {projectName}.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateEnv} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="envName">Environment Name</Label>
                    <Input
                      id="envName"
                      required
                      value={newEnvName}
                      onChange={(e) => setNewEnvName(e.target.value)}
                      placeholder="staging"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="envDesc">Description (optional)</Label>
                    <Textarea
                      id="envDesc"
                      value={newEnvDesc}
                      onChange={(e) => setNewEnvDesc(e.target.value)}
                      placeholder="Staging environment variables"
                      rows={3}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit">Create Environment</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {filteredEnvironments.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground text-sm">
                No environments found. Click <strong>+ New Environment</strong> to create one.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredEnvironments.map((env) => (
                <Link
                  key={env.id}
                  href={`/dashboard/projects/${projectId}/environments/${env.id}`}
                >
                  <Card className="h-full hover:border-primary/60 transition-colors cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-md bg-muted">
                            <KeyRound className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{env.name}</CardTitle>
                            <CardDescription className="text-xs">Environment</CardDescription>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setPendingDeleteEnv(env);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-muted-foreground italic line-clamp-2">
                        {env.description || 'No description'}
                      </p>
                      <div className="text-xs text-muted-foreground pt-2 border-t flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5" />
                        <strong className="text-foreground">
                          {env.variables?.length ?? 0}
                        </strong>{' '}
                        Variables
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </main>
      </SidebarInset>
      <ConfirmDialog
        open={!!pendingDeleteEnv}
        onOpenChange={(open) => !open && setPendingDeleteEnv(null)}
        title="Delete Environment"
        description={`Are you sure you want to delete "${pendingDeleteEnv?.name}"?`}
        confirmLabel="Delete"
        confirmText="confirm deletion"
        onConfirm={() => {
          if (pendingDeleteEnv) handleDeleteEnv(pendingDeleteEnv.id);
        }}
      />
    </SidebarProvider>
  );
}

export default function ProjectEnvironmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
          Loading environments...
        </div>
      }
    >
      <ProjectEnvironmentsContent />
    </Suspense>
  );
}
