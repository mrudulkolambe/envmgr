'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound, Layers, Plus, Search, UserPlus, Users, FolderKanban } from 'lucide-react';
import { EnvMgrLogo } from '@/components/EnvMgrLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';

interface Project {
  id: string;
  name: string;
  description: string | null;
  userId: string;
  createdAt: string;
  environments: { id: string; name: string }[];
}

interface OrgUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'member';
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; name: string; email: string; role: string } | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<'projects' | 'users'>('projects');

  const [projects, setProjects] = useState<Project[]>([]);
  const [orgUsers, setOrgUsers] = useState<OrgUser[]>([]);
  const [search, setSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');

  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'member' | 'admin'>('member');
  const [userError, setUserError] = useState<string | null>(null);

  const fetchProjects = useCallback(
    async (authToken: string) => {
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        localStorage.removeItem('envmgr_token');
        router.replace('/');
        return;
      }
      if (res.ok) setProjects(await res.json());
    },
    [router]
  );

  const fetchUsers = useCallback(async (authToken: string) => {
    const res = await fetch('/api/users', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) setOrgUsers(await res.json());
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem('envmgr_token');
    const savedUser = localStorage.getItem('envmgr_user');
    if (!savedToken) {
      router.replace('/');
      return;
    }
    setToken(savedToken);
    if (savedUser) setUser(JSON.parse(savedUser));
    fetchProjects(savedToken);
    fetchUsers(savedToken);
  }, [fetchProjects, fetchUsers, router]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newProjectName.trim()) return;
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newProjectName.trim(),
        description: newProjectDesc.trim() || undefined,
      }),
    });
    if (res.ok) {
      setNewProjectName('');
      setNewProjectDesc('');
      setProjectDialogOpen(false);
      fetchProjects(token);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setUserError(null);
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword,
        role: newUserRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setUserError(data.error || 'Failed to create user');
      return;
    }
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPassword('');
    setNewUserRole('member');
    setUserDialogOpen(false);
    fetchUsers(token);
  };

  const handleLogout = () => {
    localStorage.removeItem('envmgr_token');
    localStorage.removeItem('envmgr_user');
    router.replace('/');
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesOwner = filterMode === 'all' || p.userId === user?.id;
    return matchesSearch && matchesOwner;
  });

  const filteredUsers = orgUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const isAdmin = user?.role === 'admin';

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="h-14 border-b px-4 flex-row items-center justify-start">
          <div className="flex items-center">
            <EnvMgrLogo className="h-5 w-auto text-primary" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Organization</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={activeTab === 'projects'}
                    onClick={() => setActiveTab('projects')}
                  >
                    <FolderKanban className="h-4 w-4" />
                    <span>Projects</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {isAdmin && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeTab === 'users'}
                      onClick={() => setActiveTab('users')}
                    >
                      <Users className="h-4 w-4" />
                      <span>Org Users</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t p-3">
          <ThemeToggle />
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="h-14 border-b px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <span className="text-sm text-muted-foreground">Secrets Management</span>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Organization User</DialogTitle>
                    <DialogDescription>
                      Create a user account. You can grant project-specific access inside each
                      project.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateUser} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="uName">Name</Label>
                      <Input
                        id="uName"
                        required
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        placeholder="Jane Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uEmail">Email</Label>
                      <Input
                        id="uEmail"
                        type="email"
                        required
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        placeholder="jane@company.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uPass">Initial Password</Label>
                      <Input
                        id="uPass"
                        type="password"
                        required
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uRole">Role</Label>
                      <Select
                        value={newUserRole}
                        onValueChange={(val) =>
                          setNewUserRole((val as 'member' | 'admin') || 'member')
                        }
                      >
                        <SelectTrigger id="uRole" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Member (Project-specific access)</SelectItem>
                          <SelectItem value="admin">Admin (Full org access)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {userError && <p className="text-sm text-destructive">{userError}</p>}
                    <DialogFooter>
                      <Button type="submit">Create User</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
            {user && <span className="text-sm text-muted-foreground">{user.email}</span>}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </header>

        <main className="flex-1 p-8 w-full">
          {activeTab === 'projects' ? (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <KeyRound className="h-6 w-6 text-primary" />
                Secrets Management
              </h1>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by project name..."
                    className="pl-9"
                  />
                </div>

                <div className="flex items-center border rounded-md p-0.5">
                  <Button
                    variant={filterMode === 'mine' ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setFilterMode('mine')}
                  >
                    My Projects
                  </Button>
                  <Button
                    variant={filterMode === 'all' ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setFilterMode('all')}
                  >
                    All Projects
                  </Button>
                </div>

                <Dialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen}>
                  <DialogTrigger
                    render={
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        New Project
                      </Button>
                    }
                  />
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Project</DialogTitle>
                      <DialogDescription>
                        A default <code className="text-xs">dev</code> environment will be created
                        automatically.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateProject} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="pName">Project Name</Label>
                        <Input
                          id="pName"
                          required
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          placeholder="CGX-API"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="pDesc">Description (optional)</Label>
                        <Textarea
                          id="pDesc"
                          value={newProjectDesc}
                          onChange={(e) => setNewProjectDesc(e.target.value)}
                          placeholder="Backend API secrets"
                          rows={3}
                        />
                      </div>
                      <DialogFooter>
                        <Button type="submit">Create Project</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {filteredProjects.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-muted-foreground text-sm">
                    No projects found. Click <strong>+ New Project</strong> to create one.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProjects.map((project) => (
                    <Link key={project.id} href={`/dashboard/projects/${project.id}`}>
                      <Card className="h-full hover:border-primary/60 transition-colors cursor-pointer">
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-md bg-muted">
                              <KeyRound className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                              <CardTitle className="text-base">{project.name}</CardTitle>
                              <CardDescription className="text-xs">
                                Secrets Management
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <p className="text-xs text-muted-foreground italic line-clamp-2">
                            {project.description || 'No description'}
                          </p>
                          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                            <span className="flex items-center gap-1.5">
                              <Layers className="h-3.5 w-3.5" />
                              <strong className="text-foreground">
                                {project.environments?.length || 0}
                              </strong>{' '}
                              Environments
                            </span>
                            <span>
                              Created{' '}
                              <strong className="text-foreground">
                                {new Date(project.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </strong>
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold">Organization Users</h1>
                <p className="text-sm text-muted-foreground">
                  Users in your self-hosted organization. Grant project access inside each project.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name or email..."
                    className="pl-9"
                  />
                </div>
                <Button onClick={() => setUserDialogOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Invite Users
                </Button>
              </div>

              <Card className="py-0 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-6">Name</TableHead>
                      <TableHead className="px-6">Email</TableHead>
                      <TableHead className="px-6">Role</TableHead>
                      <TableHead className="px-6">Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          <Badge variant={u.role === 'admin' ? 'default' : 'secondary'}>
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </div>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
