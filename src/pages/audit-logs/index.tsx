import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { useAuditLogs, useUsersMap } from "@/hooks/use-api";
import {
  Activity,
  AlertCircle,
  Database,
  Download,
  Filter,
  Loader2,
  Search as SearchIcon,
  Settings,
  Shield,
  User,
} from "lucide-react";

export default function AuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [size] = useState(50);

  // Fetch audit logs from API
  const { data: auditLogsData, isLoading, isError, refetch } = useAuditLogs({
    page,
    size,
    action: actionFilter !== "all" ? actionFilter : undefined,
    entity: entityFilter !== "all" ? entityFilter : undefined,
  });

  const auditLogs = auditLogsData?.items || [];

  // Extract unique user IDs from audit logs
  const userIds = useMemo(() => {
    const ids = auditLogs.map(log => log.userId).filter(Boolean);
    return [...new Set(ids)];
  }, [auditLogs]);

  // Fetch user data for all users in audit logs
  const { data: usersMap = {} } = useUsersMap(userIds);

  // Filter audit logs based on search term (client-side filtering for search)
  const filteredLogs = useMemo(() => {
    if (!searchTerm) return auditLogs;
    
    return auditLogs.filter((log) => {
      const searchLower = searchTerm.toLowerCase();

      const matchesSearch =
        log.userEmail.toLowerCase().includes(searchLower) ||
        log.action.toLowerCase().includes(searchLower) ||
        log.details.toLowerCase().includes(searchLower) ||
        (log.entityId && log.entityId.toLowerCase().includes(searchLower));

      return matchesSearch;
    });
  }, [auditLogs, searchTerm]);

  const formatDateTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  const getActionBadgeVariant = (action: string) => {
    switch (action) {
      case "CREATE":
        return "default";
      case "UPDATE":
        return "secondary";
      case "DELETE":
        return "destructive";
      case "VIEW":
        return "outline";
      case "LOGIN":
        return "default";
      case "LOGOUT":
        return "secondary";
      default:
        return "secondary";
    }
  };

  const getEntityIcon = (entityType: string) => {
    switch (entityType) {
      case "patient":
        return <User className="h-4 w-4" />;
      case "appointment":
        return <Activity className="h-4 w-4" />;
      case "user":
        return <Shield className="h-4 w-4" />;
      case "system":
        return <Settings className="h-4 w-4" />;
      default:
        return <Database className="h-4 w-4" />;
    }
  };

  // Function to get user display info from API data or fallback to email parsing
  const getUserDisplayInfo = (email: string, userId: string) => {
    // Try to get user from API first
    const apiUser = usersMap[userId];
    
    if (apiUser) {
      // Use real API data
      let roleVariant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
      
      switch (apiUser.role) {
        case 'admin':
          roleVariant = 'destructive';
          break;
        case 'doctor':
          roleVariant = 'default';
          break;
        case 'nurse':
          roleVariant = 'secondary';
          break;
        default:
          roleVariant = 'outline';
      }
      
      return {
        name: `${apiUser.first_name} ${apiUser.last_name}`.trim(),
        role: apiUser.role.charAt(0).toUpperCase() + apiUser.role.slice(1),
        roleVariant: roleVariant,
        username: apiUser.username,
        email: apiUser.email,
        isFromAPI: true
      };
    }
    
    // Fallback to email parsing (for backwards compatibility or failed API calls)
    const nameFromEmail = email.split('@')[0]
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    
    // Mock role assignment based on email patterns
    let role = 'Staff';
    let roleVariant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline';
    
    if (email.includes('admin') || email.includes('administrator')) {
      role = 'Administrator';
      roleVariant = 'destructive';
    } else if (email.includes('doctor') || email.includes('dr.')) {
      role = 'Doctor';
      roleVariant = 'default';
    } else if (email.includes('nurse')) {
      role = 'Nurse';
      roleVariant = 'secondary';
    } else if (email.includes('receptionist') || email.includes('front')) {
      role = 'Receptionist';
      roleVariant = 'outline';
    }
    
    return {
      name: nameFromEmail,
      role: role,
      roleVariant: roleVariant,
      username: nameFromEmail.toLowerCase().replace(' ', '.'),
      email: email,
      isFromAPI: false
    };
  };

  const exportLogs = () => {
    if (filteredLogs.length === 0) return;
    
    // In a real application, this would generate and download a CSV or PDF
    const csvContent = [
      [
        "Timestamp",
        "User",
        "Action",
        "Entity Type",
        "Entity ID",
        "Details",
        "IP Address",
      ],
      ...filteredLogs.map((log) => [
        log.timestamp,
        log.userEmail,
        log.action,
        log.entityType,
        log.entityId || "",
        log.details,
        log.ipAddress || "",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Count logs by type
  const logCounts = {
    total: filteredLogs.length,
    creates: filteredLogs.filter((l) => l.action === "CREATE").length,
    updates: filteredLogs.filter((l) => l.action === "UPDATE").length,
    views: filteredLogs.filter((l) => l.action === "VIEW").length,
    logins: filteredLogs.filter((l) => l.action === "LOGIN").length,
  };

  // Handle loading state
  if (isLoading) {
    return (
      <>
        <Header>
          <Search />
          <div className="ml-auto flex items-center space-x-4">
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">System Audit Logs</h1>
              <p className="text-muted-foreground">
                Monitor and track all system activities and security events
              </p>
            </div>
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="flex items-center space-x-2">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span className="text-lg">Loading audit logs...</span>
              </div>
            </div>
          </div>
        </Main>
      </>
    );
  }

  // Handle error state
  if (isError) {
    return (
      <>
        <Header>
          <Search />
          <div className="ml-auto flex items-center space-x-4">
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">System Audit Logs</h1>
              <p className="text-muted-foreground">
                Monitor and track all system activities and security events
              </p>
            </div>
            <Card>
              <CardContent className="p-8 text-center">
                <div className="flex flex-col items-center space-y-4">
                  <div className="rounded-full bg-destructive/10 p-3">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Failed to load audit logs</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      There was an error fetching the audit log data. Please try again later.
                    </p>
                  </div>
                  <Button 
                    onClick={() => refetch()} 
                    variant="outline"
                    className="mt-4"
                  >
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </Main>
      </>
    );
  }

  return (
    <>
      <Header>
        <Search />
        <div className="ml-auto flex items-center space-x-4">
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>
      <Main>
        <div className="space-y-6">
          {/* Header */}

          <div className="mb-2 flex flex-wrap items-center justify-between space-y-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Audit Logs</h2>
              <p className="text-muted-foreground">
                System activity and security audit trail
              </p>
            </div>
            <Button onClick={exportLogs} variant="outline">
              <Download className=" h-4 w-4" />
              Export Logs
            </Button>
          </div>

          {/* Statistics */}
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Events
                </CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logCounts.total}</div>
                <p className="text-xs text-muted-foreground">audit entries</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Creates</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logCounts.creates}</div>
                <p className="text-xs text-muted-foreground">new records</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Updates</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logCounts.updates}</div>
                <p className="text-xs text-muted-foreground">modifications</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Views</CardTitle>
                <User className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logCounts.views}</div>
                <p className="text-xs text-muted-foreground">data access</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Logins</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logCounts.logins}</div>
                <p className="text-xs text-muted-foreground">authentications</p>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardHeader className="mt-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search logs by user, action, details, or entity ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <div className="flex gap-2">
                  <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="CREATE">Create</SelectItem>
                      <SelectItem value="UPDATE">Update</SelectItem>
                      <SelectItem value="DELETE">Delete</SelectItem>
                      <SelectItem value="VIEW">View</SelectItem>
                      <SelectItem value="LOGIN">Login</SelectItem>
                      <SelectItem value="LOGOUT">Logout</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={entityFilter} onValueChange={setEntityFilter}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Entity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Entities</SelectItem>
                      <SelectItem value="patient">Patient</SelectItem>
                      <SelectItem value="appointment">Appointment</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>

            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Audit Trail
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>IP Address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        {searchTerm ||
                        actionFilter !== "all" ||
                        entityFilter !== "all"
                          ? "No audit logs found matching your criteria."
                          : "No audit logs found."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLogs.map((log) => {
                      const userInfo = getUserDisplayInfo(log.userEmail, log.userId);
                      return (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {formatDateTime(log.timestamp)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-sm">
                                {userInfo.name}
                              </div>
                              {/* <div className="flex items-center gap-2 mt-1">
                                <Badge variant={userInfo.roleVariant} className="text-xs">
                                  {userInfo.role}
                                </Badge>
                              </div> */}
                              <div className="text-xs text-muted-foreground font-mono mt-1">
                                Role: {userInfo.role}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getActionBadgeVariant(log.action)}>
                            {log.action}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getEntityIcon(log.entityType)}
                            <span className="capitalize">{log.entityType}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[300px]">
                          <div className="truncate text-sm">{log.details}</div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">
                            {log.ipAddress || "-"}
                          </span>
                        </TableCell>
                      </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Pagination Controls */}
          {auditLogsData && auditLogsData.pages > 1 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Page {auditLogsData.page} of {auditLogsData.pages} ({auditLogsData.total} total logs)
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) setPage(page - 1);
                      }}
                      className={page <= 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  
                  {Array.from({ length: Math.min(5, auditLogsData.pages) }, (_, i) => {
                    const pageNumber = Math.max(1, Math.min(auditLogsData.pages - 4, page - 2)) + i;
                    if (pageNumber > auditLogsData.pages) return null;
                    
                    return (
                      <PaginationItem key={pageNumber}>
                        <PaginationLink
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            setPage(pageNumber);
                          }}
                          isActive={pageNumber === page}
                        >
                          {pageNumber}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}
                  
                  {auditLogsData.pages > 5 && page < auditLogsData.pages - 2 && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}
                  
                  <PaginationItem>
                    <PaginationNext 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page < auditLogsData.pages) setPage(page + 1);
                      }}
                      className={page >= auditLogsData.pages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </Main>
    </>
  );
}
