'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { Checkbox } from '@/components/ui/checkbox';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { ProjectSidebar } from '@/components/ProjectSidebar';
import { UserMenu } from '@/components/UserMenu';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Variable {
  id: string;
  key: string;
  value: string;
  isSecret: boolean;
}

function EnvironmentVariablesContent() {
  const params = useParams<{ id: string; envId: string }>();
  const router = useRouter();
  const { id: projectId, envId } = params;

  const [token, setToken] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [envName, setEnvName] = useState('');
  const [variables, setVariables] = useState<Variable[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const [varKey, setVarKey] = useState('');
  const [varValue, setVarValue] = useState('');
  const [varSecret, setVarSecret] = useState(false);
  const [pendingDeleteVar, setPendingDeleteVar] = useState<Variable | null>(null);

  const fetchData = useCallback(
    async (authToken: string) => {
      const [projRes, envRes, varRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`/api/projects/${projectId}/environments`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`/api/projects/${projectId}/environments/${envId}/variables`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);

      if (projRes.status === 401 || varRes.status === 401) {
        router.replace('/');
        return;
      }
      if (projRes.ok) {
        const p = await projRes.json();
        setProjectName(p.name);
      }
      if (envRes.ok) {
        const envs: { id: string; name: string }[] = await envRes.json();
        const current = envs.find((e) => e.id === envId);
        if (current) setEnvName(current.name);
      }
      if (varRes.ok) {
        setVariables(await varRes.json());
      }
    },
    [projectId, envId, router]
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

  const handleAddVariable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !varKey.trim()) return;
    const res = await fetch(
      `/api/projects/${projectId}/environments/${envId}/variables`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: varKey.trim(), value: varValue, isSecret: varSecret }),
      }
    );
    if (res.ok) {
      setVarKey('');
      setVarValue('');
      setVarSecret(false);
      fetchData(token);
    }
  };

  const handleDeleteVariable = async (variableId: string) => {
    if (!token) return;
    const res = await fetch(
      `/api/projects/${projectId}/environments/${envId}/variables`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ variableId }),
      }
    );
    if (res.ok) {
      fetchData(token);
    }
  };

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
            <Link
              href={`/dashboard/projects/${projectId}`}
              className="text-muted-foreground hover:text-foreground"
            >
              {projectName || 'Project'}
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-semibold">{envName || 'Environment'}</span>
          </div>
          <UserMenu />
        </header>

        <main className="flex-1 p-8 w-full space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add / Update Variable</CardTitle>
              <CardDescription>
                Manage environment variables in <strong>{envName || 'this environment'}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddVariable} className="flex flex-wrap gap-3 items-end">
                <div className="flex-1 min-w-[160px] space-y-1.5">
                  <Label htmlFor="varKey">Key</Label>
                  <Input
                    id="varKey"
                    required
                    value={varKey}
                    onChange={(e) => setVarKey(e.target.value)}
                    placeholder="DATABASE_URL"
                    className="font-mono"
                  />
                </div>
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <Label htmlFor="varValue">Value</Label>
                  <Input
                    id="varValue"
                    required
                    value={varValue}
                    onChange={(e) => setVarValue(e.target.value)}
                    placeholder="mongodb://..."
                    className="font-mono"
                  />
                </div>
                <div className="flex items-center gap-2 pb-2">
                  <Checkbox
                    id="varSecret"
                    checked={varSecret}
                    onCheckedChange={(checked) => setVarSecret(checked === true)}
                  />
                  <Label htmlFor="varSecret" className="cursor-pointer">
                    Secret
                  </Label>
                </div>
                <Button type="submit">Save Variable</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="py-0 overflow-hidden">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/3">Key</TableHead>
                  <TableHead className="w-1/2">Value</TableHead>
                  <TableHead className="w-40 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {variables.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                      No variables in {envName || 'this environment'}.
                    </TableCell>
                  </TableRow>
                ) : (
                  variables.map((v) => {
                    const isRevealed = !!revealedIds[v.id];
                    return (
                      <TableRow key={v.id}>
                        <TableCell className="font-mono font-medium truncate">{v.key}</TableCell>
                        <TableCell className="font-mono truncate">
                          {v.isSecret && !isRevealed ? '••••••••••••' : v.value}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          {v.isSecret && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setRevealedIds((prev) => ({
                                  ...prev,
                                  [v.id]: !prev[v.id],
                                }))
                              }
                            >
                              {isRevealed ? 'Hide' : 'Reveal'}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setPendingDeleteVar(v)}
                          >
                            Delete
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </main>
      </SidebarInset>
      <ConfirmDialog
        open={!!pendingDeleteVar}
        onOpenChange={(open) => !open && setPendingDeleteVar(null)}
        title="Delete Variable"
        description={`Are you sure you want to delete "${pendingDeleteVar?.key}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDeleteVar) handleDeleteVariable(pendingDeleteVar.id);
        }}
      />
    </SidebarProvider>
  );
}

export default function EnvironmentVariablesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
          Loading variables...
        </div>
      }
    >
      <EnvironmentVariablesContent />
    </Suspense>
  );
}
