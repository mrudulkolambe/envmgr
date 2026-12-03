'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

interface AuditLogEntry {
  id: string;
  environmentName: string | null;
  userEmail: string;
  action: string;
  details: string;
  createdAt: string;
}

interface Environment {
  id: string;
  name: string;
}

function ProjectAuditLogsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [token, setToken] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [selectedEnvId, setSelectedEnvId] = useState('');
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchMeta = useCallback(
    async (authToken: string) => {
      const [projRes, envRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`/api/projects/${projectId}/environments`, {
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
      }
      if (envRes.ok) {
        setEnvironments(await envRes.json());
      }
    },
    [projectId, router]
  );

  const fetchLogs = useCallback(
    async (authToken: string, currentPage: number, envId: string) => {
      const qs = new URLSearchParams({ page: String(currentPage), limit: '10' });
      if (envId) qs.set('environmentId', envId);
      const res = await fetch(`/api/projects/${projectId}/audit-logs?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotalPages(data.totalPages);
      }
    },
    [projectId]
  );

  useEffect(() => {
    const savedToken = localStorage.getItem('envmgr_token');
    if (!savedToken) {
      router.replace('/');
      return;
    }
    setToken(savedToken);
    fetchMeta(savedToken);
  }, [fetchMeta, router]);

  useEffect(() => {
    if (token) {
      fetchLogs(token, page, selectedEnvId);
    }
  }, [token, page, selectedEnvId, fetchLogs]);

  return (
    <SidebarProvider>
      <ProjectSidebar projectId={projectId} projectName={projectName} />
      <SidebarInset>
        <header className="h-14 border-b px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <span className="font-semibold">{projectName || 'Project'}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm text-muted-foreground">Audit Logs</span>
          </div>
          <UserMenu />
        </header>

        <main className="flex-1 p-8 w-full space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <History className="h-6 w-6 text-primary" />
              Audit Logs
            </h1>

            <Select
              value={selectedEnvId || 'all'}
              onValueChange={(val) => {
                setSelectedEnvId(val === 'all' || !val ? '' : val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Environments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Environments</SelectItem>
                {environments.map((env) => (
                  <SelectItem key={env.id} value={env.id}>
                    {env.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card className="pb-0 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base">Activity History</CardTitle>
                <CardDescription>
                  Paginated log of variable, environment, and project changes.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                      No audit logs recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono text-xs">
                          {l.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {l.environmentName || '—'}
                      </TableCell>
                      <TableCell className="text-sm">{l.details}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{l.userEmail}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {new Date(l.createdAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function ProjectAuditLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 text-sm text-muted-foreground">
          Loading audit logs...
        </div>
      }
    >
      <ProjectAuditLogsContent />
    </Suspense>
  );
}
